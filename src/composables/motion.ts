import { nextTick } from 'vue'

// The longest the current screen stays while the next one loads
const LONGEST_WAIT_MS = 250

const loadings = new Set<Promise<unknown>>()

/** False without support in the window, or when Windows is set to show no animations. */
export function canAnimate(): boolean {
  return (
    typeof document.startViewTransition === 'function' &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

/** Tells the transition in course to wait for this, so that the next screen arrives filled. */
export function holdScreen<Result>(loading: Promise<Result>): Promise<Result> {
  loadings.add(loading)
  void loading.finally(() => loadings.delete(loading))
  return loading
}

/** Applies a change as a transition from what is on the screen to what comes. */
export function withTransition(change: () => unknown): void {
  if (!canAnimate()) {
    change()
    return
  }
  const transition = document.startViewTransition(async () => {
    await change()
    await screenSettled()
  })
  // A transition skipped by a newer one is not a failure
  transition.ready.catch(() => {})
}

async function screenSettled() {
  // The new screen is mounted and asks for what it shows
  await nextTick()
  await Promise.race([
    Promise.allSettled(loadings),
    new Promise((resolve) => setTimeout(resolve, LONGEST_WAIT_MS)),
  ])
  await nextTick()
}
