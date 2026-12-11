import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'

import { bookTransitionName } from '@/composables/featuredBook'

import { animateNavigation } from '../animation'

const Screen = { render: () => null }

type Start = (change: () => Promise<void>) => { ready: Promise<void> }

async function openLibrary() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { name: 'library', path: '/', component: Screen },
      { name: 'copy', path: '/exemplar/:id', component: Screen },
    ],
  })
  animateNavigation(router)
  await router.push('/')
  return router
}

describe('navigation animation', () => {
  afterEach(() => {
    Reflect.deleteProperty(document, 'startViewTransition')
    vi.unstubAllGlobals()
  })

  it('links the cover of the opened copy, going in and coming back', async () => {
    const start = vi.fn<Start>((change) => {
      void change()
      return { ready: Promise.resolve() }
    })
    document.startViewTransition = start as unknown as typeof document.startViewTransition
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    const router = await openLibrary()

    await router.push('/exemplar/7')
    expect(bookTransitionName(7)).toBe('book')

    await router.push('/')
    expect(bookTransitionName(7)).toBe('book')
    expect(bookTransitionName(8)).toBeUndefined()
    expect(start).toHaveBeenCalledTimes(2)
  })
})
