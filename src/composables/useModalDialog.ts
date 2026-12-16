import { onBeforeUnmount, onMounted, type ShallowRef } from 'vue'

/** Shows a dialog as modal while it exists and gives the focus back when it goes away. */
export function useModalDialog(dialog: Readonly<ShallowRef<HTMLDialogElement | null>>) {
  let opener: HTMLElement | null = null

  onMounted(() => {
    opener = document.activeElement as HTMLElement | null
    // The test environment has no modal dialogs
    if (dialog.value?.showModal) {
      dialog.value.showModal()
    } else {
      dialog.value?.setAttribute('open', '')
    }
  })
  onBeforeUnmount(() => opener?.focus())
}
