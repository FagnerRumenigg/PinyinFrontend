import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'

import { routes } from '@/router'
import type { Copy } from '@/types/copy'

const COPY: Copy = {
  id: 7,
  title: 'Bem-vindo a Lovecraft',
  type: 'COMIC',
  authors: ['Joe Hill', 'Gabriel Rodríguez'],
  publisher: 'Panini',
  isbn: null,
  series: 'Locke & Key',
  editionName: null,
  volume: 1,
  pages: null,
  acquiredOn: '2026-11-20',
  notes: 'Reler.',
  purchasePlace: null,
  price: null,
  fallbackCoverColor: '#333333',
  coverId: null,
  createdAt: '2026-11-21T10:00:00Z',
  removal: null,
  loan: null,
  collections: [],
}

const NO_COLLECTIONS = '{"items":[],"totalElements":0,"totalPages":0}'

/** Suggestions and collections of the fields are answered apart, so that they do not count as calls. */
function stubFetch(fetchMock: typeof fetch) {
  vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
    if (path.startsWith('/api/suggestions')) return new Response('[]')
    if (path.startsWith('/api/collections')) return new Response(NO_COLLECTIONS)
    return fetchMock(path, init)
  })
}

function respondWith(body: object, status = 200) {
  const fetchMock = vi.fn<typeof fetch>(async () => new Response(JSON.stringify(body), { status }))
  stubFetch(fetchMock)
  return fetchMock
}

let unmount = () => {}

async function open(address: string) {
  const router = createRouter({ history: createMemoryHistory(), routes })
  router.push(address)
  await router.isReady()
  const wrapper = mount(RouterView, { global: { plugins: [router] } })
  unmount = () => wrapper.unmount()
  await flushPromises()

  const currentPath = () => router.currentRoute.value.path
  const pressEscape = async () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await flushPromises()
  }
  const submit = async () => {
    await wrapper.get('form').trigger('submit')
    await flushPromises()
  }
  return { wrapper, currentPath, pressEscape, submit }
}

afterEach(() => {
  unmount()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('CopyDetailsView', () => {
  it('shows what was filled and leaves out the rest', async () => {
    const fetchMock = respondWith(COPY)

    const { wrapper } = await open('/exemplar/7')

    expect(fetchMock).toHaveBeenCalledWith('/api/copies/7', { method: 'GET' })
    expect(wrapper.text()).toContain('Joe Hill · Gabriel Rodríguez')
    expect(wrapper.text()).toContain('Locke & Key · Volume 1')
    expect(wrapper.findAll('dt').map((term) => term.text())).toEqual(['Tipo', 'Editora', 'Data'])
    expect(wrapper.text()).toContain('20/11/2026')
  })

  it('shows where and for how much the copy was bought', async () => {
    respondWith({ ...COPY, purchasePlace: 'Feira de quadrinhos', price: 39.9 })

    const { wrapper } = await open('/exemplar/7')

    expect(wrapper.findAll('dd').map((value) => value.text().replace(/\s/g, ' '))).toEqual(
      expect.arrayContaining(['Feira de quadrinhos', 'R$ 39,90']),
    )
  })

  it('shows how many pages the volume has', async () => {
    respondWith({ ...COPY, pages: 224 })

    const { wrapper } = await open('/exemplar/7')

    expect(wrapper.findAll('dt').map((term) => term.text())).toContain('Páginas')
    expect(wrapper.findAll('dd').map((value) => value.text())).toContain('224')
  })

  it('closes with Escape', async () => {
    respondWith(COPY)
    const { currentPath, pressEscape } = await open('/exemplar/7')
    // the library, opened next, asks for a page of the collection
    respondWith({ items: [], totalElements: 0, totalPages: 0 })

    await pressEscape()

    expect(currentPath()).toBe('/')
  })

  it('tells when the copy does not exist', async () => {
    respondWith({ message: 'Exemplar 9 não encontrado.', fields: [] }, 404)

    const { wrapper } = await open('/exemplar/9')

    expect(wrapper.get('[role="alert"]').text()).toBe('Exemplar 9 não encontrado.')
    expect(wrapper.text()).toContain('Voltar à biblioteca')
  })
})

describe('Remover do acervo', () => {
  async function openDialog() {
    respondWith(COPY)
    const screen = await open('/exemplar/7')
    await screen.wrapper.get('button.remove').trigger('click')
    return screen
  }

  it('sends the exit and goes back to the library', async () => {
    const { wrapper, currentPath, submit } = await openDialog()
    // the library, opened next, asks for a page of the collection
    const fetchMock = respondWith({ items: [], totalElements: 0, totalPages: 0 }, 201)

    await wrapper.get('#reason').setValue('SOLD')
    await wrapper.get('#removed-on').setValue('2026-11-30')
    await submit()

    const [path, init] = fetchMock.mock.calls[0]!
    expect(path).toBe('/api/copies/7/removal')
    expect(init?.method).toBe('POST')
    expect(JSON.parse(init?.body as string)).toEqual({
      removedOn: '2026-11-30',
      reason: 'SOLD',
      note: null,
      loanOutcome: null,
    })
    expect(currentPath()).toBe('/')
  })

  it('stays open and tells what went wrong', async () => {
    const { wrapper, submit } = await openDialog()
    respondWith({ message: 'Este exemplar já saiu do acervo.', fields: [] }, 409)

    await submit()

    expect(wrapper.get('dialog').text()).toContain('Este exemplar já saiu do acervo.')
  })

  it('closes with Escape without leaving the details', async () => {
    const { wrapper, currentPath } = await openDialog()

    await wrapper.get('dialog').trigger('keydown', { key: 'Escape' })

    expect(wrapper.find('dialog').exists()).toBe(false)
    expect(currentPath()).toBe('/exemplar/7')
  })

  it('offers to restore a copy that left the collection', async () => {
    respondWith({ ...COPY, removal: { removedOn: '2026-11-30', reason: 'DONATED', note: 'Ana' } })
    const { wrapper } = await open('/exemplar/7')

    expect(wrapper.text()).toContain('Fora do acervo')
    expect(wrapper.text()).toContain('30/11/2026')
    expect(wrapper.text()).toContain('Doado')
    expect(wrapper.find('button.remove').exists()).toBe(false)

    const fetchMock = vi.fn<typeof fetch>(async (_, init) =>
      init?.method === 'DELETE'
        ? new Response(null, { status: 204 })
        : new Response(JSON.stringify(COPY)),
    )
    vi.stubGlobal('fetch', fetchMock)
    await wrapper.get('button.primary').trigger('click')
    await flushPromises()

    expect(fetchMock.mock.calls[0]).toEqual(['/api/copies/7/removal', { method: 'DELETE' }])
    expect(wrapper.text()).toContain('No acervo')
  })
})

describe('EditCopyView', () => {
  it('sends every field and returns to the details', async () => {
    respondWith(COPY)
    const { wrapper, currentPath, submit } = await open('/exemplar/7/editar')
    const fetchMock = respondWith(COPY)

    await wrapper.get('#publisher').setValue('Devir')
    await submit()

    const [path, init] = fetchMock.mock.calls[0]!
    expect(path).toBe('/api/copies/7')
    expect(init?.method).toBe('PUT')
    expect(JSON.parse(init?.body as string)).toMatchObject({
      title: 'Bem-vindo a Lovecraft',
      authors: ['Joe Hill', 'Gabriel Rodríguez'],
      publisher: 'Devir',
      volume: 1,
      acquiredOn: '2026-11-20',
      notes: 'Reler.',
    })
    expect(currentPath()).toBe('/exemplar/7')
  })

  it('sends the number of pages', async () => {
    respondWith(COPY)
    const { wrapper, submit } = await open('/exemplar/7/editar')
    const fetchMock = respondWith(COPY)

    await wrapper.get('#pages').setValue('224')
    await submit()

    expect(JSON.parse(fetchMock.mock.calls[0]![1]?.body as string)).toMatchObject({ pages: 224 })
  })

  it('refuses pages that are not a number, instead of losing them', async () => {
    respondWith(COPY)
    const { wrapper, currentPath, submit } = await open('/exemplar/7/editar')
    const fetchMock = respondWith(COPY)

    await wrapper.get('#pages').setValue('duzentas')
    await submit()

    expect(fetchMock).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('Informe só o número de páginas')
    expect(currentPath()).toBe('/exemplar/7/editar')
  })

  it('leaves without asking when nothing changed', async () => {
    respondWith(COPY)
    const confirm = vi.spyOn(window, 'confirm')
    const { currentPath, pressEscape } = await open('/exemplar/7/editar')

    await pressEscape()

    expect(confirm).not.toHaveBeenCalled()
    expect(currentPath()).toBe('/exemplar/7')
  })

  it('asks before discarding changes', async () => {
    respondWith(COPY)
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    const { wrapper, currentPath, pressEscape } = await open('/exemplar/7/editar')
    await wrapper.get('#title').setValue('Outro título')

    await pressEscape()
    expect(currentPath()).toBe('/exemplar/7/editar')

    confirm.mockReturnValue(true)
    await pressEscape()
    expect(currentPath()).toBe('/exemplar/7')
  })

  it('keeps what was typed when saving fails', async () => {
    respondWith(COPY)
    const { wrapper, currentPath, submit } = await open('/exemplar/7/editar')
    respondWith({ message: 'Falha.', fields: [] }, 500)

    await wrapper.get('#title').setValue('Outro título')
    await submit()

    expect(wrapper.get('[role="alert"]').text()).toContain('Falha.')
    expect(wrapper.get<HTMLInputElement>('#title').element.value).toBe('Outro título')
    expect(currentPath()).toBe('/exemplar/7/editar')
  })
})
