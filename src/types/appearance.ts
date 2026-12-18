import type { Animation } from '@/composables/animations'

import type { ButtonStyle } from './buttonStyle'
import type { Look } from './look'
import type { ThemePreference } from './theme'

export const COLOR_SCHEMES = ['light', 'dark'] as const

export type ColorScheme = (typeof COLOR_SCHEMES)[number]

/** The colors the user can change; the page reads each one as --color-{name}. */
export const COLOR_TOKENS = [
  'background',
  'surface',
  'text',
  'text-muted',
  'primary',
  'on-primary',
  'accent',
  'emphasis',
  'choice',
  'choice-text',
  'choice-mark',
  'error',
  'masthead',
  'masthead-text',
  'masthead-current',
  'masthead-current-text',
  'frame',
  'frame-light',
  'frame-dark',
  'frame-text',
  'shelf-back',
  'shelf-side',
  'plank',
  'plank-edge',
] as const

export type ColorToken = (typeof COLOR_TOKENS)[number]

/** Only the colors the user changed, as #rrggbb; the others are the ones of the look. */
export type ColorChanges = Record<ColorScheme, Partial<Record<ColorToken, string>>>

/** How the user wants the application to look; the service keeps it. */
export interface Appearance {
  look: Look
  theme: ThemePreference
  buttonStyle: ButtonStyle
  titleFont: string
  bodyFont: string
  /** The animations the user turned off. */
  stillAnimations: Animation[]
  colors: ColorChanges
}
