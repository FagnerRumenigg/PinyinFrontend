import { describe, expect, it } from 'vitest'

import {
  SAME_TITLE_SIMILARITY,
  searchWordings,
  similarity,
  squashed,
  titleSimilarity,
} from '../titleSimilarity'

describe('titleSimilarity', () => {
  it('ignores accents, case, spaces and punctuation', () => {
    expect(squashed('A Maldição do Titã!')).toBe('amaldicaodotita')
    expect(similarity('THE BEGINNING AFTER THE END', 'thebeginningafterthe end')).toBe(1)
  })

  it('tolerates a letter or two misread', () => {
    expect(similarity('TERKA FORMARS', 'Terra Formars')).toBeGreaterThanOrEqual(
      SAME_TITLE_SIMILARITY,
    )
  })

  it('tells different titles apart', () => {
    expect(similarity('Nisekoi', 'Soul Eater')).toBeLessThan(0.5)
    expect(similarity('', '')).toBe(0)
  })

  it('compares with the work name when the catalog adds the edition', () => {
    expect(titleSimilarity('SOUL EATER', 'Soul Eater, Vol. 1')).toBe(1)
    expect(titleSimilarity('Pretty Little Liars', 'Pretty Little Liars: Impecáveis')).toBe(1)
    expect(titleSimilarity('Percy Jackson', 'Percy Jackson e o Ladrão de Raios')).toBeLessThan(
      SAME_TITLE_SIMILARITY,
    )
  })

  it('accepts the same words in another order, as the spines put the subtitle first', () => {
    expect(
      titleSimilarity('IMPECAVEIS PRETTY LITTLE LIARS', 'Pretty Little Liars: Impecáveis'),
    ).toBe(1)
  })

  it('asks first for the whole title and then for less', () => {
    expect(searchWordings('Nisekoi')).toEqual(['Nisekoi'])
    expect(searchWordings('Soul Eater')).toEqual(['Soul Eater'])
    expect(searchWordings('The Beginning After')).toEqual(['The Beginning After', 'The Beginning'])
  })
})
