import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h } from 'vue'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'

import { stubSystemTheme } from '@/testing/systemTheme'
import { routes } from '@/router'

import AppSidebar from '../AppSidebar.vue'

async function openApp() {
  stubSystemTheme('light')
  const router = createRouter({ history: createMemoryHistory(), routes })
  router.push('/configuracoes')
  await router.isReady()
  return mount({ render: () => [h(AppSidebar), h(RouterView)] }, { global: { plugins: [router] } })
}

describe('AppSidebar', () => {
  it('shows the menu of the approved screens and marks the current one', async () => {
    const wrapper = await openApp()

    expect(wrapper.findAll('nav a').map((link) => link.text())).toEqual([
      'Minha biblioteca',
      'Cadastros',
      // Collections are hidden for now
      // 'Coleções',
      'Quero comprar',
      'Emprestados',
      'Histórico do acervo',
      'Como fazer',
      'Configurações',
    ])
    expect(wrapper.get('[aria-current="page"]').text()).toBe('Configurações')
  })

  it('opens the screen of the chosen item', async () => {
    const wrapper = await openApp()

    await wrapper.get('a[href="/quero-comprar"]').trigger('click')
    await flushPromises()

    expect(wrapper.get('h1').text()).toBe('Quero comprar')
  })
})
