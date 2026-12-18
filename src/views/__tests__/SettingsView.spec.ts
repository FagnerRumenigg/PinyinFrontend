import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { stubSystemTheme } from '@/testing/systemTheme'

import SettingsView from '../SettingsView.vue'

const PALETTE = ['#1F4260', '#214E32', '#1C1C1C']

const STANDARD_LOOK = {
  look: 'lavender',
  theme: 'system',
  buttonStyle: 'text',
  titleFont: 'arial',
  bodyFont: 'arial',
  stillAnimations: [],
  colors: { light: {}, dark: {} },
}

/** Answers with the tones in use: the ones of the last choice. */
function stubTones() {
  let selected = ['#1F4260']
  const fetchMock = vi.fn<typeof fetch>(async (path, init) => {
    if (String(path) === '/api/appearance') {
      return init?.method === 'DELETE'
        ? new Response(null, { status: 204 })
        : new Response(JSON.stringify(STANDARD_LOOK))
    }
    if (String(path).startsWith('/api/cover-tones/saved')) {
      return new Response(JSON.stringify({ items: [], totalElements: 0, totalPages: 0 }))
    }
    if (init?.method === 'POST') return new Response(null, { status: 204 })
    if (init?.method === 'PUT') selected = JSON.parse(String(init.body)).selected
    return new Response(JSON.stringify({ available: PALETTE, selected }))
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

describe('SettingsView', () => {
  beforeEach(() => {
    localStorage.clear()
    stubSystemTheme('light')
    stubTones()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('applies and saves the chosen theme', async () => {
    const wrapper = mount(SettingsView)

    await wrapper.get('input[value="dark"]').setValue()

    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem('theme')).toBe('dark')
    expect(wrapper.get<HTMLInputElement>('input[value="dark"]').element.checked).toBe(true)
  })

  it('uses lavender until another palette is chosen', async () => {
    const wrapper = mount(SettingsView)
    expect(wrapper.get<HTMLInputElement>('input[value="lavender"]').element.checked).toBe(true)

    await wrapper.get('input[value="painted"]').setValue()

    expect(document.documentElement.dataset.look).toBe('painted')
    expect(localStorage.getItem('look')).toBe('painted')
  })

  it('shows the buttons by their names until the drawings are chosen', async () => {
    const wrapper = mount(SettingsView)
    expect(wrapper.get<HTMLInputElement>('input[value="text"]').element.checked).toBe(true)

    await wrapper.get('input[value="icons"]').setValue()

    expect(document.documentElement.dataset.buttons).toBe('icons')
    expect(localStorage.getItem('buttonStyle')).toBe('icons')
  })

  it('turns one animation off and remembers it', async () => {
    const wrapper = mount(SettingsView)
    const arrival = wrapper.get<HTMLInputElement>('input[value="arrival"]')

    await arrival.setValue(false)

    expect(localStorage.getItem('stillAnimations')).toBe('arrival')
    expect(
      mount(SettingsView).get<HTMLInputElement>('input[value="arrival"]').element.checked,
    ).toBe(false)
  })

  it('changes the fonts of the titles and of the text', async () => {
    const wrapper = mount(SettingsView)
    const [titles, texts] = wrapper.findAll('select')

    await titles!.setValue('georgia')
    await texts!.setValue('source-serif-4')

    const style = document.documentElement.style
    expect(style.getPropertyValue('--font-title')).toContain('Georgia')
    expect(style.getPropertyValue('--font-body')).toContain('Source Serif 4')
    expect(localStorage.getItem('titleFont')).toBe('georgia')
  })

  it('changes one color over the look and takes it back', async () => {
    const wrapper = mount(SettingsView)

    await wrapper.get('input[name="color-primary"]').setValue('#123456')

    const changed = document.getElementById('appearance-colors')!.textContent!
    expect(changed).toContain('--color-primary: #123456;')

    await wrapper
      .get('button[aria-label^="Voltar a cor original: Botão principal"]')
      .trigger('click')

    expect(document.getElementById('appearance-colors')!.textContent).not.toContain(
      '--color-primary',
    )
  })

  it('saves the look on the service a moment after the last change', async () => {
    vi.useFakeTimers()
    const fetchMock = stubTones()
    const wrapper = mount(SettingsView)

    await wrapper.get('input[name="color-text"]').setValue('#010203')
    await wrapper.get('input[name="color-text"]').setValue('#010204')
    await vi.advanceTimersByTimeAsync(500)

    const saves = fetchMock.mock.calls.filter(
      ([path, init]) => path === '/api/appearance' && init?.method === 'PUT',
    )
    expect(saves).toHaveLength(1)
    // The look is shared by the tests, so the scheme in use depends on the ones before
    const { light, dark } = JSON.parse(String(saves[0]![1]?.body)).colors
    expect([light.text, dark.text]).toContain('#010204')
  })

  it('restores the standard look on the service', async () => {
    const fetchMock = stubTones()
    const wrapper = mount(SettingsView)
    await wrapper.get('input[value="painted"]').setValue()

    await wrapper.get('button.restore').trigger('click')
    await flushPromises()

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/appearance',
      expect.objectContaining({ method: 'DELETE' }),
    )
    expect(document.documentElement.dataset.look).toBe('lavender')
  })

  it('marks another tone for the covers, keeping at least one', async () => {
    const fetchMock = stubTones()
    const wrapper = mount(SettingsView)
    await flushPromises()
    const tone = (color: string) => wrapper.get<HTMLInputElement>(`input[value="${color}"]`)
    expect(tone('#1F4260').element.disabled).toBe(true)

    await tone('#1C1C1C').setValue(true)
    await flushPromises()

    const [path, init] = fetchMock.mock.lastCall!
    expect(path).toBe('/api/cover-tones')
    expect(JSON.parse(String(init?.body))).toEqual({ selected: ['#1F4260', '#1C1C1C'] })
    expect(tone('#1F4260').element.disabled).toBe(false)
  })

  it('changes the colors of the registered books only after the confirmation', async () => {
    const fetchMock = stubTones()
    const wrapper = mount(SettingsView)
    await flushPromises()
    const posts = () => fetchMock.mock.calls.filter(([, init]) => init?.method === 'POST')

    await wrapper.get('button.apply').trigger('click')
    expect(posts()).toHaveLength(0)
    await wrapper.get('dialog form').trigger('submit')
    await flushPromises()

    expect(posts()[0]![0]).toBe('/api/cover-tones/application')
  })
})
