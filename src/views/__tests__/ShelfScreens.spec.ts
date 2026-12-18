import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'

import { rememberMoment, takeMoment } from '@/composables/copyMoments'
import { focusedShelfId } from '@/composables/shelvesFocus'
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
    editionName: null,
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
    {
      id: 20,
      position: 1,
      name: null,
      copies: [summary(1, 'Uzumaki'), summary(2, 'Gideon Falls')],
    },
    { id: 21, position: 2, name: null, copies: [] },
  ],
}

function page(items: CopyListItem[]) {
  return { items, page: 0, size: 24, totalElements: items.length, totalPages: 1 }
}

function shelfPage(...items: { id: number; name: string }[]) {
  return { items, totalElements: items.length, totalPages: items.length ? 1 : 0 }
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
  focusedShelfId.value = null
  localStorage.clear()
  vi.unstubAllGlobals()
})

/** The library of the shelf mode: the copies, the shelves and the copies that are on none. */
function stubLibrary(
  shelves: ShelfDetail[],
  loose: CopyListItem[] = [],
  loan: object | null = null,
) {
  return stubBackend((path, method) => {
    if (method !== 'GET') return shelves[0] ?? null
    if (path === '/api/copies/1') {
      return { ...listed(1, 'Uzumaki'), removal: null, loan }
    }
    if (path.startsWith('/api/copies/selection/ids')) {
      return loose.map(({ id }) => id)
    }
    if (path.startsWith('/api/copies')) {
      return path.includes('unplaced') ? page(loose) : page([listed(1, 'Uzumaki')])
    }
    const shelf = shelves.find(({ id }) => path === `/api/shelves/${id}`)
    return (
      shelf ??
      shelfPage(...shelves.map(({ id, name, rows }) => ({ id, name, rowCount: rows.length })))
    )
  })
}

const sentLayout = (fetchMock: ReturnType<typeof stubBackend>) => {
  const call = fetchMock.mock.calls.find(([, init]) => init?.method === 'PUT')
  return call && { path: call[0], body: JSON.parse(String(call[1]?.body)) as unknown }
}

const posts = (fetchMock: ReturnType<typeof stubBackend>) =>
  fetchMock.mock.calls.filter(([, init]) => init?.method === 'POST')

describe('Estante da biblioteca', () => {
  it('boxes the volumes of a series that stand together, with its name and edition', async () => {
    const volume = (id: number, series: string, editionName: string | null = null) => ({
      ...summary(id, series),
      series,
      editionName,
    })
    const copies = [
      volume(1, 'Soul Eater', 'Perfect Edition'),
      volume(2, 'Soul Eater', 'Perfect Edition'),
      volume(3, 'Soul Eater'),
      summary(4, 'Duna'),
    ]
    stubLibrary([{ ...LIVING_ROOM, rows: [{ id: 20, position: 1, name: null, copies }] }])

    const { wrapper } = await open('/')

    // A volume alone in its edition stands loose, as a book without a series
    const boxes = wrapper.findAll('.box')
    expect(boxes).toHaveLength(1)
    expect(boxes[0]!.findAll('[data-copy-id]')).toHaveLength(2)
    expect(boxes[0]!.get('.series-name').text()).toBe('Soul Eater')
    expect(boxes[0]!.get('.edition-name').text()).toBe('Perfect Edition')
    expect(wrapper.findAll('[data-copy-id]')).toHaveLength(4)
  })

  it('shows every level of the shelf at once, and the copies on none', async () => {
    stubLibrary([LIVING_ROOM], [listed(7, 'Akira')])

    const { wrapper } = await open('/')

    expect(wrapper.text()).toContain('Sala')
    expect(wrapper.text()).toContain('2 prateleiras · 2 exemplares')
    expect(wrapper.find('[aria-label="Livros da prateleira 1"]').text()).toContain('Uzumaki')
    expect(wrapper.find('[aria-label="Livros da prateleira 2"]').text()).toContain(
      'Prateleira vazia',
    )
    expect(wrapper.find('[aria-label="Livros sem estante"]').text()).toContain('1 exemplar')
    expect(wrapper.text()).toContain('Akira')
  })

  it('invites to create the first shelf', async () => {
    stubLibrary([])

    const { wrapper } = await open('/')

    expect(wrapper.text()).toContain('Você ainda não criou nenhuma estante.')
  })

  it('creates a shelf', async () => {
    const fetchMock = stubLibrary([LIVING_ROOM])
    const { wrapper, click, submit } = await open('/')

    await click('Nova estante')
    await wrapper.get('#shelf-name').setValue('  Quarto ')
    await submit()

    const [path, init] = posts(fetchMock)[0]!
    expect(path).toBe('/api/shelves')
    expect(JSON.parse(String(init?.body))).toEqual({ name: 'Quarto' })
  })

  it('deletes a shelf only after the confirmation', async () => {
    const fetchMock = stubLibrary([LIVING_ROOM])
    const { wrapper, click, submit } = await open('/')

    await wrapper.get('[aria-label="Ações da estante Sala"]').trigger('click')
    await click('Excluir estante')
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'DELETE')).toBe(false)
    await submit()

    expect(fetchMock).toHaveBeenCalledWith('/api/shelves/2', { method: 'DELETE' })
  })

  it('adds a level with the button below the furniture', async () => {
    const fetchMock = stubLibrary([LIVING_ROOM])
    const { click } = await open('/')

    await click('Adicionar prateleira')

    expect(posts(fetchMock)[0]![0]).toBe('/api/shelves/2/rows')
  })

  it('names a level', async () => {
    const fetchMock = stubLibrary([LIVING_ROOM])
    const { wrapper, click, submit } = await open('/')

    await wrapper.get('[aria-label="Ações da prateleira 1"]').trigger('click')
    await click('Nomear prateleira')
    await wrapper.get('#row-name').setValue(' Mangás ')
    await submit()

    const [path, init] = fetchMock.mock.calls.find(([, sent]) => sent?.method === 'PUT')!
    expect(path).toBe('/api/shelves/2/rows/20')
    expect(JSON.parse(String(init?.body))).toEqual({ name: 'Mangás' })
  })

  it('calls a level by its name', async () => {
    const [first, second] = LIVING_ROOM.rows
    stubLibrary([{ ...LIVING_ROOM, rows: [{ ...first!, name: 'Mangás' }, second!] }])
    const { wrapper } = await open('/')

    const level = wrapper.get('.level')
    expect(level.get('h3').text()).toBe('Mangás')
    expect(level.get('.count').text()).toBe('2 exemplares')
    expect(wrapper.find('[aria-label="Ações da prateleira “Mangás”"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Prateleira 2')
  })

  it('takes a book off the shelf', async () => {
    const fetchMock = stubLibrary([LIVING_ROOM])
    const { wrapper } = await open('/')

    await wrapper.get('[aria-label="Tirar Uzumaki da estante"]').trigger('click')
    await flushPromises()

    const [path, init] = posts(fetchMock)[0]!
    expect(path).toBe('/api/shelves/2/copies/removal')
    expect(JSON.parse(String(init?.body))).toEqual({ copyIds: [1] })
  })

  it('removes a level only after the confirmation', async () => {
    const fetchMock = stubLibrary([LIVING_ROOM])
    const { wrapper, click, submit } = await open('/')

    await wrapper.get('[aria-label="Ações da prateleira 1"]').trigger('click')
    await click('Remover prateleira')
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'DELETE')).toBe(false)
    await submit()

    expect(fetchMock).toHaveBeenCalledWith('/api/shelves/2/rows/20', { method: 'DELETE' })
  })

  it('does not offer to remove the only level', async () => {
    stubLibrary([{ ...LIVING_ROOM, rows: [LIVING_ROOM.rows[1]!] }])
    const { wrapper } = await open('/')

    await wrapper.get('[aria-label="Ações da prateleira 2"]').trigger('click')

    expect(wrapper.text()).toContain('Adicionar livros')
    expect(wrapper.text()).not.toContain('Remover prateleira')
  })

  it('moves a book to the right with the keyboard', async () => {
    const fetchMock = stubLibrary([LIVING_ROOM])
    const { wrapper } = await open('/')

    await wrapper.get('[data-copy-id="1"]').trigger('keydown', { key: 'ArrowRight', altKey: true })
    await flushPromises()

    expect(sentLayout(fetchMock)).toEqual({
      path: '/api/shelves/2/layout',
      body: {
        rows: [
          { rowId: 20, copyIds: [2, 1], pileStarts: [2] },
          { rowId: 21, copyIds: [], pileStarts: [] },
        ],
      },
    })
  })

  it('does not send anything for a book already at the end', async () => {
    const fetchMock = stubLibrary([LIVING_ROOM])
    const { wrapper } = await open('/')

    await wrapper.get('[data-copy-id="1"]').trigger('keydown', { key: 'ArrowLeft', altKey: true })
    await flushPromises()

    expect(sentLayout(fetchMock)).toBeUndefined()
  })

  it('drags a book to another level', async () => {
    const fetchMock = stubLibrary([LIVING_ROOM])
    const { wrapper } = await open('/')

    await wrapper.get('[data-copy-id="1"]').trigger('dragstart')
    await wrapper.get('[aria-label="Livros da prateleira 2"]').trigger('drop')
    await flushPromises()

    expect(sentLayout(fetchMock)?.body).toEqual({
      rows: [
        { rowId: 20, copyIds: [2], pileStarts: [2] },
        { rowId: 21, copyIds: [1], pileStarts: [1] },
      ],
    })
  })

  it('scrolls the page along with a book dragged to the border of the window', async () => {
    stubLibrary([LIVING_ROOM])
    const scrollBy = vi.fn<(x: number, y: number) => void>()
    vi.stubGlobal('scrollBy', scrollBy)
    const { wrapper } = await open('/')
    const dragOver = (clientY: number) =>
      window.dispatchEvent(new MouseEvent('dragover', { clientY }))

    dragOver(window.innerHeight)
    expect(scrollBy).not.toHaveBeenCalled()

    await wrapper.get('[data-copy-id="1"]').trigger('dragstart')
    dragOver(window.innerHeight / 2)
    expect(scrollBy).not.toHaveBeenCalled()
    dragOver(window.innerHeight)
    expect(scrollBy.mock.lastCall![1]).toBeGreaterThan(0)
    dragOver(0)
    expect(scrollBy.mock.lastCall![1]).toBeLessThan(0)
  })

  it('organizes the shelf only after the confirmation', async () => {
    const fetchMock = stubLibrary([LIVING_ROOM])
    const { wrapper, click, submit } = await open('/')

    await wrapper.get('[aria-label="Ações da estante Sala"]').trigger('click')
    await click('Organizar automaticamente')
    expect(posts(fetchMock)).toHaveLength(0)
    await submit()

    expect(posts(fetchMock)[0]![0]).toBe('/api/shelves/2/organization')
  })

  it('offers how the books stand only on the furniture', async () => {
    stubLibrary([LIVING_ROOM])
    const { wrapper, click } = await open('/')

    expect(wrapper.find('[role="group"][aria-label="Livros"]').exists()).toBe(true)
    await click('Lista')

    expect(wrapper.find('[role="group"][aria-label="Livros"]').exists()).toBe(false)
  })

  it('stands the books showing their spines, and remembers the choice', async () => {
    stubLibrary([LIVING_ROOM])
    const { wrapper, click } = await open('/')

    await click('Lombada')

    expect(wrapper.findAll('[aria-label="Livros da prateleira 1"] .spine')).toHaveLength(2)
    expect(wrapper.get('[aria-label="Tirar Uzumaki da estante"]').text()).toBe('×')
    expect(localStorage.getItem('shelfBookFace')).toBe('spine')
  })

  it('opens on the books with no shelf, where a new one arrives', async () => {
    rememberMoment(7, 'arrived')
    stubLibrary([LIVING_ROOM], [listed(7, 'Akira')])

    const { wrapper } = await open('/')

    expect(
      wrapper.get('[aria-label="Ir para os livros sem estante"]').attributes('aria-current'),
    ).toBe('true')
    expect(wrapper.find('[aria-label="Livros sem estante"] .arriving').exists()).toBe(true)
  })

  it('brings no book in when that animation is turned off', async () => {
    localStorage.setItem('stillAnimations', 'arrival')
    rememberMoment(7, 'arrived')
    stubLibrary([LIVING_ROOM], [listed(7, 'Akira')])

    const { wrapper } = await open('/')

    expect(wrapper.find('.arriving').exists()).toBe(false)
  })

  it('asks for the books of a shelf only when it is on the screen', async () => {
    const fetchMock = stubLibrary([LIVING_ROOM, { ...LIVING_ROOM, id: 3, name: 'Quarto' }])
    const { wrapper } = await open('/')
    const asked = () => fetchMock.mock.calls.map(([path]) => String(path))
    expect(asked()).toContain('/api/shelves/2')
    expect(asked()).not.toContain('/api/shelves/3')

    await wrapper.get('.track').trigger('keydown', { key: 'ArrowRight' })
    await flushPromises()

    expect(asked()).toContain('/api/shelves/3')
  })

  it('passes from one shelf to another with the arrows at the sides', async () => {
    stubLibrary([LIVING_ROOM, { ...LIVING_ROOM, id: 3, name: 'Quarto' }])
    const { wrapper } = await open('/')
    const previous = () => wrapper.get('button[aria-label="Estante anterior"]')
    expect(previous().attributes('aria-disabled')).toBe('true')

    await wrapper.get('button[aria-label="Próxima estante"]').trigger('click')

    expect(wrapper.findAll('.room-tab')[1]!.attributes('aria-current')).toBe('true')
    expect(previous().attributes('aria-disabled')).toBe('false')
  })

  it('shows no arrows while there is no shelf to pass to', async () => {
    stubLibrary([])
    const { wrapper } = await open('/')

    expect(wrapper.find('button[aria-label="Próxima estante"]').exists()).toBe(false)
  })

  it('goes to the next shelf with the keyboard', async () => {
    stubLibrary([LIVING_ROOM, { ...LIVING_ROOM, id: 3, name: 'Quarto' }])
    const { wrapper } = await open('/')

    await wrapper.get('.track').trigger('keydown', { key: 'ArrowRight' })

    expect(wrapper.findAll('.room-tab')[1]!.attributes('aria-current')).toBe('true')
  })
})

describe('Modo pilha', () => {
  /** Level 20 has two piles: Uzumaki and Gideon Falls, then Akira alone. */
  const PILED: ShelfDetail = {
    ...LIVING_ROOM,
    rows: [
      {
        id: 20,
        position: 1,
        name: null,
        copies: [
          summary(1, 'Uzumaki'),
          summary(2, 'Gideon Falls'),
          { ...summary(3, 'Akira'), startsPile: true },
        ],
      },
      LIVING_ROOM.rows[1]!,
    ],
  }

  async function openPiles() {
    const fetchMock = stubLibrary([PILED])
    const page = await open('/')
    await page.click('Pilha')
    const level = () => page.wrapper.get('[aria-label="Livros da prateleira 1"]')
    const press = async (copyId: number, key: string) => {
      await page.wrapper.get(`[data-copy-id="${copyId}"]`).trigger('keydown', { key, altKey: true })
      await flushPromises()
    }
    const menuOf = async (copyId: number) => {
      await page.wrapper.get(`[data-copy-id="${copyId}"]`).trigger('contextmenu', { clientX: 50 })
      return page.wrapper.findAll('[role="menuitem"]').map((item) => item.text())
    }
    const firstRow = () => (sentLayout(fetchMock)?.body as { rows: object[] } | undefined)?.rows[0]
    return { ...page, level, press, menuOf, firstRow }
  }

  it('lays the books down in their piles and remembers the choice', async () => {
    const { level, wrapper } = await openPiles()

    const piles = level().findAll('[data-pile]')
    expect(piles.map((pile) => pile.findAll('.spine.lying').length)).toEqual([2, 1])
    expect(wrapper.get('[aria-label="Tirar Uzumaki da estante"]').text()).toBe('×')
    expect(localStorage.getItem('shelfBookFace')).toBe('pile')
  })

  it('starts a pile at a book, from the menu', async () => {
    const { menuOf, click, firstRow } = await openPiles()

    expect(await menuOf(2)).toContain('Começar uma pilha aqui')
    await click('Começar uma pilha aqui')

    expect(firstRow()).toEqual({ rowId: 20, copyIds: [1, 2, 3], pileStarts: [1, 2, 3] })
  })

  it('joins a pile to the one on its left, from the menu', async () => {
    const { menuOf, click, firstRow } = await openPiles()

    expect(await menuOf(3)).toContain('Juntar com a pilha da esquerda')
    await click('Juntar com a pilha da esquerda')

    expect(firstRow()).toEqual({ rowId: 20, copyIds: [1, 2, 3], pileStarts: [1] })
  })

  it('offers nothing about piles for the first book of the level', async () => {
    const { menuOf } = await openPiles()

    const options = await menuOf(1)

    expect(options).not.toContain('Começar uma pilha aqui')
    expect(options).not.toContain('Juntar com a pilha da esquerda')
  })

  it('moves a book down its pile with the keyboard', async () => {
    const { press, firstRow } = await openPiles()

    await press(1, 'ArrowDown')

    expect(firstRow()).toEqual({ rowId: 20, copyIds: [2, 1, 3], pileStarts: [2, 3] })
  })

  it('takes a book to the next pile with the keyboard', async () => {
    const { press, firstRow } = await openPiles()

    await press(2, 'ArrowDown')

    expect(firstRow()).toEqual({ rowId: 20, copyIds: [1, 3, 2], pileStarts: [1, 3] })
  })

  it('puts a book dropped beside the piles in a pile of its own', async () => {
    const { wrapper, level, firstRow } = await openPiles()

    await wrapper.get('[data-copy-id="2"]').trigger('dragstart')
    // jsdom gives no sizes: a pointer past them all is beside every pile
    await level().trigger('drop', { clientX: 500 })
    await flushPromises()

    expect(firstRow()).toEqual({ rowId: 20, copyIds: [1, 3, 2], pileStarts: [1, 3, 2] })
  })
})

describe('Menu do livro', () => {
  async function openMenu(shelf: ShelfDetail = LIVING_ROOM, loan: object | null = null) {
    const fetchMock = stubLibrary([shelf], [], loan)
    const page = await open('/')
    await page.wrapper.get('[data-copy-id="1"]').trigger('contextmenu', { clientX: 50 })
    return { ...page, fetchMock }
  }

  const options = (wrapper: Awaited<ReturnType<typeof open>>['wrapper']) =>
    wrapper.findAll('[role="menuitem"]').map((item) => item.text())

  it('opens with the right button and closes with Escape', async () => {
    const { wrapper } = await openMenu()

    expect(options(wrapper)).toEqual([
      'Abrir detalhes',
      'Emprestar',
      'Editar',
      'Mover para…',
      'Tirar da estante',
      'Remover do acervo',
    ])
    await wrapper.get('[role="menu"]').trigger('keydown', { key: 'Escape' })
    expect(wrapper.find('[role="menu"]').exists()).toBe(false)
  })

  it('offers the return of a lent book and asks who has it', async () => {
    const [first, second] = LIVING_ROOM.rows
    const lent = { ...first!, copies: [{ ...summary(1, 'Uzumaki'), lent: true }] }
    const { wrapper, click, fetchMock } = await openMenu(
      { ...LIVING_ROOM, rows: [lent, second!] },
      { id: 4, recipient: 'Ana', lentOn: '2026-01-10', dueOn: null, note: null },
    )

    expect(options(wrapper)).not.toContain('Emprestar')
    await click('Registrar devolução')

    expect(fetchMock).toHaveBeenCalledWith('/api/copies/1', { method: 'GET' })
    expect(wrapper.find('dialog').text()).toContain('Ana')
  })

  it('goes to the screen that lends the book', async () => {
    const { click, router } = await openMenu()

    await click('Emprestar')

    expect(router.currentRoute.value.path).toBe('/exemplar/1/emprestar')
  })

  it('takes the book off the shelf', async () => {
    const { click, fetchMock } = await openMenu()

    await click('Tirar da estante')

    expect(posts(fetchMock)[0]![0]).toBe('/api/shelves/2/copies/removal')
  })

  it('moves the book to a chosen level', async () => {
    const { wrapper, click, fetchMock } = await openMenu()

    await click('Mover para…')
    await wrapper.get('#place-row').setValue(21)
    await wrapper.get('dialog form').trigger('submit')
    await flushPromises()

    const [path, init] = posts(fetchMock)[0]!
    expect(path).toBe('/api/shelves/2/rows/21/copies')
    expect(JSON.parse(String(init?.body))).toEqual({ copyIds: [1] })
    // Nobody showed it on the new level here: the moment is still to be used
    expect(takeMoment(1, 'arrived')).toBe(true)
  })
})

describe('Colocar na estante', () => {
  it('offers the books on no shelf and places the marked ones in the chosen level', async () => {
    const fetchMock = stubBackend((path, method) => {
      if (path.startsWith('/api/copies/selection/ids')) return []
      if (path.startsWith('/api/copies')) return page([listed(7, 'Akira'), listed(8, 'Berserk')])
      if (path.startsWith('/api/shelves?')) return shelfPage({ id: 2, name: 'Sala' })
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
    expect(router.currentRoute.value.path).toBe('/')
  })

  async function openPlacing() {
    const volume = (id: number, title: string, series: string, number: number) => ({
      ...listed(id, title),
      series,
      volume: number,
      authors: ['Sara Shepard'],
    })
    const books = [
      volume(5, 'Impecáveis', 'Pretty Little Liars', 2),
      volume(6, 'Maldosas', 'Pretty Little Liars', 1),
      listed(7, 'Akira'),
    ]
    const fetchMock = stubBackend((path, method) => {
      if (path.startsWith('/api/copies/selection/ids')) {
        if (path.includes('series=')) return [6, 5]
        return path.includes('author=') ? [6, 5] : [6, 5, 7]
      }
      if (path.startsWith('/api/copies/selection')) {
        return {
          total: 3,
          series: [{ name: 'Pretty Little Liars', count: 2 }],
          authors: [{ name: 'Sara Shepard', count: 2 }],
        }
      }
      if (path.startsWith('/api/copies')) return page(books)
      if (path.startsWith('/api/shelves?')) return shelfPage({ id: 2, name: 'Sala' })
      return method === 'POST' ? LIVING_ROOM : LIVING_ROOM
    })
    const opened = await open('/estantes/colocar?estante=2&prateleira=21')
    const placed = async () => {
      await opened.submit()
      return JSON.parse(String(posts(fetchMock)[0]![1]?.body)) as { copyIds: number[] }
    }
    const asked = () => fetchMock.mock.calls.map(([path]) => String(path))
    return { ...opened, placed, asked }
  }

  it('marks every copy of the search, series by series and in volume order', async () => {
    const { click, placed } = await openPlacing()

    await click('Selecionar todos (3)')

    expect(await placed()).toEqual({ copyIds: [6, 5, 7] })
  })

  it('marks a whole series', async () => {
    const { wrapper, placed, asked } = await openPlacing()

    await wrapper.get('#mark-series').setValue('Pretty Little Liars')
    await flushPromises()

    expect(asked()).toContain(
      '/api/copies/selection/ids?searchAuthors=true&unplaced=true&series=Pretty+Little+Liars',
    )
    expect(wrapper.text()).toContain('2 selecionados')
    expect(await placed()).toEqual({ copyIds: [6, 5] })
  })

  it('marks every book of an author', async () => {
    const { wrapper, placed } = await openPlacing()

    await wrapper.get('#mark-author').setValue('Sara Shepard')
    await flushPromises()

    expect(await placed()).toEqual({ copyIds: [6, 5] })
  })

  it('turns the pages keeping what was marked', async () => {
    const fetchMock = stubBackend((path) => {
      if (path.startsWith('/api/copies/selection/ids')) return []
      if (path.startsWith('/api/copies/selection')) return { total: 0, series: [], authors: [] }
      if (path.startsWith('/api/copies')) {
        const second = path.includes('page=1')
        return {
          ...page([second ? listed(8, 'Berserk') : listed(7, 'Akira')]),
          totalElements: 25,
          totalPages: 2,
        }
      }
      if (path.startsWith('/api/shelves?')) return shelfPage({ id: 2, name: 'Sala' })
      return LIVING_ROOM
    })
    const { wrapper, click, submit } = await open('/estantes/colocar?estante=2&prateleira=21')

    await wrapper.get('input[type="checkbox"]').setValue(true)
    await click('Próxima')

    expect(wrapper.text()).toContain('Berserk')
    expect(wrapper.text()).not.toContain('Akira')
    expect(wrapper.text()).toContain('Mostrando 25–25 de 25 exemplares')
    await wrapper.get('input[type="checkbox"]').setValue(true)
    expect(wrapper.text()).toContain('2 selecionados')
    await submit()
    expect(JSON.parse(String(posts(fetchMock)[0]![1]?.body))).toEqual({ copyIds: [7, 8] })
  })

  it('brings more shelves into the select as they are asked for', async () => {
    const fetchMock = stubBackend((path) => {
      if (path.startsWith('/api/copies/selection')) return { total: 0, series: [], authors: [] }
      if (path.startsWith('/api/copies')) return page([])
      if (path.startsWith('/api/shelves?')) {
        const shelf = path.includes('page=1') ? { id: 3, name: 'Quarto' } : { id: 2, name: 'Sala' }
        return { ...shelfPage(shelf), totalElements: 25, totalPages: 2 }
      }
      return LIVING_ROOM
    })
    const { wrapper } = await open('/estantes/colocar')
    const select = wrapper.get<HTMLSelectElement>('#place-shelf')
    const options = () => select.findAll('option').map((option) => option.text())
    expect(options()).toEqual(['Sala', 'Mais estantes…'])

    await select.setValue('more')
    await flushPromises()

    expect(options()).toEqual(['Sala', 'Quarto'])
    expect(select.element.value).toBe('2')
    expect(fetchMock).toHaveBeenCalledWith('/api/shelves?page=1&size=24', { method: 'GET' })
  })

  it('asks to create a shelf first when there is none', async () => {
    stubBackend((path) => (path.startsWith('/api/copies') ? page([]) : shelfPage()))

    const { wrapper } = await open('/estantes/colocar')

    expect(wrapper.text()).toContain('Crie uma estante antes')
  })
})
