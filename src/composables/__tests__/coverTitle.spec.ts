import { describe, expect, it } from 'vitest'

import { guessTitle, type TextLine } from '../coverTitle'

const line = (text: string, height: number, confidence = 90): TextLine => ({
  text,
  height,
  confidence,
})

describe('guessTitle', () => {
  it('takes the biggest lines of the cover', () => {
    const lines = [line('STEPHEN KING', 40), line('O ILUMINADO', 120), line('Suma de Letras', 20)]

    expect(guessTitle(lines)).toBe('O ILUMINADO')
  })

  it('joins the lines of a title that is as big as itself', () => {
    const lines = [line('A REVOLUÇÃO', 100), line('DOS BICHOS', 96), line('George Orwell', 30)]

    expect(guessTitle(lines)).toBe('A REVOLUÇÃO DOS BICHOS')
  })

  it('ignores what the reader was not sure about, and noise', () => {
    const lines = [
      line('xz#@', 150),
      line('Ilu~min', 140, 20),
      line('1984', 100),
      line('Orwell', 60),
    ]

    expect(guessTitle(lines)).toBe('Orwell')
  })

  it('has no title when there is no readable text', () => {
    expect(guessTitle([line('###', 100), line('', 50)])).toBeNull()
    expect(guessTitle([])).toBeNull()
  })
})
