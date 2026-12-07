import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { stubSystemTheme } from '@/testing/systemTheme'

// The theme is a singleton, so every test imports a fresh copy of the module
async function startTheme() {
  const { useTheme } = await import('../useTheme')
  return useTheme()
}

function appliedTheme() {
  return document.documentElement.dataset.theme
}

describe('useTheme', () => {
  beforeEach(() => {
    vi.resetModules()
    localStorage.clear()
  })

  afterEach(() => vi.unstubAllGlobals())

  it('follows the system by default, including later changes', async () => {
    const system = stubSystemTheme('dark')

    const theme = await startTheme()
    expect(theme.preference.value).toBe('system')
    expect(appliedTheme()).toBe('dark')

    system.change('light')
    expect(appliedTheme()).toBe('light')
  })

  it('keeps the choice of the user whatever the system does', async () => {
    const system = stubSystemTheme('light')
    const theme = await startTheme()

    theme.choose('dark')
    system.change('light')

    expect(appliedTheme()).toBe('dark')
  })

  it('remembers the choice on the next opening', async () => {
    stubSystemTheme('light')
    const first = await startTheme()
    first.choose('dark')

    vi.resetModules()
    const second = await startTheme()

    expect(second.preference.value).toBe('dark')
  })

  it('ignores an unknown stored value', async () => {
    stubSystemTheme('light')
    localStorage.setItem('theme', 'neon')

    const theme = await startTheme()

    expect(theme.preference.value).toBe('system')
  })
})
