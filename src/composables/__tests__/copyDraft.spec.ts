import { describe, expect, it } from 'vitest'

import {
  emptyDraft,
  isInvalidPages,
  isInvalidPrice,
  parsePages,
  parsePrice,
  toRequest,
} from '../copyDraft'

describe('price', () => {
  it('is read as it is written here or with a dot', () => {
    expect(parsePrice('39,90')).toBe(39.9)
    expect(parsePrice('R$ 1.234,56')).toBe(1234.56)
    expect(parsePrice('39.9')).toBe(39.9)
    expect(parsePrice('40')).toBe(40)
    expect(parsePrice('  ')).toBeNull()
  })

  it('is refused when it is not a price, instead of being lost', () => {
    for (const price of ['quarenta', '-1', '1,999', '39,9,0']) {
      expect(isInvalidPrice({ ...emptyDraft(), price })).toBe(true)
    }
  })
})

describe('pages', () => {
  it('are a whole number above zero', () => {
    expect(parsePages('224')).toBe(224)
    expect(parsePages(' 96 ')).toBe(96)
    expect(parsePages('  ')).toBeNull()
  })

  it('are refused when they are not, instead of being lost', () => {
    for (const pages of ['0', '-3', '12,5', 'muitas', '1234567']) {
      expect(isInvalidPages({ ...emptyDraft(), pages })).toBe(true)
    }
  })

  it('go in the request, and stay out when not informed', () => {
    expect(toRequest({ ...emptyDraft(), title: 'Duna', pages: '224' })).toMatchObject({
      pages: 224,
    })
    expect(toRequest({ ...emptyDraft(), title: 'Duna' })).toMatchObject({ pages: null })
  })
})

describe('toRequest', () => {
  it('sends where and for how much the copy was bought', () => {
    const request = toRequest({
      ...emptyDraft(),
      title: 'Duna',
      purchasePlace: ' Feira ',
      price: '25,50',
    })

    expect(request).toMatchObject({ purchasePlace: 'Feira', price: 25.5 })
  })

  it('leaves them out when they were not informed', () => {
    expect(toRequest({ ...emptyDraft(), title: 'Duna' })).toMatchObject({
      purchasePlace: null,
      price: null,
    })
  })
})
