export const THEME_PREFERENCES = ['system', 'light', 'dark'] as const

/** What the user chose; "system" follows the Windows theme. */
export type ThemePreference = (typeof THEME_PREFERENCES)[number]
