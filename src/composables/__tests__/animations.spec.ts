import { afterEach, describe, expect, it, vi } from 'vitest'

import { isAnimated, isTurnedOn, turnAnimation } from '../animations'

describe('animations', () => {
  afterEach(() => {
    localStorage.clear()
    vi.unstubAllGlobals()
  })

  it('keeps every animation on until one is turned off', () => {
    turnAnimation('arrival', false)

    expect(isAnimated('arrival')).toBe(false)
    expect(isAnimated('opening')).toBe(true)

    turnAnimation('arrival', true)
    expect(isAnimated('arrival')).toBe(true)
  })

  it('shows none while Windows has animations turned off, without losing the choices', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))

    expect(isAnimated('opening')).toBe(false)
    expect(isTurnedOn('opening')).toBe(true)
  })
})
