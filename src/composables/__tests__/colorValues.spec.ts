import { describe, expect, it } from 'vitest'

import { contrastRatio, toHex } from '../colorValues'

describe('colorValues', () => {
  it('writes the colors of the browser as #rrggbb', () => {
    expect(toHex('#22223B')).toBe('#22223b')
    expect(toHex('rgb(34, 34, 59)')).toBe('#22223b')
    expect(toHex('rgba(34 34 59 / 50%)')).toBe('#22223b')
    expect(toHex('color(srgb 1 0 0)')).toBe('#ff0000')
    expect(toHex('banana')).toBeNull()
  })

  it('measures the contrast, 21 between black and white and 1 between equals', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21)
    expect(contrastRatio('#ffffff', '#000000')).toBeCloseTo(21)
    expect(contrastRatio('#4a4e69', '#4a4e69')).toBeCloseTo(1)
  })

  it('finds the default text on the default background easy to read', () => {
    expect(contrastRatio('#22223b', '#f2e9e4')).toBeGreaterThan(4.5)
  })
})
