/* oxlint-disable vitest/no-disabled-tests */
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'

import { useNotice } from '@/composables/useNotice'
import { routes } from '@/router'
import type { Collection } from '@/types/collection'
import type { CopyListItem } from '@/types/copy'

function copy(id: number, title: string, collections: number[] = [], lent = false): CopyListItem {
  return {
    id,
    title,
    type: null,
    authors: ['Ram V'],
    series: null,
    editionName: null,
    volume: null,
    isbn: null,
    fallbackCoverColor: '#333333',
    coverId: null,
    lent,
    collections: collections.map((collection) => ({ id: collection, name: 'Terror' })),
  }
}

const TERROR: Collection = {
  id: 3,
  name: 'Terror',
  description: 'Para perder o sono.',
  copyCount: 1,
  preview: [copy(1, 'Uzumaki')],
}

function page(items: CopyListItem[]) {
  return { items, page: 0, size: 24, totalElements: items.length, totalPages: 1 }
}

type Answer = (path: string, method: string) => object | null

/** Each request is answered according to its address; null means "no content". */
function stubBackend(answer: Answer) {
  const fetchMock = vi.fn<typeof fetch>(async (path, init) => {
    const body = answer(String(path), init?.method ?? 'GET')
    return body === null ? new Response(null, { status: 204 }) : new Response(JSON.stringify(body))
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

const collectionPage = (...items: object[]) => ({
  items,
  totalElements: items.length,
  totalPages: items.length ? 1 : 0,
})

let unmount = () => {}

async function open(address: string) {
  const router = createRouter({ history: createMemoryHistory(), routes })
  router.push(address)
  await router.isReady()
  const wrapper = mount(RouterView, { global: { plugins: [router] } })
  unmount = () => wrapper.unmount()
  await flushPromises()

  const click = async (label: string) => {
    const button = wrapper.findAll('button').find((candidate) => candidate.text() === label)
    await button!.trigger('click')
    await flushPromises()
  }
  const submit = async () => {
    await wrapper.get('form').trigger('submit')
    await flushPromises()
  }
  const currentPath = () => router.currentRoute.value.path
  return { wrapper, click, submit, currentPath }
}

afterEach(() => {
  unmount()
  vi.unstubAllGlobals()
})

// Collections are hidden for now: these screens have no route to be opened
describe.skip('the manual order of a collection', () => {
  afterEach(() => localStorage.clear())

  const BOOKS = [copy(1, 'Akira', [3]), copy(2, 'Berserk', [3]), copy(3, 'Claymore', [3])]

  async function openManual(total = BOOKS.length) {
    localStorage.setItem('collectionOrder:3', 'MANUAL')
    const fetchMock = stubBackend((path, method) => {
      if (method === 'PUT') return null
      if (path.startsWith('/api/copies')) return { ...page(BOOKS), totalElements: total }
      return { ...TERROR, copyCount: total }
    })
    const opened = await open('/colecoes/3')
    const moves = () =>
      fetchMock.mock.calls
        .filter(([, init]) => init?.method === 'PUT')
        .map(([path, init]) => [String(path), JSON.parse(String(init?.body))])
    const titles = () =>
      opened.wrapper.findAll('li[data-copy-id]').map((book) => book.attributes('title'))
    return { ...opened, fetchMock, moves, titles }
  }

  it('asks for the copies in the order of the person', async () => {
    const { fetchMock } = await openManual()

    expect(fetchMock.mock.calls.some(([path]) => String(path).includes('sort=MANUAL'))).toBe(true)
  })

  it('moves a book with the keyboard, showing it at once in its new place', async () => {
    const { wrapper, moves, titles } = await openManual()

    await wrapper.get('li[data-copy-id="2"]').trigger('keydown', { key: 'ArrowLeft', altKey: true })
    await flushPromises()

    expect(titles()).toEqual(['Berserk', 'Akira', 'Claymore'])
    expect(moves()).toEqual([['/api/collections/3/copies/2/position', { position: 0 }]])
  })

  it('does not move the first book further back', async () => {
    const { wrapper, moves } = await openManual()

    await wrapper.get('li[data-copy-id="1"]').trigger('keydown', { key: 'ArrowLeft', altKey: true })
    await flushPromises()

    expect(moves()).toEqual([])
  })

  it('takes a book to a position of another page', async () => {
    const { wrapper, moves } = await openManual(60)

    await wrapper.get('li[data-copy-id="1"]').trigger('contextmenu')
    await wrapper.get('#position').setValue(30)
    await wrapper.get('form.dialog-form').trigger('submit')
    await flushPromises()

    expect(moves()).toEqual([['/api/collections/3/copies/1/position', { position: 29 }]])
    expect(useNotice().message.value).toBe('“Akira” foi para a posição 30.')
  })

  it('cannot be changed while searching', async () => {
    const { wrapper } = await openManual()

    const search = wrapper.get('#copy-search')
    await search.setValue('a')
    await new Promise((resolve) => setTimeout(resolve, 500))
    await flushPromises()

    expect(wrapper.text()).toContain('Limpe a pesquisa para reorganizar.')
    expect(wrapper.find('li[draggable="true"]').exists()).toBe(false)
  })
})

describe.skip('Coleções', () => {
  it('shows each collection with its count and an empty one as such', async () => {
    const empty = { ...TERROR, id: 4, name: 'Próximas', copyCount: 0, preview: [] }
    stubBackend(() => collectionPage(TERROR, empty))

    const { wrapper } = await open('/colecoes')

    expect(wrapper.text()).toContain('1 exemplar')
    expect(wrapper.text()).toContain('0 exemplares')
    expect(wrapper.text()).toContain('Ainda sem exemplares')
  })

  it('shows the collections one page at a time', async () => {
    const fetchMock = stubBackend((path) => ({
      ...collectionPage(path.includes('page=1') ? { ...TERROR, id: 4, name: 'Zumbis' } : TERROR),
      totalElements: 25,
      totalPages: 2,
    }))
    const { wrapper, click } = await open('/colecoes')
    expect(wrapper.text()).toContain('Mostrando 1–24 de 25 coleções')

    await click('Próxima')

    expect(fetchMock).toHaveBeenCalledWith('/api/collections?sort=NAME&page=1&size=24', {
      method: 'GET',
    })
    expect(wrapper.text()).toContain('Zumbis')
  })

  it('creates a collection and opens it', async () => {
    const fetchMock = stubBackend((path, method) => {
      if (method === 'POST') return TERROR
      if (path.startsWith('/api/copies')) return page([])
      return path.startsWith('/api/collections?') ? collectionPage() : TERROR
    })
    const { wrapper, click, submit, currentPath } = await open('/colecoes')

    await click('Criar coleção')
    await wrapper.get('#collection-name').setValue('  Terror ')
    await submit()

    const posted = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST')!
    expect(JSON.parse(String(posted[1]?.body))).toEqual({ name: 'Terror', description: null })
    expect(currentPath()).toBe('/colecoes/3')
  })

  it('deletes a collection only after the confirmation', async () => {
    const fetchMock = stubBackend((_path, method) =>
      method === 'DELETE' ? null : collectionPage(TERROR),
    )
    const { click, submit } = await open('/colecoes')

    await click('…')
    await click('Excluir coleção')
    // Only the list was asked for so far
    expect(fetchMock.mock.calls).toHaveLength(1)
    await submit()

    expect(fetchMock).toHaveBeenCalledWith('/api/collections/3', { method: 'DELETE' })
  })
})

describe.skip('Coleção', () => {
  it('lists only its copies and marks the lent ones', async () => {
    const fetchMock = stubBackend((path) =>
      path.startsWith('/api/copies') ? page([copy(1, 'Uzumaki', [3], true)]) : TERROR,
    )

    const { wrapper } = await open('/colecoes/3')

    const listed = fetchMock.mock.calls.map(([path]) => String(path))
    expect(listed).toContain(
      '/api/copies?page=0&sort=SHELF&size=24&collectionId=3&searchAuthors=true',
    )
    expect(wrapper.text()).toContain('Emprestado')
  })

  it('adds the marked copies, never the ones already there', async () => {
    const fetchMock = stubBackend((path) =>
      path.startsWith('/api/copies')
        ? page([copy(1, 'Uzumaki', [3]), copy(2, 'Gideon Falls')])
        : TERROR,
    )
    const { wrapper, submit, currentPath } = await open('/colecoes/3/adicionar')

    const boxes = wrapper.findAll('input[type="checkbox"]')
    expect(boxes[0]!.attributes('disabled')).toBeDefined()
    expect(wrapper.text()).toContain('Já está na coleção')
    await boxes[1]!.setValue(true)
    expect(wrapper.text()).toContain('Adicionar 1 exemplar')
    await submit()

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/collections/3/copies',
      expect.objectContaining({ method: 'POST', body: '{"copyIds":[2]}' }),
    )
    expect(currentPath()).toBe('/colecoes/3')
  })

  it('marks all at once only the ones that are not in the collection yet', async () => {
    const fetchMock = stubBackend((path) => {
      if (path.startsWith('/api/copies/selection/ids')) return [2, 4]
      if (path.startsWith('/api/copies/selection')) return { total: 2, series: [], authors: [] }
      return path.startsWith('/api/copies') ? page([copy(2, 'Gideon Falls')]) : TERROR
    })
    const { wrapper, click } = await open('/colecoes/3/adicionar')

    await click('Selecionar todos (2)')

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/copies/selection/ids?searchAuthors=true&excludedCollectionId=3',
      { method: 'GET' },
    )
    expect(wrapper.text()).toContain('2 selecionados')
  })

  it('takes the marked copies out of the collection', async () => {
    const fetchMock = stubBackend((path) =>
      path.startsWith('/api/copies') ? page([copy(1, 'Uzumaki', [3])]) : TERROR,
    )
    const { wrapper, submit } = await open('/colecoes/3/organizar')

    await wrapper.get('input[type="checkbox"]').setValue(true)
    await submit()

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/collections/3/copies/removal',
      expect.objectContaining({ method: 'POST', body: '{"copyIds":[1]}' }),
    )
  })
})

describe.skip('Coleções do exemplar', () => {
  it('saves the marked collections together with the new copy', async () => {
    const fetchMock = stubBackend((path, method) => {
      if (method === 'POST') return { title: 'Duna' }
      if (path.startsWith('/api/collections')) return collectionPage(TERROR)
      return page([])
    })
    const { wrapper, submit } = await open('/adicionar')

    await wrapper.get('#title').setValue('Duna')
    await wrapper.get('input[type="checkbox"]').setValue(true)
    expect(wrapper.get('.tags').text()).toContain('Terror')
    await submit()

    const posted = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST')!
    expect(JSON.parse(String(posted[1]?.body))).toMatchObject({ collectionIds: [3] })
  })
})
