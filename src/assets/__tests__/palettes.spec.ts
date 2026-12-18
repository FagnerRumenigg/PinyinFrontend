import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

import { READABLE_CONTRAST, contrastRatio } from '@/composables/colorValues'
import { COLOR_TOKENS } from '@/types/appearance'
import { LOOKS, LOOK_CHOICES, type Look } from '@/types/look'

type Declarations = Record<string, string>

const css = readFileSync('src/assets/theme.css', 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
const blocks = new Map<string, Declarations>(
  [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)].map(([, selector, body]) => [
    selector!.trim(),
    Object.fromEntries(
      [...body!.matchAll(/(--[a-z-]+):\s*([^;]+);/g)].map(([, name, value]) => [
        name,
        value!.trim(),
      ]),
    ),
  ]),
)

const lookSelector = (look: Look) => `:root[data-look='${look}']`

/** What the page ends up with for a look and a scheme, the blocks applied in the order of the cascade. */
function colorsOf(look: Look, scheme: 'light' | 'dark'): Declarations {
  const selectors = [
    ':root',
    ...(scheme === 'dark' ? [":root[data-theme='dark']"] : []),
    ...(look === 'lavender' ? [] : [lookSelector(look)]),
    ...(scheme === 'dark' && look !== 'lavender'
      ? [`${lookSelector(look)}[data-theme='dark']`]
      : []),
  ]
  const merged: Declarations = Object.assign(
    {},
    ...selectors.map((selector) => blocks.get(selector)),
  )
  return Object.fromEntries(
    Object.entries(merged).map(([name, value]) => [
      name,
      value.replace(/var\((--[a-z-]+)\)/g, (_, other: string) => merged[other] ?? value),
    ]),
  )
}

const color = (colors: Declarations, token: string) => colors[`--color-${token}`]!

/** Text and the color it is read over. */
const READABLE = [
  ['text', 'background'],
  ['text', 'surface'],
  ['text-muted', 'background'],
  ['text-muted', 'surface'],
  ['accent', 'background'],
  ['accent', 'surface'],
  ['error', 'background'],
  ['error', 'surface'],
  ['on-primary', 'primary'],
  ['masthead-text', 'masthead'],
  ['masthead-current-text', 'masthead-current'],
  ['choice-text', 'choice'],
  ['frame-text', 'frame'],
] as const

const SCHEMES = ['light', 'dark'] as const

describe('palettes', () => {
  it.each(LOOKS)(
    '%s has a light and a dark scheme, and every color of the standard one',
    (look) => {
      const standard = Object.keys(blocks.get(':root')!).filter((name) =>
        name.startsWith('--color-'),
      )
      if (look !== 'lavender') {
        expect(Object.keys(blocks.get(lookSelector(look))!)).toEqual(
          expect.arrayContaining(standard),
        )
        expect(blocks.has(`${lookSelector(look)}[data-theme='dark']`)).toBe(true)
      }
    },
  )

  it('has every color the user can change', () => {
    const standard = blocks.get(':root')!

    expect(COLOR_TOKENS.filter((token) => !standard[`--color-${token}`])).toEqual([])
  })

  describe.each(LOOKS)('%s', (look) => {
    it.each(SCHEMES)('is readable in the %s scheme', (scheme) => {
      const colors = colorsOf(look, scheme)

      const hard = READABLE.filter(
        ([text, over]) =>
          contrastRatio(color(colors, text), color(colors, over)) < READABLE_CONTRAST,
      )

      expect(hard).toEqual([])
    })

    it.each(SCHEMES)('is drawn in the settings with its colors of the %s scheme', (scheme) => {
      const colors = colorsOf(look, scheme)
      const swatch = LOOK_CHOICES.find((choice) => choice.value === look)![scheme]

      expect(swatch).toEqual({
        masthead: color(colors, 'masthead').toLowerCase(),
        background: color(colors, 'background').toLowerCase(),
        plank: color(colors, 'plank').toLowerCase(),
        frame: color(colors, 'frame').toLowerCase(),
      })
    })
  })
})
