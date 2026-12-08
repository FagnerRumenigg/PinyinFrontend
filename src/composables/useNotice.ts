import { readonly, ref } from 'vue'

const message = ref<string | null>(null)

/** A confirmation of what was just done, shown above whatever screen comes next. */
export function useNotice() {
  return {
    message: readonly(message),
    notify: (text: string) => (message.value = text),
    dismiss: () => (message.value = null),
  }
}
