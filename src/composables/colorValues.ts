import type { ColorToken } from '@/types/appearance'

const FALLBACK = '#000000'

function hex(channel: number): string {
  return Math.round(Math.min(255, Math.max(0, channel)))
    .toString(16)
    .padStart(2, '0')
}

/** #rrggbb of what the browser calls a color, as rgb(...) or color(srgb ...); null when it is none. */
export function toHex(css: string): string | null {
  const value = css.trim().toLowerCase()
  if (/^#[0-9a-f]{6}$/.test(value)) return value
  const numbers = value.match(/-?\d*\.?\d+/g)?.map(Number)
  if (!numbers || numbers.length < 3) return null
  if (value.startsWith('rgb')) {
    return `#${hex(numbers[0]!)}${hex(numbers[1]!)}${hex(numbers[2]!)}`
  }
  if (value.startsWith('color(srgb')) {
    return `#${hex(numbers[0]! * 255)}${hex(numbers[1]! * 255)}${hex(numbers[2]! * 255)}`
  }
  return null
}

/** The color in use for the token, whether it comes from the look or from the user. */
export function currentColor(token: ColorToken): string {
  const probe = document.createElement('span')
  probe.style.color = `var(--color-${token})`
  document.body.append(probe)
  const resolved = getComputedStyle(probe).color
  probe.remove()
  return toHex(resolved) ?? FALLBACK
}

function luminance(color: string): number {
  const [red, green, blue] = [1, 3, 5].map((start) => {
    const channel = parseInt(color.slice(start, start + 2), 16) / 255
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * red! + 0.7152 * green! + 0.0722 * blue!
}

/** How well one color can be read over the other, from 1 to 21 (WCAG). */
export function contrastRatio(first: string, second: string): number {
  const [light, dark] = [luminance(first), luminance(second)].sort((a, b) => b - a)
  return (light! + 0.05) / (dark! + 0.05)
}

/** The least contrast for text to be comfortable to read. */
export const READABLE_CONTRAST = 4.5
