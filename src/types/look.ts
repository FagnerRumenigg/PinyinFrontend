export const LOOKS = ['lavender', 'wood', 'painted'] as const

/** The palette of the library; each one has a light and a dark scheme. */
export type Look = (typeof LOOKS)[number]
