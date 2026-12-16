import { readonly, ref } from 'vue'

import { BUTTON_STYLES, type ButtonStyle } from '@/types/buttonStyle'

const STORAGE_KEY = 'buttonStyle'

function storedStyle(): ButtonStyle {
  const stored = localStorage.getItem(STORAGE_KEY)
  return BUTTON_STYLES.find((style) => style === stored) ?? 'text'
}

function createButtonStyle() {
  const style = ref(storedStyle())

  // The styles of the page read it from the root, so no button has to watch the choice
  function apply() {
    document.documentElement.dataset.buttons = style.value
  }

  function choose(chosen: ButtonStyle) {
    style.value = chosen
    localStorage.setItem(STORAGE_KEY, chosen)
    apply()
  }

  apply()

  return { style: readonly(style), choose }
}

let buttonStyle: ReturnType<typeof createButtonStyle> | undefined

/** How the buttons show themselves, shared by the whole application; the first call applies it. */
export function useButtonStyle() {
  buttonStyle ??= createButtonStyle()
  return buttonStyle
}
