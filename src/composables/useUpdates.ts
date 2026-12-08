import { computed, readonly, ref } from 'vue'

import type { UpdatesBridge, UpdateSnapshot, UpdateState } from '@/types/updates'

/** The states worth interrupting the person for. */
const NEWS: UpdateState['status'][] = [
  'available',
  'downloading',
  'ready',
  'installed',
  'downloadFailed',
]

function createUpdates(bridge: UpdatesBridge) {
  const snapshot = ref<UpdateSnapshot | null>(null)
  /** What the person chose to see later; it comes back on the next change or opening */
  const dismissed = ref<UpdateState['status'] | null>(null)

  function show(state: UpdateState) {
    if (snapshot.value) {
      snapshot.value = { ...snapshot.value, state }
    }
  }

  bridge.onChange(show)
  void bridge.getSnapshot().then((current) => (snapshot.value = current))

  const hasNews = computed(() => {
    const status = snapshot.value?.state.status
    return status !== undefined && status !== dismissed.value && NEWS.includes(status)
  })

  return {
    snapshot: readonly(snapshot),
    hasNews,
    check() {
      dismissed.value = null
      return bridge.check()
    },
    download: () => bridge.download(),
    install: () => bridge.install(),
    dismiss: () => (dismissed.value = snapshot.value?.state.status ?? null),
  }
}

let updates: ReturnType<typeof createUpdates> | undefined

/** Shared by the whole application. Null in the browser, where there is nothing to update. */
export function useUpdates() {
  const bridge = window.biblioteca?.updates
  if (!bridge) {
    return null
  }
  updates ??= createUpdates(bridge)
  return updates
}

/** Only for tests, which replace the bridge. */
export function forgetUpdates() {
  updates = undefined
}
