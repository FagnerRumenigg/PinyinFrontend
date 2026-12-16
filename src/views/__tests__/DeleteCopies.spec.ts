import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'

import App from '@/App.vue'
import { routes } from '@/router'

const COPIES = [1, 2].map((id) => ({
  id,
  title: `Monster ${id}`,
  type: 'MANGA',
  authors: ['Naoki Urasawa'],
  series: 'Monster',
  volume: id,
  isbn: null,
  fallbackCoverColor: '#333333',
  coverId: null,
  lent: false,
  collections: [],
}))

function serve() {
  const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
    const url = String(input)
    if (init?.method === 'POST') {
      return new Response(null, { status: 204 })
    }
    if (url.includes('/copies/selection/ids')) {
      return Response.json([1, 2])
    }
    if (url.includes('/copies/selection')) {
      return Response.json({ total: 2, series: [{ name: 'Monster', count: 2 }], authors: [] })
    }
    return Response.json({ items: COPIES, totalElements: 2, totalPages: 1, page: 0, size: 24 })
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

async function open() {
  const router = createRouter({ history: createMemoryHistory(), routes })
  await router.push('/excluir')
  const wrapper = mount(App, { global: { plugins: [router] }, attachTo: document.body })
  await flushPromises()
  const click = async (text: string) => {
    const button = wrapper.findAll('button').find((found) => found.text() === text)!
    await button.trigger(button.attributes('type') === 'submit' ? 'submit' : 'click')
    await flushPromises()
  }
  return { wrapper, router, click }
}

const deletions = (fetchMock: ReturnType<typeof serve>) =>
  fetchMock.mock.calls.filter(([url]) => String(url).endsWith('/copies/deletion'))

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('DeleteCopiesView', () => {
  it('deletes the marked copies only after the confirmation', async () => {
    const fetchMock = serve()
    const { wrapper, router, click } = await open()

    await click('Selecionar todos (2)')
    await click('Excluir 2 exemplares')

    expect(wrapper.get('dialog').text()).toContain('Excluir 2 exemplares?')
    expect(deletions(fetchMock)).toHaveLength(0)

    await wrapper.get('dialog form').trigger('submit')
    await flushPromises()

    expect(deletions(fetchMock)[0]![1]).toMatchObject({
      method: 'POST',
      body: JSON.stringify({ copyIds: [1, 2] }),
    })
    expect(router.currentRoute.value.path).toBe('/')
    expect(wrapper.text()).toContain('2 exemplares excluídos.')
  })

  it('keeps everything when the confirmation is cancelled', async () => {
    const fetchMock = serve()
    const { click } = await open()

    await click('Selecionar todos (2)')
    await click('Excluir 2 exemplares')
    await click('Cancelar')

    expect(deletions(fetchMock)).toHaveLength(0)
  })
})
