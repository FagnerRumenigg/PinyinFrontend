import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { Appearance } from '@/types/appearance'
import { stubSystemTheme } from '@/testing/systemTheme'

const api = vi.hoisted(() => ({
  getAppearance: vi.fn(),
  saveAppearance: vi.fn(),
  restoreAppearance: vi.fn(),
}))

vi.mock('@/api/appearanceApi', () => api)

const STANDARD: Appearance = {
  look: 'lavender',
  theme: 'system',
  buttonStyle: 'text',
  titleFont: 'arial',
  bodyFont: 'arial',
  stillAnimations: [],
  colors: { light: {}, dark: {} },
}

// The look is shared by the whole application, so every test imports a fresh copy of the module
async function startAppearance() {
  const { useAppearance } = await import('../useAppearance')
  return useAppearance()
}

const root = document.documentElement
const changedColors = () => document.getElementById('appearance-colors')?.textContent ?? ''

describe('useAppearance', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.useFakeTimers()
    localStorage.clear()
    root.removeAttribute('style')
    document.getElementById('appearance-colors')?.remove()
    api.getAppearance.mockReset().mockResolvedValue(STANDARD)
    api.saveAppearance.mockReset().mockResolvedValue(STANDARD)
    api.restoreAppearance.mockReset().mockResolvedValue(STANDARD)
    stubSystemTheme('light')
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('opens already dressed with the copy of the last look, before the service answers', async () => {
    localStorage.setItem('look', 'walnut')
    localStorage.setItem('theme', 'dark')
    localStorage.setItem('buttonStyle', 'icons')
    localStorage.setItem('titleFont', 'georgia')

    await startAppearance()

    expect(root.dataset.look).toBe('walnut')
    expect(root.dataset.theme).toBe('dark')
    expect(root.dataset.buttons).toBe('icons')
    expect(root.style.getPropertyValue('--font-title')).toContain('Georgia')
    expect(api.getAppearance).not.toHaveBeenCalled()
  })

  it('uses the standard look when nothing valid was kept', async () => {
    localStorage.setItem('look', 'neon')
    localStorage.setItem('theme', 'neon')
    localStorage.setItem('colors', '{not json')

    const { appearance } = await startAppearance()

    expect(appearance.value).toEqual(STANDARD)
  })

  it('follows the system theme, including later changes, until the user chooses one', async () => {
    const system = stubSystemTheme('dark')
    const { update } = await startAppearance()
    expect(root.dataset.theme).toBe('dark')

    system.change('light')
    expect(root.dataset.theme).toBe('light')

    update({ theme: 'dark' })
    system.change('light')
    expect(root.dataset.theme).toBe('dark')
  })

  it('takes what the service kept and keeps a copy for the next opening', async () => {
    api.getAppearance.mockResolvedValue({
      ...STANDARD,
      look: 'painted',
      bodyFont: 'source-serif-4',
      stillAnimations: ['arrival'],
      colors: { light: { primary: '#A84C24' }, dark: {} },
    })
    const { appearance, load } = await startAppearance()

    expect(await load()).toBe(true)

    expect(appearance.value.look).toBe('painted')
    expect(root.dataset.look).toBe('painted')
    expect(root.style.getPropertyValue('--font-body')).toContain('Source Serif 4')
    expect(localStorage.getItem('stillAnimations')).toBe('arrival')
    expect(changedColors()).toContain(
      ":root:root:root[data-theme='light'] { --color-primary: #a84c24; }",
    )
    expect(changedColors()).not.toContain('dark')
  })

  it('ignores what the page does not know how to show', async () => {
    api.getAppearance.mockResolvedValue({
      ...STANDARD,
      look: 'neon',
      colors: { light: { primary: 'azul', 'no-such-color': '#111111' }, dark: { text: '#FFF' } },
    })
    const { appearance, load } = await startAppearance()

    await load()

    expect(appearance.value.look).toBe('lavender')
    expect(appearance.value.colors).toEqual({ light: {}, dark: {} })
  })

  it('stays with the copy when the service does not answer', async () => {
    localStorage.setItem('look', 'walnut')
    api.getAppearance.mockRejectedValue(new Error('offline'))
    const { appearance, load } = await startAppearance()

    expect(await load()).toBe(false)

    expect(appearance.value.look).toBe('walnut')
  })

  it('does not undo a choice made while the service was answering', async () => {
    const { appearance, update, load } = await startAppearance()

    update({ look: 'walnut' })
    await load()

    expect(appearance.value.look).toBe('walnut')
  })

  it('applies a choice at once and saves it once, with the whole look, after a short wait', async () => {
    const { update, setColor } = await startAppearance()

    update({ buttonStyle: 'icons' })
    setColor('light', 'primary', '#112233')
    setColor('light', 'text', '#445566')

    expect(root.dataset.buttons).toBe('icons')
    expect(api.saveAppearance).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(500)

    expect(api.saveAppearance).toHaveBeenCalledTimes(1)
    expect(api.saveAppearance).toHaveBeenCalledWith({
      ...STANDARD,
      buttonStyle: 'icons',
      colors: { light: { primary: '#112233', text: '#445566' }, dark: {} },
    })
  })

  it('writes the colors of each scheme apart, over the ones of the look', async () => {
    const { setColor } = await startAppearance()

    setColor('dark', 'masthead', '#000001')

    expect(changedColors()).toBe(
      ":root:root:root[data-theme='dark'] { --color-masthead: #000001; }",
    )
  })

  it('takes one color, or all of them, back to the look', async () => {
    const { appearance, setColor, resetColor, clearColors } = await startAppearance()
    setColor('light', 'primary', '#112233')
    setColor('light', 'text', '#445566')

    resetColor('light', 'primary')
    expect(appearance.value.colors.light).toEqual({ text: '#445566' })

    clearColors()
    expect(appearance.value.colors).toEqual({ light: {}, dark: {} })
    expect(changedColors()).toBe('')
  })

  it('starts the colors over when another look is chosen', async () => {
    const { appearance, setColor, chooseLook } = await startAppearance()
    setColor('light', 'primary', '#112233')

    chooseLook('walnut')

    expect(appearance.value.look).toBe('walnut')
    expect(appearance.value.colors).toEqual({ light: {}, dark: {} })
  })

  it('turns an animation off and on again', async () => {
    const { appearance, setAnimation } = await startAppearance()

    setAnimation('arrival', false)
    setAnimation('removal', false)
    expect(localStorage.getItem('stillAnimations')).toBe('arrival removal')

    setAnimation('arrival', true)
    expect(appearance.value.stillAnimations).toEqual(['removal'])
  })

  it('says so when the service could not keep the choice, and stops saying it once it can', async () => {
    api.saveAppearance.mockRejectedValueOnce(new Error('offline'))
    const { saveFailed, update } = await startAppearance()

    update({ buttonStyle: 'icons' })
    await vi.advanceTimersByTimeAsync(500)
    expect(saveFailed.value).toBe(true)

    update({ buttonStyle: 'text' })
    await vi.advanceTimersByTimeAsync(500)
    expect(saveFailed.value).toBe(false)
  })

  it('goes back to the standard look', async () => {
    localStorage.setItem('look', 'walnut')
    const { appearance, restore } = await startAppearance()

    await restore()

    expect(api.restoreAppearance).toHaveBeenCalled()
    expect(appearance.value).toEqual(STANDARD)
    expect(root.dataset.look).toBe('lavender')
    expect(localStorage.getItem('look')).toBe('lavender')
  })
})
