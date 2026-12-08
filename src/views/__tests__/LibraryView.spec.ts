import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'

import LibraryView from '../LibraryView.vue'

function respondWith(body: string, status = 200) {
  const fetchMock = vi.fn<typeof fetch>(async () => new Response(body, { status }))
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function page(titles: string[]) {
  return JSON.stringify({ items: titles.map((title, id) => ({ id, title })) })
}

async function openLibrary() {
  const wrapper = mount(LibraryView)
  await flushPromises()
  return wrapper
}

describe('LibraryView', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('lists the titles returned by the back-end', async () => {
    const fetchMock = respondWith(page(['Duna', 'Uzumaki']))

    const wrapper = await openLibrary()

    expect(fetchMock).toHaveBeenCalledWith('/api/copies', { method: 'GET' })
    expect(wrapper.findAll('li').map((item) => item.text())).toEqual(['Duna', 'Uzumaki'])
  })

  it('tells when the collection is empty', async () => {
    respondWith(page([]))

    const wrapper = await openLibrary()

    expect(wrapper.text()).toContain('Seu acervo está vazio.')
  })

  it('shows the message sent by the back-end on errors', async () => {
    respondWith(JSON.stringify({ message: 'Token ausente ou inválido.', fields: [] }), 401)

    const wrapper = await openLibrary()

    expect(wrapper.get('[role="alert"]').text()).toContain('Token ausente ou inválido.')
  })

  it('lets the user try again when the service is down', async () => {
    respondWith('Bad Gateway', 502)
    const wrapper = await openLibrary()
    expect(wrapper.text()).toContain('Não foi possível falar com o serviço local.')

    respondWith(page(['Duna']))
    await wrapper.get('button').trigger('click')
    await flushPromises()

    expect(wrapper.text()).toContain('Duna')
  })
})
