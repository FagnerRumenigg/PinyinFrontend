import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'

import { routes } from '@/router'

import App from '../App.vue'

function respondWith(body: string, status = 200) {
  const fetchMock = vi.fn<typeof fetch>(async () => new Response(body, { status }))
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

async function openApp() {
  const router = createRouter({ history: createMemoryHistory(), routes })
  router.push('/configuracoes')
  await router.isReady()
  const wrapper = mount(App, {
    global: { plugins: [router], stubs: { RouterLink: RouterLinkStub, RouterView: true } },
  })
  await flushPromises()
  return wrapper
}

describe('App', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('opens when the local service answers, giving up after a while', async () => {
    const fetchMock = respondWith('{"items":[]}')

    const wrapper = await openApp()

    expect(wrapper.find('.app').exists()).toBe(true)
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/copies?page=0&size=1')
    expect(fetchMock.mock.calls[0]?.[1]?.signal).toBeInstanceOf(AbortSignal)
  })

  it('takes the whole window when the service is down, and tries again', async () => {
    respondWith('Bad Gateway', 502)
    const wrapper = await openApp()
    expect(wrapper.text()).toContain('Não foi possível abrir sua biblioteca')
    expect(wrapper.find('.app').exists()).toBe(false)

    respondWith('{"items":[]}')
    await wrapper.get('button').trigger('click')
    await flushPromises()

    expect(wrapper.find('.app').exists()).toBe(true)
  })

  it('opens when the service is up but refuses the request', async () => {
    respondWith('{"message":"Token ausente ou inválido.","fields":[]}', 401)

    const wrapper = await openApp()

    expect(wrapper.find('.app').exists()).toBe(true)
  })
})
