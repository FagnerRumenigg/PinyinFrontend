import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { useNotice } from '@/composables/useNotice'

import AiKeySettings from '../AiKeySettings.vue'

const SECRET = 'chave-usada-so-nos-testes'

/** Plays the service: the key is kept, but only its existence is ever answered. */
function stubService(initiallyConfigured = false) {
  let configured = initiallyConfigured
  const calls: { method: string; body?: string }[] = []
  vi.stubGlobal('fetch', async (_path: string, init?: RequestInit) => {
    const method = init?.method ?? 'GET'
    calls.push({ method, body: init?.body as string | undefined })
    if (method === 'PUT') configured = true
    if (method === 'DELETE') {
      configured = false
      return new Response(null, { status: 204 })
    }
    return new Response(JSON.stringify({ configured }))
  })
  return calls
}

describe('AiKeySettings', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    useNotice().dismiss()
  })

  it('saves the key and never shows it again', async () => {
    const calls = stubService()
    const wrapper = mount(AiKeySettings)
    await flushPromises()
    expect(wrapper.text()).toContain('Nenhuma chave guardada.')

    await wrapper.get('#ai-key').setValue(` ${SECRET} `)
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(calls.find(({ method }) => method === 'PUT')?.body).toBe(
      JSON.stringify({ apiKey: ` ${SECRET} ` }),
    )
    expect(wrapper.text()).toContain('Há uma chave guardada.')
    expect(wrapper.get<HTMLInputElement>('#ai-key').element.value).toBe('')
    expect(wrapper.html()).not.toContain(SECRET)
    expect(wrapper.get<HTMLInputElement>('#ai-key').element.type).toBe('password')
  })

  it('does not send a blank key', async () => {
    const calls = stubService()
    const wrapper = mount(AiKeySettings)
    await flushPromises()

    await wrapper.get('#ai-key').setValue('   ')

    expect(wrapper.get<HTMLButtonElement>('button[type="submit"]').element.disabled).toBe(true)
    expect(calls.filter(({ method }) => method === 'PUT')).toHaveLength(0)
  })

  it('erases the key', async () => {
    const calls = stubService(true)
    const wrapper = mount(AiKeySettings)
    await flushPromises()
    expect(wrapper.text()).toContain('Há uma chave guardada.')

    await wrapper
      .findAll('button')
      .find((found) => found.text() === 'Apagar a chave')!
      .trigger('click')
    await flushPromises()

    expect(calls.some(({ method }) => method === 'DELETE')).toBe(true)
    expect(wrapper.text()).toContain('Nenhuma chave guardada.')
  })
})
