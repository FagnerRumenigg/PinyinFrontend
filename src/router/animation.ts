import { nextTick } from 'vue'
import { START_LOCATION, type RouteLocationNormalized, type Router } from 'vue-router'

import { isAnimated } from '@/composables/animations'
import { clearOpening, markOpening } from '@/composables/bookOpening'
import { featureBook } from '@/composables/featuredBook'
import { canAnimate, withTransition } from '@/composables/motion'

/** Screens about a copy itself: going between them and its details does not open or close it. */
const ABOUT_THE_COPY = ['edit-copy', 'lend-copy']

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
    const opening = isAnimated('opening') ? bookOpening(to, from) : null
    featureBook(opening?.copyId ?? null)
    // The book is marked on the screen being left before its picture is taken
    await nextTick()
    const isRemoval = !!document.querySelector('[data-leaving]')
    if (!isAnimated('screens') && !opening && !isRemoval) {
      return
    }
    document.documentElement.toggleAttribute('data-still-screens', !isAnimated('screens'))
    clearOpening()
    if (opening?.direction === 'open') {
      markOpening('open')
    }
    await new Promise<void>((proceed) => {
      withTransition(
        () =>
          new Promise<void>((applied) => {
            finish = applied
            proceed()
          }),
        // The book closes into a place that only exists on the screen that comes
        () => opening?.direction === 'close' && markOpening('close'),
      )
    })
  })
  router.afterEach(conclude)
  router.onError(conclude)
}

/** The copy whose details are being opened or closed by this change of screen. */
function bookOpening(to: RouteLocationNormalized, from: RouteLocationNormalized) {
  const isOpening = to.name === 'copy'
  const [details, other] = isOpening ? [to, from] : [from, to]
  if (details.name !== 'copy' || ABOUT_THE_COPY.includes(String(other.name))) {
    return null
  }
  return { copyId: Number(details.params.id), direction: isOpening ? 'open' : 'close' } as const
}
