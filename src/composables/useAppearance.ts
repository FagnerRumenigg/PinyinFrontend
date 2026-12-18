import { readonly, ref } from 'vue'

import { getAppearance, restoreAppearance, saveAppearance } from '@/api/appearanceApi'
import {
  COLOR_SCHEMES,
  COLOR_TOKENS,
  type Appearance,
  type ColorChanges,
  type ColorScheme,
  type ColorToken,
} from '@/types/appearance'
import { BUTTON_STYLES } from '@/types/buttonStyle'
import { STANDARD_FONT, fontStack } from '@/types/fonts'
import { LOOKS, type Look } from '@/types/look'
import { THEME_PREFERENCES } from '@/types/theme'

import type { Animation } from './animations'

/**
 * The service keeps the look; the copy kept here is only what lets the window open already dressed,
 * with no flash of the wrong colors while the service answers. The keys are the ones the screens
 * read for the animations.
 */
const KEYS = {
  look: 'look',
  theme: 'theme',
  buttonStyle: 'buttonStyle',
  titleFont: 'titleFont',
  bodyFont: 'bodyFont',
  stillAnimations: 'stillAnimations',
  colors: 'colors',
} as const

const COLORS_STYLE_ID = 'appearance-colors'

/** A color can come in a burst while the user drags over the picker; one save is enough. */
const SAVE_DELAY_MS = 400

const HEX_COLOR = /^#[0-9a-f]{6}$/i

function noColors(): ColorChanges {
  return { light: {}, dark: {} }
}

function standard(): Appearance {
  return {
    look: 'lavender',
    theme: 'system',
    buttonStyle: 'text',
    titleFont: STANDARD_FONT,
    bodyFont: STANDARD_FONT,
    stillAnimations: [],
    colors: noColors(),
  }
}

/** Keeps only what the page knows how to show, whatever came from the service or the copy. */
function sanitized(raw: Partial<Appearance> | null | undefined): Appearance {
  const base = standard()
  if (!raw) return base
  const colors = noColors()
  for (const scheme of COLOR_SCHEMES) {
    for (const token of COLOR_TOKENS) {
      const color = raw.colors?.[scheme]?.[token]
      if (color && HEX_COLOR.test(color)) colors[scheme][token] = color.toLowerCase()
    }
  }
  return {
    look: LOOKS.find((look) => look === raw.look) ?? base.look,
    theme: THEME_PREFERENCES.find((theme) => theme === raw.theme) ?? base.theme,
    buttonStyle: BUTTON_STYLES.find((style) => style === raw.buttonStyle) ?? base.buttonStyle,
    titleFont: raw.titleFont || base.titleFont,
    bodyFont: raw.bodyFont || base.bodyFont,
    stillAnimations: raw.stillAnimations ?? [],
    colors,
  }
}

function copy(): Appearance {
  let colors: ColorChanges | undefined
  try {
    colors = JSON.parse(localStorage.getItem(KEYS.colors) ?? 'null') ?? undefined
  } catch {
    colors = undefined
  }
  return sanitized({
    look: localStorage.getItem(KEYS.look) as Look,
    theme: localStorage.getItem(KEYS.theme) as Appearance['theme'],
    buttonStyle: localStorage.getItem(KEYS.buttonStyle) as Appearance['buttonStyle'],
    titleFont: localStorage.getItem(KEYS.titleFont) ?? undefined,
    bodyFont: localStorage.getItem(KEYS.bodyFont) ?? undefined,
    stillAnimations: (localStorage.getItem(KEYS.stillAnimations) ?? '')
      .split(' ')
      .filter(Boolean) as Animation[],
    colors,
  })
}

function keep(appearance: Appearance) {
  localStorage.setItem(KEYS.look, appearance.look)
  localStorage.setItem(KEYS.theme, appearance.theme)
  localStorage.setItem(KEYS.buttonStyle, appearance.buttonStyle)
  localStorage.setItem(KEYS.titleFont, appearance.titleFont)
  localStorage.setItem(KEYS.bodyFont, appearance.bodyFont)
  localStorage.setItem(KEYS.stillAnimations, appearance.stillAnimations.join(' '))
  localStorage.setItem(KEYS.colors, JSON.stringify(appearance.colors))
}

/** The colors changed by the user win over every look, whatever its selector. */
function changedColorsCss(colors: ColorChanges): string {
  return COLOR_SCHEMES.map((scheme) => {
    const declarations = Object.entries(colors[scheme])
      .map(([token, color]) => `--color-${token}: ${color};`)
      .join(' ')
    return declarations ? `:root:root:root[data-theme='${scheme}'] { ${declarations} }` : ''
  })
    .filter(Boolean)
    .join('\n')
}

function showChangedColors(colors: ColorChanges) {
  let style = document.getElementById(COLORS_STYLE_ID)
  if (!style) {
    style = document.createElement('style')
    style.id = COLORS_STYLE_ID
    document.head.append(style)
  }
  style.textContent = changedColorsCss(colors)
}

function createAppearance() {
  const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)')
  const state = ref<Appearance>(copy())
  const scheme = ref<ColorScheme>('light')
  const saveFailed = ref(false)
  let saveTimer: ReturnType<typeof setTimeout> | undefined
  let saving: Promise<void> = Promise.resolve()

  // The styles of the page read these from the root, so no component has to watch the choices
  function apply() {
    const { look, theme, buttonStyle, titleFont, bodyFont, colors } = state.value
    const root = document.documentElement
    scheme.value =
      theme === 'dark' || (theme === 'system' && systemPrefersDark.matches) ? 'dark' : 'light'
    root.dataset.theme = scheme.value
    root.dataset.look = look
    root.dataset.buttons = buttonStyle
    root.style.setProperty('--font-title', fontStack(titleFont))
    root.style.setProperty('--font-body', fontStack(bodyFont))
    showChangedColors(colors)
  }

  function replaceWith(appearance: Appearance) {
    state.value = appearance
    keep(appearance)
    apply()
  }

  function flush() {
    saveTimer = undefined
    saving = saving
      .then(() => saveAppearance(state.value))
      .then(
        () => {
          saveFailed.value = false
        },
        () => {
          saveFailed.value = true
        },
      )
  }

  function update(change: Partial<Appearance>) {
    replaceWith({ ...state.value, ...change })
    clearTimeout(saveTimer)
    saveTimer = setTimeout(flush, SAVE_DELAY_MS)
  }

  function setColor(colorScheme: ColorScheme, token: ColorToken, color: string) {
    const { colors } = state.value
    update({ colors: { ...colors, [colorScheme]: { ...colors[colorScheme], [token]: color } } })
  }

  function setAnimation(animation: Animation, on: boolean) {
    const others = state.value.stillAnimations.filter((other) => other !== animation)
    update({ stillAnimations: on ? others : [...others, animation] })
  }

  /** The color goes back to the one of the look. */
  function resetColor(colorScheme: ColorScheme, token: ColorToken) {
    const { colors } = state.value
    const { [token]: _removed, ...others } = colors[colorScheme]
    update({ colors: { ...colors, [colorScheme]: others } })
  }

  function clearColors() {
    update({ colors: noColors() })
  }

  /** The colors start over from the look, so the ones changed over the old look go away. */
  function chooseLook(look: Look) {
    update({ look, colors: noColors() })
  }

  /** Takes what the service kept; false when it does not answer, leaving the copy in use. */
  async function load(): Promise<boolean> {
    try {
      const kept = await getAppearance()
      // A choice made meanwhile is newer than what was kept
      if (saveTimer === undefined) replaceWith(sanitized(kept))
      return true
    } catch {
      return false
    }
  }

  /** Back to the standard look. */
  async function restore() {
    clearTimeout(saveTimer)
    saveTimer = undefined
    replaceWith(sanitized(await restoreAppearance()))
    saveFailed.value = false
  }

  systemPrefersDark.addEventListener('change', apply)
  apply()

  return {
    appearance: readonly(state),
    scheme: readonly(scheme),
    saveFailed: readonly(saveFailed),
    update,
    chooseLook,
    setColor,
    resetColor,
    clearColors,
    setAnimation,
    load,
    restore,
  }
}

let shared: ReturnType<typeof createAppearance> | undefined

/** The look is shared by the whole application; the first call applies the copy kept here. */
export function useAppearance() {
  shared ??= createAppearance()
  return shared
}
