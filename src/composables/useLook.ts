import { readonly, ref } from 'vue'

import { LOOKS, type Look } from '@/types/look'

const STORAGE_KEY = 'look'

function storedLook(): Look {
  const stored = localStorage.getItem(STORAGE_KEY)
  return LOOKS.find((look) => look === stored) ?? 'lavender'
}

function createLook() {
  const look = ref(storedLook())

  // The styles of the page read it from the root, apart from the light or dark theme
  function apply() {
    document.documentElement.dataset.look = look.value
  }

  function choose(chosen: Look) {
    look.value = chosen
    localStorage.setItem(STORAGE_KEY, chosen)
    apply()
  }

  apply()

  return { look: readonly(look), choose }
}

let shared: ReturnType<typeof createLook> | undefined

/** The style is shared by the whole application; the first call applies it. */
export function useLook() {
  shared ??= createLook()
  return shared
}
