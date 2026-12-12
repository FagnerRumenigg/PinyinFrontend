import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'

import { routes } from '@/router'
import type { CopyListItem, CopySummary } from '@/types/copy'
import type { ShelfDetail } from '@/types/shelf'

function summary(id: number, title: string): CopySummary {
  return {
    id,
    title,
    type: null,
    authors: [],
    series: null,
    volume: null,
    isbn: null,
    fallbackCoverColor: '#333333',
    coverId: null,
  }
}

function listed(id: number, title: string): CopyListItem {
  return { ...summary(id, title), lent: false, collections: [] }
}

const LIVING_ROOM: ShelfDetail = {
  id: 2,
  name: 'Sala',
  rows: [
    { id: 20, position: 1, copies: [summary(1, 'Uzumaki'), summary(2, 'Gideon Falls')] },
    { id: 21, position: 2, copies: [] },
  ],
}

function page(items: CopyListItem[]) {
  return { items, page: 0, size: 24, totalElements: items.length, totalPages: 1 }
}

type Answer = (path: string, method: string) => object | null

function stubBackend(answer: Answer) {
  const fetchMock = vi.fn<typeof fetch>(async (path, init) => {
    const body = answer(String(path), init?.method ?? 'GET')
    return body === null ? new Response(null, { status: 204 }) : new Response(JSON.stringify(body))
  })
  vi.stubGlobal('fetch', fetchMock)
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

  const click = async (label: string) => {
    const button = wrapper.findAll('button').find((candidate) => candidate.text() === label)
    await button!.trigger('click')
    await flushPromises()
  }
  const submit = async () => {
    await wrapper.get('form').trigger('submit')
    await flushPromises()
  }
  return { wrapper, click, submit, router }
}

afterEach(() => {
  unmount()
  vi.unstubAllGlobals()
})

describe('Estantes', () => {
  it('shows each shelf with its levels and how many books are on no shelf', async () => {
    stubBackend((path) =>
      path.startsWith('/api/copies')
        ? { ...page([]), totalElements: 3 }
        : [{ id: 2, name: 'Sala', rowCount: 3, copyCount: 1 }],
    )

    const { wrapper } = await open('/estantes')

    expect(wrapper.text()).toContain('Sala')
    expect(wrapper.text()).toContain('3 prateleiras · 1 exemplar')
    expect(wrapper.text()).toContain('Sem estante: 3 exemplares')
  })

  it('creates a shelf and opens it', async () => {
    const fetchMock = stubBackend((path, method) => {
      if (method === 'POST') return LIVING_ROOM
      if (path.startsWith('/api/copies')) return page([])
      return path === '/api/shelves' ? [] : LIVING_ROOM
    })
    const { wrapper, click, submit, router } = await open('/estantes')

    await click('Criar estante')
    await wrapper.get('#shelf-name').setValue('  Sala ')
    await submit()

    const posted = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST')!
    expect(JSON.parse(String(posted[1]?.body))).toEqual({ name: 'Sala' })
    expect(router.currentRoute.value.path).toBe('/estantes/2')
  })

  it('deletes a shelf only after the confirmation', async () => {
    const fetchMock = stubBackend((path, method) => {
      if (method === 'DELETE') return null
      return path.startsWith('/api/copies')
        ? page([])
        : [{ id: 2, name: 'Sala', rowCount: 1, copyCount: 0 }]
    })
    const { click, submit } = await open('/estantes')

    await click('…')
    await click('Excluir estante')
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'DELETE')).toBe(false)
    await submit()

    expect(fetchMock).toHaveBeenCalledWith('/api/shelves/2', { method: 'DELETE' })
  })
})

describe('Estante', () => {
  it('shows one tab per level and only the books of the chosen one', async () => {
    stubBackend(() => LIVING_ROOM)

    const { wrapper } = await open('/estantes/2')

    expect(wrapper.findAll('[role="tab"]').map((tab) => tab.text())).toEqual([
      'Prateleira 1',
      'Prateleira 2',
    ])
    expect(wrapper.text()).toContain('Uzumaki')
    await wrapper.findAll('[role="tab"]')[1]!.trigger('click')
    expect(wrapper.text()).not.toContain('Uzumaki')
    expect(wrapper.text()).toContain('Prateleira vazia')
  })

  it('opens the level asked for in the address', async () => {
    stubBackend(() => LIVING_ROOM)

    const { wrapper } = await open('/estantes/2?prateleira=21')

    expect(wrapper.get('[aria-selected="true"]').text()).toBe('Prateleira 2')
  })

  it('adds a level and goes to it', async () => {
    const withThird: ShelfDetail = {
      ...LIVING_ROOM,
      rows: [...LIVING_ROOM.rows, { id: 22, position: 3, copies: [] }],
    }
    const fetchMock = stubBackend((_path, method) => (method === 'POST' ? withThird : LIVING_ROOM))
    const { wrapper } = await open('/estantes/2')

    await wrapper.get('[aria-label="Adicionar prateleira"]').trigger('click')
    await flushPromises()

    expect(fetchMock).toHaveBeenCalledWith('/api/shelves/2/rows', expect.anything())
    expect(wrapper.get('[aria-selected="true"]').text()).toBe('Prateleira 3')
  })

  it('takes a book off the shelf', async () => {
    const without: ShelfDetail = {
      ...LIVING_ROOM,
      rows: [
        { ...LIVING_ROOM.rows[0]!, copies: [summary(2, 'Gideon Falls')] },
        LIVING_ROOM.rows[1]!,
      ],
    }
    const fetchMock = stubBackend((_path, method) => (method === 'POST' ? without : LIVING_ROOM))
    const { wrapper } = await open('/estantes/2')

    await wrapper.get('[aria-label="Tirar Uzumaki da estante"]').trigger('click')
    await flushPromises()

    const posted = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST')!
    expect(posted[0]).toBe('/api/shelves/2/copies/removal')
    expect(JSON.parse(String(posted[1]?.body))).toEqual({ copyIds: [1] })
    expect(wrapper.text()).not.toContain('Uzumaki')
  })

  it('removes a level only after the confirmation', async () => {
    const fetchMock = stubBackend((_path, method) => (method === 'DELETE' ? null : LIVING_ROOM))
    const { click, submit } = await open('/estantes/2')

    await click('Remover esta prateleira')
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'DELETE')).toBe(false)
    await submit()

    expect(fetchMock).toHaveBeenCalledWith('/api/shelves/2/rows/20', { method: 'DELETE' })
  })

  it('does not offer to remove the only level', async () => {
    stubBackend(() => ({ ...LIVING_ROOM, rows: [LIVING_ROOM.rows[1]!] }))

    const { wrapper } = await open('/estantes/2')

    expect(wrapper.text()).not.toContain('Remover esta prateleira')
  })
})

describe('Colocar na estante', () => {
  it('offers the books on no shelf and places the marked ones in the chosen level', async () => {
    const fetchMock = stubBackend((path, method) => {
      if (path.startsWith('/api/copies')) return page([listed(7, 'Akira'), listed(8, 'Berserk')])
      if (path === '/api/shelves') return [{ id: 2, name: 'Sala', rowCount: 2, copyCount: 2 }]
      return method === 'POST' ? LIVING_ROOM : LIVING_ROOM
    })
    const { wrapper, submit, router } = await open('/estantes/colocar?estante=2&prateleira=21')

    const listings = fetchMock.mock.calls.map(([path]) => String(path))
    expect(listings.some((path) => path.includes('unplaced=true'))).toBe(true)
    await wrapper.findAll('input[type="checkbox"]')[1]!.setValue(true)
    expect(wrapper.text()).toContain('Colocar 1 exemplar')
    await submit()

    const posted = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST')!
    expect(posted[0]).toBe('/api/shelves/2/rows/21/copies')
    expect(JSON.parse(String(posted[1]?.body))).toEqual({ copyIds: [8] })
    expect(router.currentRoute.value.path).toBe('/estantes/2')
    expect(router.currentRoute.value.query.prateleira).toBe('21')
  })

  it('asks to create a shelf first when there is none', async () => {
    stubBackend((path) => (path.startsWith('/api/copies') ? page([]) : []))

    const { wrapper } = await open('/estantes/colocar')

    expect(wrapper.text()).toContain('Crie uma estante antes')
  })
})
