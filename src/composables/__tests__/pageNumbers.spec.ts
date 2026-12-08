import { describe, expect, it } from 'vitest'

import { pageNumbers } from '../pageNumbers'

describe('pageNumbers', () => {
  it('shows every page when they are few', () => {
    expect(pageNumbers(2, 3)).toEqual([1, 2, 3])
  })

  it('marks the pages left out', () => {
    expect(pageNumbers(5, 20)).toEqual([1, null, 4, 5, 6, null, 20])
    expect(pageNumbers(1, 20)).toEqual([1, 2, null, 20])
  })
})
