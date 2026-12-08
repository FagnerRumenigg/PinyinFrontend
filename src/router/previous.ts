import type { Router } from 'vue-router'

/** Address of the screen the user came from, when it is the expected one. */
export function previousAddress(router: Router, routeName: string): string | null {
  const previous = router.options.history.state.back
  return typeof previous === 'string' && router.resolve(previous).name === routeName
    ? previous
    : null
}
