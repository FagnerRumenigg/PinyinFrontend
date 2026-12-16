import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'

import { useWelcome } from '@/composables/useWelcome'
import { routes } from '@/router'

import WelcomeTour from '../WelcomeTour.vue'

function stubLibrary(totalElements: number) {
  vi.stubGlobal(
    'fetch',
    vi.fn<typeof fetch>(async () => new Response(JSON.stringify({ items: [], totalElements }))),
  )
}

async function openTour() {
  const router = createRouter({ history: createMemoryHistory(), routes })
  router.push('/')
  await router.isReady()
  const wrapper = mount(WelcomeTour, { global: { plugins: [router] } })
  await flushPromises()
  return { wrapper, router }
}

describe('WelcomeTour', () => {
  beforeEach(() => localStorage.clear())

  afterEach(() => {
    useWelcome().close()
    vi.unstubAllGlobals()
  })

  it('walks through the steps of an empty library and ends at the registration', async () => {
    stubLibrary(0)
    const { wrapper, router } = await openTour()
    expect(wrapper.get('h2').text()).toBe('Boas-vindas à sua Biblioteca')
    expect(wrapper.find('button.previous').exists()).toBe(false)

    for (let step = 1; step < 4; step++) {
      await wrapper.get('button.next').trigger('click')
    }
    expect(wrapper.get('button.next').text()).toBe('Cadastrar meu primeiro livro')
    await wrapper.get('button.next').trigger('click')
    await flushPromises()

    expect(wrapper.find('dialog').exists()).toBe(false)
    expect(router.currentRoute.value.name).toBe('add-copy')
  })

  it('does not come back once skipped', async () => {
    stubLibrary(0)
    const first = await openTour()
    await first.wrapper.get('button.skip').trigger('click')
    first.wrapper.unmount()

    const second = await openTour()

    expect(second.wrapper.find('dialog').exists()).toBe(false)
  })

  it('stays away from who already has books', async () => {
    stubLibrary(3)
    const { wrapper } = await openTour()

    expect(wrapper.find('dialog').exists()).toBe(false)
  })

  it('can be seen again when asked', async () => {
    stubLibrary(3)
    const { wrapper } = await openTour()

    useWelcome().open()
    await flushPromises()

    expect(wrapper.find('dialog').exists()).toBe(true)
    await wrapper.get('button[aria-label^="Passo 4"]').trigger('click')
    expect(wrapper.get('button.next').text()).toBe('Cadastrar um livro')
  })
})
