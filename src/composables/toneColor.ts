/** A color as the wheel gives it: the hue in degrees, the rest from 0 to 1. */
export interface WheelColor {
  hue: number
  saturation: number
  brightness: number
}

const CREAM = '#FDF6E3'
const INK = '#1D1D1B'
const WHITE = '#FFFFFF'
const BLACK = '#000000'
/** The least contrast the accessibility guidelines accept for text. */
const READABLE = 4.5

export function toHex({ hue, saturation, brightness }: WheelColor): string {
  const channel = (offset: number) => {
    const sector = (offset + hue / 60) % 6
    const strength = 1 - saturation * Math.max(0, Math.min(sector, 4 - sector, 1))
    return Math.round(brightness * strength * 255)
      .toString(16)
      .padStart(2, '0')
  }
  return `#${channel(5)}${channel(3)}${channel(1)}`.toUpperCase()
}

/**
 * The hue and saturation of a point of the wheel, measured from its center: the hue turns clockwise
 * from the top and the saturation grows towards the edge.
 */
export function wheelPoint(x: number, y: number, radius: number) {
  return {
    hue: ((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360,
    saturation: Math.min(1, Math.hypot(x, y) / radius),
  }
}

/** From 1 (the same color) to 21, as the accessibility guidelines measure it. */
export function contrast(first: string, second: string): number {
  const [darker, lighter] = [luminance(first), luminance(second)].sort((a, b) => a - b)
  return (lighter! + 0.05) / (darker! + 0.05)
}

/** The color of the title written on a cover or spine of this color. */
export function textColorOn(background: string): string {
  const preferred = [CREAM, INK].find((color) => contrast(color, background) >= READABLE)
  if (preferred) {
    return preferred
  }
  return contrast(WHITE, background) >= contrast(BLACK, background) ? WHITE : BLACK
}

function luminance(color: string): number {
  const [red, green, blue] = [1, 3, 5].map((start) => {
    const value = parseInt(color.slice(start, start + 2), 16) / 255
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * red! + 0.7152 * green! + 0.0722 * blue!
}
