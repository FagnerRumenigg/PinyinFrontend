import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'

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

async function openLibrary() {
  const wrapper = mount(LibraryView, { global: { stubs: { RouterLink: RouterLinkStub } } })
  await flushPromises()
  return wrapper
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
  afterEach(() => vi.unstubAllGlobals())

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
})
