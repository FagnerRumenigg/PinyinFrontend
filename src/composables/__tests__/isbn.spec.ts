import { describe, expect, it } from 'vitest'

import { findIsbnInText, isValidIsbn13 } from '../isbn'

describe('isbn', () => {
  it('checks the digit that ends an ISBN-13', () => {
    expect(isValidIsbn13('9788581050485')).toBe(true)
    expect(isValidIsbn13('9788581050484')).toBe(false)
    expect(isValidIsbn13('7891234567895')).toBe(false)
  })

  it('finds an ISBN written with hyphens in the middle of a text', () => {
    const text = 'Título original\nISBN 978-85-8105-048-5\nImpresso no Brasil'

    expect(findIsbnInText(text)).toBe('9788581050485')
  })

  it('finds an ISBN written without any hyphen', () => {
    expect(findIsbnInText('9788581050485')).toBe('9788581050485')
  })

  it('finds the ISBN even with a year stuck to it', () => {
    expect(findIsbnInText('ISBN 978 85 8105 048 5 2012')).toBe('9788581050485')
  })

  it('turns an announced ISBN-10 into an ISBN-13', () => {
    expect(findIsbnInText('ISBN: 85-359-0277-5')).toBe('9788535902778')
  })

  it('does not take a number of 10 digits that nobody announced as an ISBN', () => {
    expect(findIsbnInText('Telefone 8535902775')).toBeNull()
  })

  it('ignores numbers that are not valid ISBNs', () => {
    expect(findIsbnInText('978-85-8105-048-4\nPreço R$ 49,90\nEdição 2012')).toBeNull()
  })
})
