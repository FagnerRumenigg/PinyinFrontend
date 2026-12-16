export const LOOKS = ['wood', 'painted'] as const

/** The style of the library: its colors and the furniture of the shelves. */
export type Look = (typeof LOOKS)[number]
