import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { routes } from '@/router'
import type { CopySummary } from '@/types/copy'

import LibraryView from '../LibraryView.vue'

function respondWith(body: string, status = 200) {
  const fetchMock = vi.fn<typeof fetch>(async () => new Response(body, { status }))
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function copy(id: number, title: string, series: string | null = null): CopySummary {
  return {
    id,
    title,
    series,
    type: null,
    authors: [],
    volume: null,
    isbn: null,
    fallbackCoverColor: '#333333',
  }
}

function page(items: CopySummary[], totalElements = items.length, totalPages = 1) {
  return JSON.stringify({ items, totalElements, totalPages })
}

async function openLibrary(address = '/') {
  const router = createRouter({ history: createMemoryHistory(), routes })
  router.push(address)
  await router.isReady()
  const wrapper = mount(LibraryView, {
    global: { plugins: [router], stubs: { RouterLink: RouterLinkStub } },
  })
  await flushPromises()
  return Object.assign(wrapper, { router })
}

type Library = Awaited<ReturnType<typeof openLibrary>>

function shownTitles(wrapper: Library) {
  return wrapper.findAll('.book').map((book) => book.attributes('title'))
}

async function click(wrapper: Library, label: string) {
  const button = wrapper.findAll('button').find((candidate) => candidate.text() === label)
  await button!.trigger('click')
  await flushPromises()
}

describe('LibraryView', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    localStorage.clear()
  })

  it('puts the copies on the shelf and counts them', async () => {
    const fetchMock = respondWith(page([copy(1, 'Duna'), copy(2, 'Uzumaki')]))

    const wrapper = await openLibrary()

    expect(fetchMock).toHaveBeenCalledWith('/api/copies?page=0', { method: 'GET' })
    expect(shownTitles(wrapper)).toEqual(['Duna', 'Uzumaki'])
    expect(wrapper.text()).toContain('2 exemplares no acervo')
  })

  it('groups the volumes of a series under its name', async () => {
    respondWith(
      page([
        copy(1, 'O Hobbit'),
        copy(2, 'Chaves', 'Locke & Key'),
        copy(3, 'Jogos mentais', 'Locke & Key'),
        copy(4, 'Duna', 'Crônicas de Duna'),
      ]),
    )

    const wrapper = await openLibrary()

    const groups = wrapper.findAll('.series')
    expect(groups).toHaveLength(1)
    expect(groups[0]!.text()).toContain('Locke & Key · 2 volumes')
    expect(groups[0]!.findAll('.book')).toHaveLength(2)
  })

  it('invites to register when the collection is empty', async () => {
    respondWith(page([], 0, 0))

    const wrapper = await openLibrary()

    expect(wrapper.text()).toContain('Nenhum exemplar no acervo.')
    expect(wrapper.text()).toContain('Sua biblioteca começa com um livro')
    expect(wrapper.getComponent(RouterLinkStub).props('to')).toBe('/adicionar')
  })

  it('loads the next page on request', async () => {
    respondWith(page([copy(1, 'Duna')], 2, 2))
    const wrapper = await openLibrary()

    const fetchMock = respondWith(page([copy(2, 'Uzumaki')], 2, 2))
    await click(wrapper, 'Carregar mais')

    expect(fetchMock).toHaveBeenCalledWith('/api/copies?page=1', { method: 'GET' })
    expect(shownTitles(wrapper)).toEqual(['Duna', 'Uzumaki'])
    expect(wrapper.text()).not.toContain('Carregar mais')
  })

  it('keeps the shelf when the next page fails and retries only that page', async () => {
    respondWith(page([copy(1, 'Duna')], 2, 2))
    const wrapper = await openLibrary()

    respondWith('Bad Gateway', 502)
    await click(wrapper, 'Carregar mais')
    expect(shownTitles(wrapper)).toEqual(['Duna'])

    const fetchMock = respondWith(page([copy(2, 'Uzumaki')], 2, 2))
    await click(wrapper, 'Tentar novamente')

    expect(fetchMock).toHaveBeenCalledWith('/api/copies?page=1', { method: 'GET' })
    expect(shownTitles(wrapper)).toEqual(['Duna', 'Uzumaki'])
  })

  it('shows the message sent by the back-end on errors', async () => {
    respondWith(JSON.stringify({ message: 'Token ausente ou inválido.', fields: [] }), 401)

    const wrapper = await openLibrary()

    expect(wrapper.get('[role="alert"]').text()).toContain('Token ausente ou inválido.')
    expect(wrapper.text()).not.toContain('Sua biblioteca começa')
  })

  it('lets the user try again when the service is down', async () => {
    respondWith('Bad Gateway', 502)
    const wrapper = await openLibrary()
    expect(wrapper.text()).toContain('Não foi possível falar com o serviço local.')

    respondWith(page([copy(1, 'Duna')]))
    await click(wrapper, 'Tentar novamente')

    expect(shownTitles(wrapper)).toEqual(['Duna'])
  })

  it('searches for the term in the address', async () => {
    const fetchMock = respondWith(page([copy(1, 'Duna')]))

    const wrapper = await openLibrary('/?busca=duna')

    expect(fetchMock).toHaveBeenCalledWith('/api/copies?page=0&query=duna', { method: 'GET' })
    expect(wrapper.text()).toContain('1 resultado para “duna”')
  })

  it('offers to register what was not found', async () => {
    respondWith(page([], 0, 0))

    const wrapper = await openLibrary('/?busca=Sandman')

    expect(wrapper.text()).toContain('0 resultados para “Sandman”')
    expect(wrapper.text()).toContain('Nenhum exemplar encontrado')
    expect(wrapper.text()).not.toContain('Sua biblioteca começa')
    expect(wrapper.findAllComponents(RouterLinkStub).map((link) => link.props('to'))).toEqual([
      { name: 'library', query: {} },
      { name: 'add-copy', query: { titulo: 'Sandman' } },
    ])
  })

  it('fills the ISBN instead of the title when an ISBN was searched', async () => {
    respondWith(page([], 0, 0))

    const wrapper = await openLibrary('/?busca=978-85-7657-313-5')

    expect(wrapper.findAllComponents(RouterLinkStub)[1]!.props('to')).toEqual({
      name: 'add-copy',
      query: { isbn: '978-85-7657-313-5' },
    })
  })

  it('ignores the late answer of a previous search', async () => {
    let answerFirst: (response: Response) => void = () => {}
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise<Response>((resolve) => (answerFirst = resolve))),
    )
    const wrapper = await openLibrary('/?busca=du')

    respondWith(page([copy(2, 'Duna')]))
    await wrapper.router.push('/?busca=duna')
    await flushPromises()
    answerFirst(new Response(page([copy(1, 'Dublinenses')])))
    await flushPromises()

    expect(shownTitles(wrapper)).toEqual(['Duna'])
  })

  describe('as a list', () => {
    const linksTo = (wrapper: Library) =>
      wrapper.findAllComponents(RouterLinkStub).map((link) => link.props('to'))

    it('is chosen by the user and remembered', async () => {
      respondWith(page([copy(1, 'Duna')]))
      const wrapper = await openLibrary()
      const fetchMock = respondWith(page([copy(1, 'Duna')]))

      await click(wrapper, 'Lista')

      expect(fetchMock).toHaveBeenCalledWith('/api/copies?page=0&sort=TITLE&size=10', {
        method: 'GET',
      })
      expect(wrapper.findAll('tbody tr')).toHaveLength(1)
      expect(localStorage.getItem('libraryView')).toBe('list')
    })

    it('shows one page at a time, taken from the address', async () => {
      localStorage.setItem('libraryView', 'list')
      const fetchMock = respondWith(page([copy(11, 'Uzumaki')], 12, 2))

      const wrapper = await openLibrary('/?pagina=2')

      expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/copies?page=1&sort=TITLE&size=10')
      expect(wrapper.text()).toContain('Mostrando 11–12 de 12 exemplares')
      expect(wrapper.text()).not.toContain('Carregar mais')
      expect(linksTo(wrapper)).toContainEqual({ name: 'library', query: {} })
    })

    it('goes back to the first page when the order changes', async () => {
      localStorage.setItem('libraryView', 'list')
      respondWith(page([copy(11, 'Uzumaki')], 12, 2))
      const wrapper = await openLibrary('/?pagina=2')
      const fetchMock = respondWith(page([copy(1, 'Duna')], 12, 2))

      await wrapper.get('#order').setValue('NEWEST')
      await flushPromises()

      expect(wrapper.router.currentRoute.value.query).toEqual({})
      expect(fetchMock.mock.lastCall?.[0]).toBe('/api/copies?page=0&sort=NEWEST&size=10')
    })

    it('leaves an address beyond the last page', async () => {
      localStorage.setItem('libraryView', 'list')
      vi.stubGlobal('fetch', async (path: string) =>
        path.includes('page=8')
          ? new Response(page([], 3, 1))
          : new Response(page([copy(1, 'Duna')], 3, 1)),
      )

      const wrapper = await openLibrary('/?pagina=9')
      await flushPromises()

      expect(wrapper.router.currentRoute.value.query).toEqual({})
      expect(wrapper.findAll('tbody tr')).toHaveLength(1)
    })

    it('shows the series and volume of each copy', async () => {
      localStorage.setItem('libraryView', 'list')
      respondWith(
        page([
          { ...copy(1, 'Chaves', 'Locke & Key'), volume: 2 },
          { ...copy(2, 'Duna'), volume: 0 },
        ]),
      )

      const wrapper = await openLibrary()

      const rows = wrapper.findAll('tbody tr').map((row) => row.text())
      expect(rows[0]).toContain('Locke & Key')
      expect(rows[0]).toContain('Volume 2')
      expect(rows[1]).toContain('Único')
    })
  })
})
