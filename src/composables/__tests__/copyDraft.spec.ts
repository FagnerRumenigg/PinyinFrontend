import { describe, expect, it } from 'vitest'

import { emptyDraft, isInvalidPrice, parsePrice, toRequest } from '../copyDraft'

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

describe('toRequest', () => {
  it('sends the state, the place and the price of the copy', () => {
    const request = toRequest({
      ...emptyDraft(),
      title: 'Duna',
      condition: 'GOOD',
      location: ' Caixa ',
      price: '25,50',
    })

    expect(request).toMatchObject({ condition: 'GOOD', location: 'Caixa', price: 25.5 })
  })

  it('leaves them out when they were not informed', () => {
    expect(toRequest({ ...emptyDraft(), title: 'Duna' })).toMatchObject({
      condition: null,
      location: null,
      price: null,
    })
  })
})
