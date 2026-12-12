/** A book going away: out of the shelf, or out of the library. */

import { isAnimated } from './animations'

export type Exit = 'takeout' | 'removal'

/** How a book stands on the screen it is leaving. */
export type Shape = 'cover' | 'spine' | 'pile'

const CLOSING_MS = 200

/** Taken off the shelf, each shape leaves the way a hand would pull it. */
const TAKEN_OUT: Record<Shape, Keyframe[]> = {
  cover: [
    { transform: 'none', opacity: 1 },
    { transform: 'translateY(-110px) scale(1.08)', opacity: 0 },
  ],
  spine: [
    { transform: 'none', opacity: 1 },
    { transform: 'translateY(-70px)', opacity: 1, offset: 0.55 },
    { transform: 'translateY(-110px) rotate(18deg)', opacity: 0 },
  ],
  pile: [
    { transform: 'none', opacity: 1 },
    { transform: 'translateX(70px)', opacity: 1, offset: 0.55 },
    { transform: 'translateX(150px) rotate(8deg)', opacity: 0 },
  ],
}

/** Removed from the library, the book tips over and falls out of the window. */
function fall(distance: number): Keyframe[] {
  return [
    { transform: 'none', opacity: 1 },
    { transform: 'translateY(-36px) rotate(-14deg)', opacity: 1, offset: 0.3 },
    { transform: `translate(70px, ${distance}px) rotate(120deg)`, opacity: 0.4 },
  ]
}

/** Moves a copy of the book over the whole window, where no shelf can cut it off. */
async function fly(book: HTMLElement, way: Exit, shape: Shape) {
  const { left, top, width, height } = book.getBoundingClientRect()
  const ghost = book.cloneNode(true) as HTMLElement
  const style = getComputedStyle(book)
  // The sizes of the books come from the shelf, which the copy is no longer inside of
  for (const size of ['--cover-width', '--lying-height']) {
    ghost.style.setProperty(size, style.getPropertyValue(size))
  }
  Object.assign(ghost.style, {
    position: 'fixed',
    left: `${left}px`,
    top: `${top}px`,
    width: `${width}px`,
    height: `${height}px`,
    margin: '0',
    pointerEvents: 'none',
    zIndex: '100',
    viewTransitionName: 'none',
  })
  document.body.append(ghost)
  book.style.visibility = 'hidden'
  const falls = way === 'removal'
  try {
    await ghost.animate(falls ? fall(window.innerHeight - top + height) : TAKEN_OUT[shape], {
      duration: falls ? 800 : 500,
      easing: falls ? 'cubic-bezier(0.5, 0, 0.8, 0.6)' : 'ease-in',
      fill: 'forwards',
    }).finished
  } finally {
    ghost.remove()
  }
}

/** Sends the book away, when that animation is on. Resolves once it is out of sight. */
export async function sendAway(book: HTMLElement | null, way: Exit, shape: Shape = 'cover') {
  if (book?.animate && isAnimated(way)) {
    await fly(book, way, shape)
  }
}

/** A book of the furniture leaves its place, and then the others close the space. */
export async function leaveShelf(item: HTMLElement | null, way: Exit) {
  if (!item?.animate || !isAnimated(way)) {
    return
  }
  const shape = (item.dataset.shape ?? 'cover') as Shape
  await fly(item.querySelector<HTMLElement>('a > *') ?? item, way, shape)
  const closed: Keyframe[] =
    shape === 'pile'
      ? [{ height: `${item.offsetHeight}px` }, { height: '0px' }]
      : [{ marginRight: '0px' }, { marginRight: `-${item.offsetWidth}px` }]
  await item.animate(closed, { duration: CLOSING_MS, easing: 'ease-in-out', fill: 'forwards' })
    .finished
}
