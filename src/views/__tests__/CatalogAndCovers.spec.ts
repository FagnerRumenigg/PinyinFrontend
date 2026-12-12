import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Component } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'

import type { Identification } from '@/composables/identifyBook'
import { useNotice } from '@/composables/useNotice'
import { routes } from '@/router'
import { stubCanvas } from '@/testing/canvas'

import AddCopyView from '../AddCopyView.vue'
import EditCopyView from '../EditCopyView.vue'

// The reading itself is tested on its own
const { identifyBook } = vi.hoisted(() => ({
  identifyBook: vi.fn<(file: File) => Promise<Identification[]>>(),
}))
vi.mock('@/composables/identifyBook', () => ({ identifyBook }))

// The framing tool draws on a real canvas
vi.mock('vue-advanced-cropper', () => ({
  Cropper: {
    methods: { getResult: () => ({ canvas: document.createElement('canvas') }) },
    render: () => null,
  },
}))

const EDITION = {
  isbn: '9788581050485',
  title: 'O iluminado',
  authors: ['Stephen King'],
  publisher: 'Suma',
  cover: { contentType: 'image/jpeg', data: '/9j/4A==', source: 'Open Library' },
}

const COPY = {
  id: 7,
  title: 'Duna',
  type: null,
  authors: [],
  publisher: null,
  language: null,
  format: null,
  isbn: null,
  series: null,
  volume: null,
  acquiredOn: null,
  notes: null,
  fallbackCoverColor: '#214E32',
  coverId: null,
  createdAt: '2026-12-01T12:00:00Z',
  removal: null,
  loan: null,
  collections: [],
}

type Answer = () => Response

const json =
  (body: unknown, status = 200): Answer =>
  () =>
    new Response(JSON.stringify(body), { status })

/** Answers by method and path, or by the start of it for the keys ending in "*"; the rest is an empty list. */
function stubService(answers: Record<string, Answer>) {
  const calls: { request: string; init?: RequestInit }[] = []
  vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
    const request = `${init?.method ?? 'GET'} ${path.replace('/api', '')}`
    calls.push({ request, init })
    const answer =
      answers[request] ??
      Object.entries(answers).find(
        ([key]) => key.endsWith('*') && request.startsWith(key.slice(0, -1)),
      )?.[1]
    return answer?.() ?? new Response('[]')
  })
  return calls
}

async function open(view: Component, address: string) {
  const router = createRouter({ history: createMemoryHistory(), routes })
  router.push(address)
  await router.isReady()
  const wrapper = mount(view, { global: { plugins: [router] }, attachTo: document.body })
  await flushPromises()
  return { wrapper, router }
}

function button(wrapper: VueWrapper, text: string) {
  return wrapper.findAll('button').find((found) => found.text() === text)!
}

async function press(wrapper: VueWrapper, text: string) {
  await button(wrapper, text).trigger('click')
  await flushPromises()
}

async function searchFor(wrapper: VueWrapper, term: string) {
  await press(wrapper, 'Buscar no catálogo')
  await wrapper.get('#catalog-term').setValue(term)
  await wrapper.get('form[role="search"]').trigger('submit')
  await flushPromises()
}

async function chooseFile(wrapper: VueWrapper, file: File) {
  stubCanvas()
  const input = wrapper.get<HTMLInputElement>('input[type="file"]')
  Object.defineProperty(input.element, 'files', { value: [file], configurable: true })
  await input.trigger('change')
  // The file is read outside of the promises
  await new Promise((resolve) => setTimeout(resolve, 20))
  await flushPromises()
}

const SEARCH = 'GET /catalog/search?title=iluminado'

/** Opens the catalog and hands it photos, one for each thing that will be read from them. */
async function readPhotos(wrapper: VueWrapper, ...identifications: Identification[][]) {
  identifyBook.mockImplementation(async (file) => identifications[Number(file.name)] ?? [])
  await press(wrapper, 'Buscar no catálogo')
  const input = wrapper.get<HTMLInputElement>('input[type="file"]')
  const files = identifications.map(
    (_, index) => new File(['abc'], String(index), { type: 'image/jpeg' }),
  )
  Object.defineProperty(input.element, 'files', { value: files, configurable: true })
  await input.trigger('change')
  await flushPromises()
}

describe('catalog and covers', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    useNotice().dismiss()
    document.body.innerHTML = ''
  })

  it('searches by title, reviews the edition and saves it with its cover', async () => {
    const calls = stubService({
      [SEARCH]: json([EDITION]),
      'POST /copies': json(COPY, 201),
      'PUT /copies/7/cover': () => new Response(null, { status: 204 }),
    })
    const { wrapper, router } = await open(AddCopyView, '/adicionar')

    await searchFor(wrapper, 'iluminado')
    expect(wrapper.text()).toContain('1 resultado para “iluminado”')
    await press(wrapper, 'Selecionar edição')

    expect(wrapper.get('h1').text()).toBe('Revisar exemplar')
    expect(wrapper.get<HTMLInputElement>('#title').element.value).toBe('O iluminado')
    expect(wrapper.get<HTMLInputElement>('#isbn').element.value).toBe('9788581050485')
    expect(wrapper.text()).toContain('Capa: Open Library')

    await wrapper.get('form.card').trigger('submit')
    await flushPromises()

    const upload = calls.find(({ request }) => request === 'PUT /copies/7/cover')
    expect(upload?.init?.headers).toEqual({ 'Content-Type': 'image/jpeg' })
    expect(Array.from(upload!.init!.body as Uint8Array)).toEqual([0xff, 0xd8, 0xff, 0xe0])
    expect(router.currentRoute.value.path).toBe('/')
  })

  it('looks up an ISBN and goes back from the review to the results', async () => {
    const calls = stubService({ 'GET /catalog/isbn/978-85-8105-048-5': json(EDITION) })
    const { wrapper } = await open(AddCopyView, '/adicionar')

    await searchFor(wrapper, '978-85-8105-048-5')
    await press(wrapper, 'Selecionar edição')
    await press(wrapper, '← Voltar aos resultados')

    expect(wrapper.get('h1').text()).toBe('Adicionar exemplar')
    expect(wrapper.text()).toContain('1 resultado para “978-85-8105-048-5”')
    expect(calls.filter(({ request }) => request.includes('/catalog/'))).toHaveLength(1)
  })

  it('offers to type the data when the catalog knows nothing about the ISBN', async () => {
    stubService({
      'GET /catalog/isbn/9788581050485': json({ message: 'Não encontrado.', fields: [] }, 404),
    })
    const { wrapper } = await open(AddCopyView, '/adicionar')

    await searchFor(wrapper, '9788581050485')
    expect(wrapper.text()).toContain('Nada encontrado no catálogo')
    await press(wrapper, 'Cadastrar manualmente')

    expect(wrapper.get<HTMLInputElement>('#isbn').element.value).toBe('9788581050485')
  })

  it('says when the catalog is unavailable and keeps the manual way open', async () => {
    stubService({
      [SEARCH]: json({ message: 'O catálogo está indisponível.', fields: [] }, 503),
    })
    const { wrapper } = await open(AddCopyView, '/adicionar')

    await searchFor(wrapper, 'iluminado')
    expect(wrapper.text()).toContain('Catálogo indisponível')
    await press(wrapper, 'Cadastrar manualmente')

    expect(wrapper.get<HTMLInputElement>('#title').element.value).toBe('iluminado')
  })

  it('keeps the copy when only its cover cannot be saved', async () => {
    const calls = stubService({
      [SEARCH]: json([EDITION]),
      'POST /copies': json(COPY, 201),
      'PUT /copies/7/cover': json({ message: 'Falhou.', fields: [] }, 500),
    })
    const { wrapper, router } = await open(AddCopyView, '/adicionar')

    await searchFor(wrapper, 'iluminado')
    await press(wrapper, 'Selecionar edição')
    await wrapper.get('form.card').trigger('submit')
    await flushPromises()

    expect(calls.filter(({ request }) => request === 'POST /copies')).toHaveLength(1)
    expect(useNotice().message.value).toContain('a capa não pôde ser guardada')
    expect(router.currentRoute.value.path).toBe('/')
  })

  it('sends the image chosen from the computer', async () => {
    const calls = stubService({
      'GET /copies/7': json(COPY),
      'PUT /copies/7': json(COPY),
      'PUT /copies/7/cover': () => new Response(null, { status: 204 }),
    })
    const { wrapper } = await open(EditCopyView, '/exemplar/7/editar')

    await chooseFile(wrapper, new File(['abc'], 'capa.png', { type: 'image/png' }))
    await press(wrapper, 'Usar')
    expect(wrapper.get('img').attributes('src')).toBe('data:image/jpeg;base64,YWJj')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(calls.map(({ request }) => request)).toContain('PUT /copies/7/cover')
  })

  it('refuses a file that is not an accepted image', async () => {
    stubService({ 'GET /copies/7': json(COPY) })
    const { wrapper } = await open(EditCopyView, '/exemplar/7/editar')

    await chooseFile(wrapper, new File(['abc'], 'capa.gif', { type: 'image/gif' }))

    expect(wrapper.text()).toContain('Use uma foto JPG, PNG, WebP, HEIC ou HEIF.')
    expect(wrapper.find('img').exists()).toBe(false)
  })

  it('shows the saved cover and removes it on saving', async () => {
    const withPicture = { ...COPY, coverId: 'a.jpg' }
    const calls = stubService({
      'GET /copies/7': json(withPicture),
      'GET /copies/7/cover': () =>
        new Response('abc', { headers: { 'Content-Type': 'image/jpeg' } }),
      'PUT /copies/7': json(withPicture),
      'DELETE /copies/7/cover': () => new Response(null, { status: 204 }),
    })
    const { wrapper } = await open(EditCopyView, '/exemplar/7/editar')

    expect(wrapper.get('img').attributes('src')).toBe('data:image/jpeg;base64,YWJj')
    await press(wrapper, 'Remover imagem')
    expect(wrapper.find('img').exists()).toBe(false)
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(calls.map(({ request }) => request)).toContain('DELETE /copies/7/cover')
  })

  it('registers the books of several photos, one review at a time', async () => {
    const second = { ...EDITION, isbn: '9788535914849', title: 'A revolução dos bichos' }
    stubService({
      'GET /catalog/isbn/9788581050485': json(EDITION),
      'GET /catalog/isbn/9788535914849': json(second),
      'POST /copies': json(COPY, 201),
      'PUT /copies/7/cover': () => new Response(null, { status: 204 }),
    })
    const { wrapper, router } = await open(AddCopyView, '/adicionar')

    await readPhotos(
      wrapper,
      [{ by: 'barcode', isbn: EDITION.isbn }],
      [{ by: 'text', isbn: second.isbn }],
      [],
    )
    expect(wrapper.text()).toContain('não achei código de barras, ISBN nem título legível')
    expect(wrapper.text()).toContain('Pelo ISBN escrito na foto')

    await press(wrapper, 'Revisar')
    await wrapper.get('form.card').trigger('submit')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/adicionar')
    expect(wrapper.text()).toContain('Adicionado')

    await press(wrapper, 'Revisar')
    await wrapper.get('form.card').trigger('submit')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/')
  })

  it('checks the books read from the photos and registers them together', async () => {
    const calls = stubService({
      'GET /catalog/isbn/9788581050485': json(EDITION),
      'GET /copies?*': json({ items: [] }),
      'POST /copies': json(COPY, 201),
      'PUT /copies/7/cover': () => new Response(null, { status: 204 }),
    })
    const { wrapper } = await open(AddCopyView, '/adicionar')
    await readPhotos(
      wrapper,
      [{ by: 'barcode', isbn: EDITION.isbn }],
      [{ by: 'title', title: 'Nisekoi', volume: null, spines: 3 }],
    )

    await press(wrapper, 'Conferir e cadastrar os 2 livros lidos')
    const titles = wrapper.findAll<HTMLInputElement>('input[aria-label^="Título do livro"]')
    expect(titles.map(({ element }) => element.value)).toEqual(['O iluminado', 'Nisekoi'])
    const checks = wrapper.findAll<HTMLInputElement>('input[type="checkbox"]')
    expect(checks.map(({ element }) => element.checked)).toEqual([true, false])

    await checks[1]!.setValue(true)
    expect(
      wrapper.get<HTMLInputElement>('input[aria-label="Último volume do livro 2"]').element.value,
    ).toBe('3')
    await press(wrapper, 'Cadastrar 2 selecionados')

    const saved = calls
      .filter(({ request }) => request === 'POST /copies')
      .map(({ init }) => JSON.parse(init!.body as string))
    expect(
      saved.map(({ title, volume, series, isbn }) => ({ title, volume, series, isbn })),
    ).toEqual([
      { title: 'O iluminado', volume: null, series: null, isbn: EDITION.isbn },
      { title: 'Nisekoi', volume: 1, series: 'Nisekoi', isbn: null },
      { title: 'Nisekoi', volume: 2, series: 'Nisekoi', isbn: null },
      { title: 'Nisekoi', volume: 3, series: 'Nisekoi', isbn: null },
    ])
    expect(wrapper.text()).toContain('Cadastrado.')
  })

  it('does not select a book the library already has', async () => {
    stubService({
      'GET /catalog/isbn/9788581050485': json(EDITION),
      'GET /copies?*': json({ items: [{ ...COPY, title: 'O Iluminado', lent: false }] }),
    })
    const { wrapper } = await open(AddCopyView, '/adicionar')
    await readPhotos(
      wrapper,
      [{ by: 'barcode', isbn: EDITION.isbn }],
      [{ by: 'title', title: 'Nisekoi', volume: null, spines: 1 }],
    )

    await press(wrapper, 'Conferir e cadastrar os 2 livros lidos')

    expect(wrapper.text()).toContain('Já há «O Iluminado» na biblioteca.')
    expect(wrapper.get<HTMLInputElement>('input[type="checkbox"]').element.checked).toBe(false)

    // A name that nothing confirmed is kept out of sight until asked for
    expect(wrapper.findAll('input[aria-label^="Título do livro"]')).toHaveLength(1)
    await press(wrapper, 'Mostrar 1 leitura sem confirmação')
    expect(wrapper.findAll('input[aria-label^="Título do livro"]')).toHaveLength(2)
    await press(wrapper, 'Esconder as leituras sem confirmação')
    expect(wrapper.findAll('input[aria-label^="Título do livro"]')).toHaveLength(1)
  })

  it('takes the ISBN of a photo to the manual form when the catalog has no edition', async () => {
    stubService({
      'GET /catalog/isbn/9788581050485': json({ message: 'Não encontrado.', fields: [] }, 404),
    })
    const { wrapper } = await open(AddCopyView, '/adicionar')

    await readPhotos(wrapper, [{ by: 'barcode', isbn: EDITION.isbn }])
    expect(wrapper.text()).toContain('não está no catálogo')
    await press(wrapper, 'Preencher à mão')

    const fields = wrapper.findAll('input').map((input) => input.element.value)
    expect(fields).toContain(EDITION.isbn)
  })

  it('offers the books a cover title may be, and reviews the one that was chosen', async () => {
    stubService({
      'GET /catalog/search?title=O+iluminado': json([EDITION]),
      'POST /copies': json(COPY, 201),
      'PUT /copies/7/cover': () => new Response(null, { status: 204 }),
    })
    const { wrapper, router } = await open(AddCopyView, '/adicionar')

    await readPhotos(wrapper, [{ by: 'title', title: 'O iluminado', volume: null, spines: 1 }])
    expect(wrapper.text()).toContain('li «O iluminado»')

    await press(wrapper, 'Revisar')
    await wrapper.get('form.card').trigger('submit')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/')
  })

  it('does not take as the title what the catalog says about another book', async () => {
    stubService({ 'GET /catalog/search?title=Livro+sumido': json([EDITION]) })
    const { wrapper } = await open(AddCopyView, '/adicionar')

    await readPhotos(wrapper, [{ by: 'title', title: 'Livro sumido', volume: null, spines: 1 }])

    expect(wrapper.text()).toContain('li «Livro sumido», mas não achei')
  })

  it('asks the catalog again with fewer words when the whole title finds nothing', async () => {
    stubService({
      'GET /catalog/search?title=O+iluminado+lixo': json([]),
      'GET /catalog/search?title=O+iluminado': json([EDITION]),
    })
    const { wrapper } = await open(AddCopyView, '/adicionar')

    await readPhotos(wrapper, [{ by: 'title', title: 'O iluminado lixo', volume: null, spines: 1 }])

    expect(wrapper.text()).toContain('Revisar')
  })

  it('says when no book has the title that was read', async () => {
    stubService({ 'GET /catalog/search?title=Livro+sumido': json([]) })
    const { wrapper } = await open(AddCopyView, '/adicionar')

    await readPhotos(wrapper, [{ by: 'title', title: 'Livro sumido', volume: 2, spines: 3 }])

    expect(wrapper.text()).toContain('li «Livro sumido» (volume 2, 3 lombadas), mas não achei')
  })
})
