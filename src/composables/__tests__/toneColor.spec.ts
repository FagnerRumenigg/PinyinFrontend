import { describe, expect, it } from 'vitest'

import { contrast, textColorOn, toHex, wheelPoint } from '../toneColor'

describe('toneColor', () => {
  it('writes the color of the wheel in hexadecimal', () => {
    expect(toHex({ hue: 0, saturation: 1, brightness: 1 })).toBe('#FF0000')
    expect(toHex({ hue: 120, saturation: 1, brightness: 0.5 })).toBe('#008000')
    expect(toHex({ hue: 200, saturation: 0, brightness: 1 })).toBe('#FFFFFF')
  })

  it('reads the hue clockwise from the top and the saturation from the center', () => {
    expect(wheelPoint(0, -10, 20)).toEqual({ hue: 0, saturation: 0.5 })
    expect(wheelPoint(30, 0, 20)).toEqual({ hue: 90, saturation: 1 })
    expect(wheelPoint(-20, 0, 20)).toEqual({ hue: 270, saturation: 1 })
  })

  it('writes in cream on dark covers and in dark ink on light ones', () => {
    expect(textColorOn('#1F4260')).toBe('#FDF6E3')
    expect(textColorOn('#FFEEDD')).toBe('#1D1D1B')
  })

  it('keeps the title readable on any tone', () => {
    const levels = ['00', '33', '66', '77', '80', '99', 'CC', 'FF']
    for (const red of levels) {
      for (const green of levels) {
        for (const blue of levels) {
          const background = `#${red}${green}${blue}`
          expect(contrast(textColorOn(background), background)).toBeGreaterThanOrEqual(4.5)
        }
      }
    }
  })
})
