import { START_LOCATION, type Router } from 'vue-router'

import { canAnimate, withTransition } from '@/composables/motion'

/** Changes of screen are animated; a new search or page of the same screen is not. */
export function animateNavigation(router: Router) {
  let finish: (() => void) | undefined

  function conclude() {
    finish?.()
    finish = undefined
  }

  router.beforeResolve(async (to, from) => {
    conclude()
    if (from === START_LOCATION || to.path === from.path || !canAnimate()) {
      return
    }
    await new Promise<void>((proceed) => {
      withTransition(
        () =>
          new Promise<void>((applied) => {
            finish = applied
            proceed()
          }),
      )
    })
  })
  router.afterEach(conclude)
  router.onError(conclude)
}
