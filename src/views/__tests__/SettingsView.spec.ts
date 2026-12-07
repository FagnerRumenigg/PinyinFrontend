import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { stubSystemTheme } from '@/testing/systemTheme'

import SettingsView from '../SettingsView.vue'

describe('SettingsView', () => {
  beforeEach(() => {
    localStorage.clear()
    stubSystemTheme('light')
  })

  afterEach(() => vi.unstubAllGlobals())

  it('applies and saves the chosen theme', async () => {
    const wrapper = mount(SettingsView)

    await wrapper.get('input[value="dark"]').setValue()

    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(localStorage.getItem('theme')).toBe('dark')
    expect(wrapper.get<HTMLInputElement>('input[value="dark"]').element.checked).toBe(true)
  })
})
