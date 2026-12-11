import { afterEach, describe, expect, it, vi } from 'vitest'

import { canAnimate, withTransition } from '../motion'

function stubWindow({ reducedMotion }: { reducedMotion: boolean }) {
  const start = vi.fn<(change: () => Promise<void>) => { ready: Promise<void> }>((change) => {
    void change()
    return { ready: Promise.resolve() }
  })
  document.startViewTransition = start as unknown as typeof document.startViewTransition
  vi.stubGlobal('matchMedia', () => ({ matches: reducedMotion }))
  return start
}

describe('motion', () => {
  afterEach(() => {
    Reflect.deleteProperty(document, 'startViewTransition')
    vi.unstubAllGlobals()
  })

  it('animates a change when the window allows it', () => {
    const start = stubWindow({ reducedMotion: false })
    const change = vi.fn<() => void>()

    withTransition(change)

    expect(start).toHaveBeenCalled()
    expect(change).toHaveBeenCalled()
  })

  it('applies the change at once when animations are turned off', () => {
    const start = stubWindow({ reducedMotion: true })
    const change = vi.fn<() => void>()

    withTransition(change)

    expect(start).not.toHaveBeenCalled()
    expect(change).toHaveBeenCalled()
  })

  it('does not animate where there are no view transitions', () => {
    expect(canAnimate()).toBe(false)
  })
})
