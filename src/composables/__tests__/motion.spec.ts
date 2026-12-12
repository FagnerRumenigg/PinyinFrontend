import { afterEach, describe, expect, it, vi } from 'vitest'

import { canAnimate, holdScreen, withTransition } from '../motion'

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

  it('waits for what the new screen asks for, including what that answer asks for', async () => {
    let finished: Promise<void> | undefined
    document.startViewTransition = ((change: () => Promise<void>) => {
      finished = change()
      return { ready: Promise.resolve() }
    }) as unknown as typeof document.startViewTransition
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    const settled = vi.fn<() => void>()
    let second = false
    const later = () => new Promise<void>((resolve) => setTimeout(resolve, 10))

    withTransition(() => {
      void holdScreen(later()).then(() => holdScreen(later().then(() => void (second = true))))
    }, settled)
    await finished

    expect(second).toBe(true)
    expect(settled).toHaveBeenCalled()
  })

  it('does not animate where there are no view transitions', () => {
    expect(canAnimate()).toBe(false)
  })
})
