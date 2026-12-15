import { describe, expect, it } from 'vitest'

import { EMPTY_ANSWER, parseReading, READING_PROMPT, UNREADABLE_ANSWER } from '../readingPrompt'

describe('parseReading', () => {
  it('reads the plain JSON', () => {
    const reading = parseReading(
      '{"title": "O iluminado", "authors": ["Stephen King"], "publisher": "Suma", "isbn": "9788581050485", "volume": ""}',
    )

    expect(reading).toEqual({
      title: 'O iluminado',
      authors: ['Stephen King'],
      publisher: 'Suma',
      isbn: '9788581050485',
      volume: null,
    })
  })

  it('finds the JSON inside a code block and between words', () => {
    const answer =
      'Claro! Aqui está:\n```json\n{"title": "Duna", "authors": []}\n```\nPosso ajudar mais?'

    expect(parseReading(answer).title).toBe('Duna')
  })

  it('accepts typographic quotes', () => {
    expect(parseReading('{“title”: “Duna”, “authors”: [“Frank Herbert”]}')).toMatchObject({
      title: 'Duna',
      authors: ['Frank Herbert'],
    })
  })

  it('reads the volume as a number, whether it came as text or as a number', () => {
    expect(parseReading('{"title": "T", "volume": "12"}').volume).toBe(12)
    expect(parseReading('{"title": "T", "volume": 3}').volume).toBe(3)
    expect(parseReading('{"title": "T", "volume": "vol. 3"}').volume).toBeNull()
    expect(parseReading('{"title": "T", "volume": -1}').volume).toBeNull()
  })

  it('takes one author or several in a text', () => {
    expect(parseReading('{"title": "T", "authors": "A; B"}').authors).toEqual(['A', 'B'])
    expect(parseReading('{"title": "T", "authors": "A"}').authors).toEqual(['A'])
  })

  it('cuts what the service would refuse for being too long', () => {
    const reading = parseReading(
      JSON.stringify({
        title: 'a'.repeat(300),
        authors: Array.from({ length: 15 }, (_, n) => `A${n}`),
      }),
    )

    expect(reading.title).toHaveLength(200)
    expect(reading.authors).toHaveLength(10)
  })

  it('refuses what is not a JSON object', () => {
    expect(() => parseReading('não sei')).toThrow(UNREADABLE_ANSWER)
    expect(() => parseReading('{"title": ')).toThrow(UNREADABLE_ANSWER)
    expect(() => parseReading('[1, 2]')).toThrow(UNREADABLE_ANSWER)
  })

  it('refuses an answer without title, author or ISBN', () => {
    expect(() => parseReading('{"title": "", "authors": [], "publisher": "Suma"}')).toThrow(
      EMPTY_ANSWER,
    )
  })
})

describe('the prompt', () => {
  it('asks for the same fields that are read', () => {
    for (const field of ['title', 'authors', 'publisher', 'isbn', 'volume']) {
      expect(READING_PROMPT).toContain(`"${field}"`)
    }
  })
})
