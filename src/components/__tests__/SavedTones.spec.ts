import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'

import SavedTones from '../SavedTones.vue'

/** Keeps the saved tones like the back-end does, without pages. */
function stubSavedTones(...colors: string[]) {
  let tones = colors.map((color, index) => ({ id: index + 1, color }))
  const fetchMock = vi.fn<typeof fetch>(async (path, init) => {
    if (init?.method === 'DELETE') {
      tones = tones.filter((tone) => !String(path).endsWith(`/${tone.id}`))
      return new Response(null, { status: 204 })
    }
    if (init?.method === 'POST') {
      const saved = { id: tones.length + 1, color: JSON.parse(String(init.body)).color }
      tones = [...tones, saved]
      return new Response(JSON.stringify(saved))
    }
    return new Response(
      JSON.stringify({ items: tones, totalElements: tones.length, totalPages: 1 }),
    )
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

async function mountTones() {
  const wrapper = mount(SavedTones, { props: { selected: ['#1F4260'], busy: false } })
  await flushPromises()
  return wrapper
}

describe('SavedTones', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('saves the tone made on the wheel and lists it', async () => {
    stubSavedTones()
    const wrapper = await mountTones()
    expect(wrapper.text()).toContain('Nenhum tom salvo')

    await wrapper.get('[role="slider"]').trigger('keydown.right')
    await wrapper.get('input[type="range"]').setValue('100')
    await wrapper.get('.maker button').trigger('click')
    await flushPromises()

    expect(wrapper.find('input[value="#FFCC99"]').exists()).toBe(true)
  })

  it('asks to mark a saved tone', async () => {
    stubSavedTones('#FFEEDD')
    const wrapper = await mountTones()

    await wrapper.get('input[value="#FFEEDD"]').setValue(true)

    expect(wrapper.emitted('toggle')).toEqual([['#FFEEDD']])
  })

  it('deletes a saved tone', async () => {
    const fetchMock = stubSavedTones('#FFEEDD')
    const wrapper = await mountTones()

    await wrapper.get('button.remove').trigger('click')
    await flushPromises()

    expect(fetchMock.mock.calls.some(([path]) => path === '/api/cover-tones/saved/1')).toBe(true)
    expect(wrapper.find('input[value="#FFEEDD"]').exists()).toBe(false)
    expect(wrapper.emitted('removed')).toHaveLength(1)
  })
})
