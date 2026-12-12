import { afterEach, describe, expect, it } from 'vitest'

import { clearOpening, markOpening } from '../bookOpening'

describe('bookOpening', () => {
  afterEach(() => {
    document.body.innerHTML = ''
    clearOpening()
  })

  it('tells which way the book goes and how it stands', () => {
    document.body.innerHTML =
      '<ul><li data-shape="pile"><span style="view-transition-name: book"></span></li></ul>'

    markOpening('open')

    expect(document.documentElement.dataset.book).toBe('open-pile')
  })

  it('takes a book outside the furniture as one seen from the front', () => {
    document.body.innerHTML = '<div style="view-transition-name: book"></div>'

    markOpening('close')

    expect(document.documentElement.dataset.book).toBe('close-cover')
  })

  it('says nothing when the book is not on the screen', () => {
    markOpening('open')

    expect(document.documentElement.dataset.book).toBeUndefined()
  })
})
