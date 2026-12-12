import { nextTick } from 'vue'
import { START_LOCATION, type RouteLocationNormalized, type Router } from 'vue-router'

import { isAnimated } from '@/composables/animations'
import { featureBook } from '@/composables/featuredBook'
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
    const opened = isAnimated('opening') ? (openedCopy(to) ?? openedCopy(from)) : null
    featureBook(opened)
    // The book is marked on the screen being left before its picture is taken
    await nextTick()
    const isRemoval = !!document.querySelector('[data-leaving]')
    if (!isAnimated('screens') && opened === null && !isRemoval) {
      return
    }
    document.documentElement.toggleAttribute('data-still-screens', !isAnimated('screens'))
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

function openedCopy(location: RouteLocationNormalized): number | null {
  return location.name === 'copy' ? Number(location.params.id) : null
}
