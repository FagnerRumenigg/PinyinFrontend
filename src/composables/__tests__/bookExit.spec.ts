import { afterEach, describe, expect, it, vi } from 'vitest'

import { leaveShelf, sendAway } from '../bookExit'

/** jsdom draws nothing: the animations only tell what they were asked for. */
function stubAnimations() {
  const animate = vi.fn<(keyframes: Keyframe[]) => object>(() => ({ finished: Promise.resolve() }))
  HTMLElement.prototype.animate = animate as unknown as typeof HTMLElement.prototype.animate
  return animate
}

function shelved(shape: string) {
  document.body.innerHTML = `<ul><li data-shape="${shape}"><a><span>Akira</span></a></li></ul>`
  return document.querySelector('li')!
}

describe('bookExit', () => {
  afterEach(() => {
    document.body.innerHTML = ''
    localStorage.clear()
    Reflect.deleteProperty(HTMLElement.prototype, 'animate')
  })

  it('takes the book away and closes the space it had', async () => {
    const animate = stubAnimations()
    const item = shelved('pile')

    await leaveShelf(item, 'takeout')

    expect(animate).toHaveBeenCalledTimes(2)
    expect(animate.mock.calls[1]![0]).toEqual([{ height: '0px' }, { height: '0px' }])
    expect(item.querySelector('span')!.style.visibility).toBe('hidden')
    // The copy that flew is not left behind
    expect(document.body.children).toHaveLength(1)
  })

  it('lets a removed book fall', async () => {
    const animate = stubAnimations()
    document.body.innerHTML = '<div></div>'

    await sendAway(document.querySelector('div'), 'removal')

    expect(animate.mock.calls[0]![0][1]!.transform).toContain('rotate')
  })

  it('leaves the book where it is when that animation is turned off', async () => {
    const animate = stubAnimations()
    localStorage.setItem('stillAnimations', 'takeout')

    await leaveShelf(shelved('spine'), 'takeout')

    expect(animate).not.toHaveBeenCalled()
  })
})
