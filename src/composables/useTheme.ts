import { readonly, ref } from 'vue'

import { THEME_PREFERENCES, type ThemePreference } from '@/types/theme'

const STORAGE_KEY = 'theme'

function storedPreference(): ThemePreference {
  const stored = localStorage.getItem(STORAGE_KEY)
  return THEME_PREFERENCES.find((preference) => preference === stored) ?? 'system'
}

function createTheme() {
  const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)')
  const preference = ref(storedPreference())

  function apply() {
    const isDark =
      preference.value === 'dark' || (preference.value === 'system' && systemPrefersDark.matches)
    document.documentElement.dataset.theme = isDark ? 'dark' : 'light'
  }

  function choose(chosen: ThemePreference) {
    preference.value = chosen
    localStorage.setItem(STORAGE_KEY, chosen)
    apply()
  }

  systemPrefersDark.addEventListener('change', apply)
  apply()

  return { preference: readonly(preference), choose }
}

let theme: ReturnType<typeof createTheme> | undefined

/** The theme is shared by the whole application; the first call applies it. */
export function useTheme() {
  theme ??= createTheme()
  return theme
}
