import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { routes } from '@/router'
import type { CopyListItem } from '@/types/copy'

import LibraryView from '../LibraryView.vue'

/** The collections of the filter are answered apart, so that they do not count as calls. */
function stubFetch(fetchMock: typeof fetch) {
  vi.stubGlobal('fetch', async (path: string, init?: RequestInit) =>
    path.startsWith('/api/collections')
      ? new Response(
          JSON.stringify({ items: [{ id: 3, name: 'Terror' }], totalElements: 1, totalPages: 1 }),
        )
      : fetchMock(path, init),
  )
}

/** A search keeps the books found on a plain shelf; without it the library is the furniture. */
const SEARCH = '/?busca=u'

function respondWith(body: string, status = 200) {
  const fetchMock = vi.fn<typeof fetch>(async () => new Response(body, { status }))
  stubFetch(fetchMock)
  return fetchMock
}

function copy(id: number, title: string, series: string | null = null): CopyListItem {
  return {
    id,
    title,
    series,
    editionName: null,
    type: null,
    authors: [],
    volume: null,
    isbn: null,
    fallbackCoverColor: '#333333',
    coverId: null,
    lent: false,
    collections: [],
  }
}

function page(items: CopyListItem[], totalElements = items.length, totalPages = 1) {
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

  it('puts the copies found on the shelf and counts them', async () => {
    const fetchMock = respondWith(page([copy(1, 'Duna'), copy(2, 'Uzumaki')]))

    const wrapper = await openLibrary(SEARCH)

    expect(fetchMock).toHaveBeenCalledWith('/api/copies?page=0&query=u&sort=SHELF&size=24', {
      method: 'GET',
    })
    expect(shownTitles(wrapper)).toEqual(['Duna', 'Uzumaki'])
    expect(wrapper.text()).toContain('2 resultados para “u”')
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

    const wrapper = await openLibrary(SEARCH)

    const groups = wrapper.findAll('.series')
    expect(groups).toHaveLength(1)
    expect(groups[0]!.text()).toContain('Locke & Key · 2 volumes')
    expect(groups[0]!.findAll('.book')).toHaveLength(2)
  })

  it('keeps the same series in another edition apart, showing the edition', async () => {
    const perfect = (id: number) => ({
      ...copy(id, 'Soul Eater', 'Soul Eater'),
      editionName: 'Perfect Edition',
    })
    respondWith(
      page([
        copy(1, 'Soul Eater', 'Soul Eater'),
        copy(2, 'Soul Eater', 'Soul Eater'),
        perfect(3),
        perfect(4),
      ]),
    )

    const wrapper = await openLibrary(SEARCH)

    const labels = wrapper.findAll('.series > .label').map((label) => label.text())
    expect(labels).toEqual(['Soul Eater · 2 volumes', 'Soul Eater (Perfect Edition) · 2 volumes'])
    expect(wrapper.findAll('.edition-tag')).toHaveLength(2)
    expect(shownTitles(wrapper)).toContain('Soul Eater (Perfect Edition)')
  })

  it('invites to register when the collection is empty', async () => {
    respondWith(page([], 0, 0))

    const wrapper = await openLibrary()

    expect(wrapper.text()).toContain('Nenhum exemplar no acervo.')
    expect(wrapper.text()).toContain('Sua biblioteca começa com um livro')
    expect(wrapper.getComponent(RouterLinkStub).props('to')).toBe('/adicionar')
  })

  it('shows the covers one page at a time, taken from the address', async () => {
    respondWith(page([copy(1, 'Duna')], 25, 2))
    const wrapper = await openLibrary(SEARCH)
    expect(wrapper.text()).toContain('Mostrando 1–24 de 25 exemplares')

    const fetchMock = respondWith(page([copy(2, 'Uzumaki')], 25, 2))
    await wrapper.router.push('/?busca=u&pagina=2')
    await flushPromises()

    expect(fetchMock).toHaveBeenCalledWith('/api/copies?page=1&query=u&sort=SHELF&size=24', {
      method: 'GET',
    })
    expect(shownTitles(wrapper)).toEqual(['Uzumaki'])
    expect(wrapper.text()).not.toContain('Carregar mais')
  })

  it('asks again for the page that failed', async () => {
    respondWith('Bad Gateway', 502)
    const wrapper = await openLibrary('/?busca=u&pagina=2')

    const fetchMock = respondWith(page([copy(2, 'Uzumaki')], 25, 2))
    await click(wrapper, 'Tentar novamente')

    expect(fetchMock).toHaveBeenCalledWith('/api/copies?page=1&query=u&sort=SHELF&size=24', {
      method: 'GET',
    })
    expect(shownTitles(wrapper)).toEqual(['Uzumaki'])
  })

  it('shows the message sent by the back-end on errors', async () => {
    respondWith(JSON.stringify({ message: 'Token ausente ou inválido.', fields: [] }), 401)

    const wrapper = await openLibrary()

    expect(wrapper.get('[role="alert"]').text()).toContain('Token ausente ou inválido.')
    expect(wrapper.text()).not.toContain('Sua biblioteca começa')
  })

  it('lets the user try again when the service is down', async () => {
    respondWith('Bad Gateway', 502)
    const wrapper = await openLibrary(SEARCH)
    expect(wrapper.text()).toContain('Não foi possível falar com o serviço local.')

    respondWith(page([copy(1, 'Duna')]))
    await click(wrapper, 'Tentar novamente')

    expect(shownTitles(wrapper)).toEqual(['Duna'])
  })

  it('searches for the term in the address', async () => {
    const fetchMock = respondWith(page([copy(1, 'Duna')]))

    const wrapper = await openLibrary('/?busca=duna')

    expect(fetchMock).toHaveBeenCalledWith('/api/copies?page=0&query=duna&sort=SHELF&size=24', {
      method: 'GET',
    })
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
      // The furniture of the shelf mode asks for the shelves, of which there is none
      stubFetch(async (path) =>
        String(path).startsWith('/api/shelves')
          ? new Response('{"items":[],"totalElements":0,"totalPages":0}')
          : new Response(page([copy(1, 'Duna')])),
      )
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

    it('shows the situation of each copy', async () => {
      localStorage.setItem('libraryView', 'list')
      respondWith(
        page([
          { ...copy(1, 'Duna'), lent: true, collections: [{ id: 3, name: 'Terror' }] },
          copy(2, 'Uzumaki'),
        ]),
      )

      const wrapper = await openLibrary()

      const rows = wrapper.findAll('tbody tr').map((row) => row.text())
      // Collections are hidden for now
      // expect(rows[0]).toContain('Terror')
      expect(rows[0]).toContain('Emprestado')
      expect(rows[1]).toContain('No acervo')
    })

    it('asks for the filters of the address and keeps them when changing page', async () => {
      localStorage.setItem('libraryView', 'list')
      const fetchMock = respondWith(page([copy(1, 'Duna')], 20, 2))

      const wrapper = await openLibrary('/?colecao=3&situacao=no-acervo')

      expect(fetchMock.mock.calls[0]![0]).toContain('collectionId=3')
      expect(fetchMock.mock.calls[0]![0]).toContain('lent=false')
      const next = wrapper
        .findAllComponents(RouterLinkStub)
        .find((link) => link.text() === 'Próxima')
      expect(next!.props('to')).toMatchObject({
        query: { pagina: '2', colecao: '3', situacao: 'no-acervo' },
      })
    })

    it('puts a chosen situation in the address and starts again from the first page', async () => {
      localStorage.setItem('libraryView', 'list')
      const fetchMock = respondWith(page([copy(1, 'Duna')]))
      const wrapper = await openLibrary('/?pagina=2')

      await wrapper.get('#situation-filter').setValue('lent')
      await flushPromises()

      expect(wrapper.router.currentRoute.value.query).toEqual({ situacao: 'emprestado' })
      expect(fetchMock.mock.lastCall![0]).toContain('lent=true')
    })

    it('offers to clear the filters when nothing matches them', async () => {
      localStorage.setItem('libraryView', 'list')
      respondWith(page([], 0, 0))

      const wrapper = await openLibrary('/?situacao=emprestado')

      expect(wrapper.text()).toContain('Nenhum exemplar com esses filtros.')
      expect(wrapper.text()).toContain('Limpar filtros')
    })

    it('ignores the filters on the shelf', async () => {
      const fetchMock = respondWith(page([copy(1, 'Duna')]))

      await openLibrary('/?busca=u&situacao=emprestado')

      expect(fetchMock).toHaveBeenCalledWith('/api/copies?page=0&query=u&sort=SHELF&size=24', {
        method: 'GET',
      })
    })
  })
})
