import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'

import type { DesktopBridge } from '@/types/desktop'
import { useNotice } from '@/composables/useNotice'
import { routes } from '@/router'
import { stubCanvas } from '@/testing/canvas'

import AddCopyView from '../AddCopyView.vue'

const EDITION = {
  isbn: '9788581050485',
  title: 'O iluminado',
  authors: ['Stephen King'],
  publisher: 'Suma',
  cover: null,
}

const READING = {
  title: 'O iluminado',
  authors: ['Stephen King'],
  publisher: 'Suma',
  isbn: '9788581050485',
  volume: null,
  editions: [EDITION],
}

const COPY = { id: 7, title: 'O iluminado', collections: [] }

type Answer = () => Response

const json =
  (body: unknown, status = 200): Answer =>
  () =>
    new Response(JSON.stringify(body), { status })

function stubService(answers: Record<string, Answer>) {
  const calls: { request: string; init?: RequestInit }[] = []
  vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
    const request = `${init?.method ?? 'GET'} ${path.replace('/api', '')}`
    calls.push({ request, init })
    // Lists that a test does not care about are empty, and collections come in pages
    const empty = path.startsWith('/api/collections')
      ? '{"items":[],"totalElements":0,"totalPages":0}'
      : '[]'
    return answers[request]?.() ?? new Response(empty)
  })
  return calls
}

async function open() {
  const router = createRouter({ history: createMemoryHistory(), routes })
  router.push('/adicionar')
  await router.isReady()
  const wrapper = mount(AddCopyView, { global: { plugins: [router] }, attachTo: document.body })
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

async function sendPhoto(wrapper: VueWrapper) {
  stubCanvas()
  await press(wrapper, 'Cadastrar com chat de IA')
  const input = wrapper.get<HTMLInputElement>('input[type="file"]')
  const file = new File(['abc'], 'capa.jpg', { type: 'image/jpeg' })
  Object.defineProperty(input.element, 'files', { value: [file], configurable: true })
  await input.trigger('change')
  // The file is read outside of the promises
  await new Promise((resolve) => setTimeout(resolve, 20))
  await flushPromises()
}

function pasteAnswer(wrapper: VueWrapper, answer: string) {
  return wrapper.get('#reading-answer').setValue(answer)
}

describe('registration by photo with the chat of the person', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    delete window.biblioteca
    useNotice().dismiss()
    document.body.innerHTML = ''
  })

  it('copies the prompt', async () => {
    stubService({})
    const writeText = vi.fn<(text: string) => Promise<void>>(async () => {})
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    const { wrapper } = await open()
    await press(wrapper, 'Cadastrar com chat de IA')

    await press(wrapper, 'Copiar prompt')

    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('{"title": ""'))
    expect(wrapper.text()).toContain('Prompt copiado')
  })

  it('opens the chat outside of the program', async () => {
    stubService({})
    const open_ = vi.spyOn(window, 'open').mockReturnValue(null)
    const { wrapper } = await open()
    await press(wrapper, 'Cadastrar com chat de IA')

    await press(wrapper, 'Abrir o Claude')

    expect(open_).toHaveBeenCalledWith('https://claude.ai/new', '_blank', 'noopener,noreferrer')
  })

  describe('with several books in the photo', () => {
    const SHELF = JSON.stringify([
      { title: 'Pretty Little Liars', authors: ['Sara Shepard'], publisher: 'Rocco', volume: '1' },
      { title: 'Pretty Little Liars', authors: ['Sara Shepard'], publisher: 'Rocco', volume: '2' },
      { title: 'O Garoto Cabra', authors: ['Leonel Caldela'], publisher: '', volume: '' },
    ])

    const titles = (wrapper: VueWrapper) =>
      wrapper
        .findAll<HTMLInputElement>('input[aria-label^="Título do livro"]')
        .map(({ element }) => element.value)

    async function openShelf(answers: Record<string, Answer>, answer = SHELF) {
      const calls = stubService(answers)
      const opened = await open()
      await press(opened.wrapper, 'Cadastrar com chat de IA')
      await pasteAnswer(opened.wrapper, answer)
      await press(opened.wrapper, 'Ler resposta')
      return { ...opened, calls }
    }

    const registered = (calls: { request: string; init?: RequestInit }[]) =>
      calls
        .filter(({ request }) => request === 'POST /copies')
        .map(({ init }) => JSON.parse(String(init?.body)))

    it('lists the books without asking the catalog', async () => {
      const { wrapper, calls } = await openShelf({})

      expect(wrapper.text()).toContain('3 livros na lista')
      expect(titles(wrapper)).toEqual([
        'Pretty Little Liars',
        'Pretty Little Liars',
        'O Garoto Cabra',
      ])
      expect(calls.some(({ request }) => request === 'POST /catalog/reading')).toBe(false)
    })

    it('registers the marked books with what was corrected and leaves', async () => {
      const { wrapper, router, calls } = await openShelf({ 'POST /copies': json(COPY, 201) })

      await wrapper.get('input[aria-label="Título do livro 3"]').setValue('A Lenda de Ruff Ghanor')
      await wrapper.findAll('input[type="checkbox"]')[1]!.setValue(false)
      await press(wrapper, 'Cadastrar 2 marcados')

      expect(registered(calls)).toEqual([
        expect.objectContaining({ title: 'Pretty Little Liars', volume: 1, publisher: 'Rocco' }),
        expect.objectContaining({
          title: 'A Lenda de Ruff Ghanor',
          authors: ['Leonel Caldela'],
          volume: null,
        }),
      ])
      expect(router.currentRoute.value.path).toBe('/')
      expect(useNotice().message.value).toBe('2 livros cadastrados.')
    })

    it('keeps in the list the book that could not be registered', async () => {
      let calls = 0
      const { wrapper, router } = await openShelf({
        'POST /copies': () =>
          ++calls === 2 ? new Response('{}', { status: 500 }) : json(COPY, 201)(),
      })

      await press(wrapper, 'Cadastrar 3 marcados')

      expect(wrapper.get('[role="alert"]').text()).toContain('Não foi possível cadastrar 1 livro.')
      expect(titles(wrapper)).toEqual(['Pretty Little Liars'])
      expect(
        wrapper.get<HTMLInputElement>('input[aria-label="Volume do livro 1"]').element.value,
      ).toBe('2')
      expect(router.currentRoute.value.path).toBe('/adicionar')
    })

    it('looks up the edition of one book and comes back to the list with the corrections', async () => {
      const { wrapper, calls } = await openShelf({ 'POST /catalog/reading': json(READING) })

      await wrapper.get('input[aria-label="Título do livro 1"]').setValue('Pretty Little Liars!')
      await press(wrapper, 'Procurar edição')

      const lookup = calls.find(({ request }) => request === 'POST /catalog/reading')
      expect(JSON.parse(String(lookup?.init?.body))).toMatchObject({
        title: 'Pretty Little Liars!',
        volume: 1,
      })
      expect(wrapper.text()).toContain('O que foi lido na foto')

      await press(wrapper, 'Voltar à lista')

      expect(titles(wrapper)[0]).toBe('Pretty Little Liars!')
    })

    it('shows the books in pages', async () => {
      const many = JSON.stringify(
        Array.from({ length: 12 }, (_, n) => ({ title: `Livro ${n + 1}` })),
      )
      const { wrapper } = await openShelf({}, many)

      expect(titles(wrapper)).toHaveLength(10)

      await press(wrapper, '2')

      expect(titles(wrapper)).toEqual(['Livro 11', 'Livro 12'])
    })
  })

  it('offers the answer that was copied in the chat', async () => {
    const calls = stubService({ 'POST /catalog/reading': json({ ...READING, editions: [] }) })
    const readClipboard = vi.fn<() => Promise<string>>(async () => 'não é uma resposta')
    window.biblioteca = { readClipboard } as unknown as DesktopBridge
    const { wrapper } = await open()
    await press(wrapper, 'Cadastrar com chat de IA')
    expect(wrapper.text()).not.toContain('Usar a resposta copiada')

    readClipboard.mockResolvedValue('{"title": "O iluminado", "authors": ["Stephen King"]}')
    window.dispatchEvent(new Event('focus'))
    await flushPromises()
    await press(wrapper, 'Usar a resposta copiada')

    const lookup = calls.find(({ request }) => request === 'POST /catalog/reading')
    expect(JSON.parse(String(lookup?.init?.body))).toMatchObject({ title: 'O iluminado' })
    expect(wrapper.text()).toContain('O que foi lido na foto')
  })

  it('shows the prompt without breaking lines, to slide it sideways', async () => {
    stubService({})
    const { wrapper } = await open()
    await press(wrapper, 'Cadastrar com chat de IA')

    expect(wrapper.get('textarea[aria-label="Prompt"]').attributes('wrap')).toBe('off')
  })

  it('reads the answer, shows the editions and saves the one chosen', async () => {
    const calls = stubService({
      'POST /catalog/reading': json(READING),
      'POST /copies': json(COPY, 201),
    })
    const { wrapper, router } = await open()
    await press(wrapper, 'Cadastrar com chat de IA')

    await pasteAnswer(
      wrapper,
      'Aqui está:\n```json\n{"title": "O iluminado", "authors": ["Stephen King"], "publisher": "Suma", "isbn": "9788581050485", "volume": ""}\n```',
    )
    await press(wrapper, 'Ler resposta')

    const lookup = calls.find(({ request }) => request === 'POST /catalog/reading')
    expect(JSON.parse(String(lookup?.init?.body))).toEqual({
      title: 'O iluminado',
      authors: ['Stephen King'],
      publisher: 'Suma',
      isbn: '9788581050485',
      volume: null,
    })
    expect(wrapper.text()).toContain('O iluminado · Stephen King · Suma · ISBN 9788581050485')

    await press(wrapper, 'Selecionar edição')
    await wrapper.get('form.card').trigger('submit')
    await flushPromises()

    expect(calls.some(({ request }) => request === 'POST /copies')).toBe(true)
    expect(router.currentRoute.value.path).toBe('/')
  })

  it('explains an answer that is not JSON without asking the service', async () => {
    const calls = stubService({})
    const { wrapper } = await open()
    await press(wrapper, 'Cadastrar com chat de IA')

    await pasteAnswer(wrapper, 'Desculpe, não consigo ler a imagem.')
    await press(wrapper, 'Ler resposta')

    expect(wrapper.get('[role="alert"]').text()).toContain('Não consegui entender a resposta')
    expect(calls.some(({ request }) => request === 'POST /catalog/reading')).toBe(false)
  })

  it('goes back to the start to read another book', async () => {
    stubService({ 'POST /catalog/reading': json({ ...READING, editions: [] }) })
    const { wrapper } = await open()
    await press(wrapper, 'Cadastrar com chat de IA')
    await pasteAnswer(wrapper, '{"title": "O iluminado"}')
    await press(wrapper, 'Ler resposta')

    await press(wrapper, 'Ler outro livro')

    expect(wrapper.find('#reading-answer').exists()).toBe(true)
    expect(wrapper.get<HTMLTextAreaElement>('#reading-answer').element.value).toBe('')
  })

  it('offers the one-click reading only to who has a key', async () => {
    stubService({ 'GET /settings/ai-key': json({ configured: true }) })
    const withKey = await open()
    await press(withKey.wrapper, 'Cadastrar com chat de IA')
    expect(withKey.wrapper.text()).toContain('Escolher foto e ler agora')
    withKey.wrapper.unmount()
    document.body.innerHTML = ''

    stubService({ 'GET /settings/ai-key': json({ configured: false }) })
    const withoutKey = await open()
    await press(withoutKey.wrapper, 'Cadastrar com chat de IA')

    expect(withoutKey.wrapper.text()).not.toContain('Escolher foto e ler agora')
    expect(withoutKey.wrapper.get('a[href="/configuracoes"]').text()).toBe('Configurações')
  })
})

describe('registration by photo with the key of the person', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    useNotice().dismiss()
    document.body.innerHTML = ''
  })

  it('sends the photo as a JPEG, reviews the edition found and saves it', async () => {
    const calls = stubService({
      'POST /catalog/image': json(READING),
      'POST /copies': json(COPY, 201),
    })
    const { wrapper, router } = await open()

    await sendPhoto(wrapper)

    const upload = calls.find(({ request }) => request === 'POST /catalog/image')
    expect(upload?.init?.headers).toEqual({ 'Content-Type': 'image/jpeg' })
    expect(Array.from(upload!.init!.body as Uint8Array)).toEqual([0x61, 0x62, 0x63])
    expect(wrapper.text()).toContain('O iluminado · Stephen King · Suma · ISBN 9788581050485')

    await press(wrapper, 'Selecionar edição')
    expect(wrapper.get('h1').text()).toBe('Revisar exemplar')
    expect(wrapper.get<HTMLInputElement>('#title').element.value).toBe('O iluminado')

    await wrapper.get('form.card').trigger('submit')
    await flushPromises()

    expect(calls.some(({ request }) => request === 'POST /copies')).toBe(true)
    expect(router.currentRoute.value.path).toBe('/')
  })

  it('fills the form with what was read when the catalog has no edition', async () => {
    stubService({
      'POST /catalog/image': json({
        ...READING,
        authors: ['Eiichiro Oda', 'Outra Pessoa'],
        volume: 3,
        editions: [],
      }),
    })
    const { wrapper } = await open()

    await sendPhoto(wrapper)
    expect(wrapper.text()).toContain('O catálogo não achou uma edição')
    await press(wrapper, 'Usar só o que foi lido')

    expect(wrapper.get<HTMLInputElement>('#title').element.value).toBe('O iluminado')
    expect(wrapper.get<HTMLInputElement>('#authors').element.value).toBe(
      'Eiichiro Oda; Outra Pessoa',
    )
    expect(wrapper.get<HTMLInputElement>('#isbn').element.value).toBe('9788581050485')
    expect(wrapper.get<HTMLInputElement>('#volumeNumber').element.value).toBe('3')
  })

  it('sends to the settings when the key is missing', async () => {
    stubService({
      'POST /catalog/image': json(
        {
          message: 'Cadastre a chave da IA nas Configurações para o programa ler a foto.',
          fields: [],
        },
        409,
      ),
    })
    const { wrapper } = await open()

    await sendPhoto(wrapper)

    expect(wrapper.get('[role="alert"]').text()).toContain('Cadastre a chave da IA')
    expect(wrapper.get('a[href="/configuracoes"]').text()).toBe('Ir às Configurações')
    expect(button(wrapper, 'Escolher outra foto')).toBeUndefined()
  })

  it('offers another photo when nothing could be read', async () => {
    stubService({
      'POST /catalog/image': json(
        { message: 'Não consegui ler um livro nessa foto.', fields: [] },
        422,
      ),
    })
    const { wrapper } = await open()

    await sendPhoto(wrapper)

    expect(wrapper.get('[role="alert"]').text()).toContain('Não consegui ler um livro nessa foto.')
    expect(button(wrapper, 'Escolher outra foto')).toBeDefined()
    await press(wrapper, 'Cadastrar manualmente')
    expect(wrapper.find('#title').exists()).toBe(true)
  })
})
