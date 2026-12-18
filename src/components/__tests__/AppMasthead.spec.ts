import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'

import { routes } from '@/router'
import { stubSystemTheme } from '@/testing/systemTheme'

import AppMasthead from '../AppMasthead.vue'

/** The service answers the two totals shown in the menu; a failure is the empty menu. */
function serve(counts: { copies: number; loans: number } | 'down') {
  vi.stubGlobal(
    'fetch',
    vi.fn<typeof fetch>(async (input) => {
      if (counts === 'down') {
        return new Response(null, { status: 500 })
      }
      const total = String(input).includes('/loans') ? counts.loans : counts.copies
      return Response.json({ items: [], totalElements: total, totalPages: 1 })
    }),
  )
}

async function openApp(path = '/configuracoes') {
  stubSystemTheme('light')
  const router = createRouter({ history: createMemoryHistory(), routes })
  router.push(path)
  await router.isReady()
  const wrapper = mount(
    { render: () => [h(AppMasthead), h(RouterView)] },
    { global: { plugins: [router] } },
  )
  await flushPromises()
  return wrapper
}

afterEach(() => vi.unstubAllGlobals())

describe('AppMasthead', () => {
  it('shows the places of the library, then the help and the settings apart', async () => {
    serve({ copies: 14, loans: 2 })
    const wrapper = await openApp()

    const places = wrapper.findAll('nav[aria-label="Menu principal"] a').map((link) => link.text())
    expect(places).toEqual([
      'Minha biblioteca 14',
      'Quero comprar',
      'Emprestados 2',
      'Cadastros',
      // Collections are hidden for now
      // 'Coleções',
      'Histórico',
    ])
    const tools = wrapper.findAll('nav.tools a').map((link) => link.text())
    expect(tools).toEqual(['Ajuda', 'Configurações'])
  })

  it('marks the current place', async () => {
    serve({ copies: 0, loans: 0 })
    const wrapper = await openApp()

    expect(wrapper.get('a.current').text()).toBe('Configurações')
  })

  it('leaves the numbers out when there is nothing to count or the service does not answer', async () => {
    serve('down')
    const wrapper = await openApp()

    expect(wrapper.find('.count').exists()).toBe(false)
  })

  it('opens the screen of the chosen item', async () => {
    serve({ copies: 1, loans: 0 })
    const wrapper = await openApp()

    await wrapper.get('a[href="/quero-comprar"]').trigger('click')
    await flushPromises()

    expect(wrapper.get('h1').text()).toBe('Quero comprar')
  })
})
