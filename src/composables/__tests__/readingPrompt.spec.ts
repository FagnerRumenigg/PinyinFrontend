import { describe, expect, it } from 'vitest'

import { EMPTY_ANSWER, parseReadings, READING_PROMPT, UNREADABLE_ANSWER } from '../readingPrompt'

const first = (answer: string) => parseReadings(answer)[0]

describe('parseReadings', () => {
  it('reads a list of books', () => {
    const answer = `[
      {"title": "Pretty Little Liars", "authors": ["Sara Shepard"], "publisher": "Rocco", "isbn": "", "volume": "1"},
      {"title": "Percy Jackson e o Ladrão de Raios", "authors": ["Rick Riordan"], "publisher": "", "isbn": "", "volume": ""}
    ]`

    expect(parseReadings(answer)).toEqual([
      {
        title: 'Pretty Little Liars',
        authors: ['Sara Shepard'],
        publisher: 'Rocco',
        isbn: null,
        volume: 1,
      },
      {
        title: 'Percy Jackson e o Ladrão de Raios',
        authors: ['Rick Riordan'],
        publisher: null,
        isbn: null,
        volume: null,
      },
    ])
  })

  it('takes a single book, as an object, as a list of one', () => {
    expect(parseReadings('{"title": "O iluminado", "authors": ["Stephen King"]}')).toEqual([
      {
        title: 'O iluminado',
        authors: ['Stephen King'],
        publisher: null,
        isbn: null,
        volume: null,
      },
    ])
  })

  it('finds the list inside an object', () => {
    expect(
      parseReadings('{"books": [{"title": "A"}, {"title": "B"}]}').map((b) => b.title),
    ).toEqual(['A', 'B'])
    expect(parseReadings('{"livros": [{"title": "A"}]}')).toHaveLength(1)
  })

  it('finds the JSON inside a code block and between words', () => {
    const answer =
      'Claro! Vi [alguns] livros:\n```json\n[{"title": "Duna", "authors": []}]\n```\nPosso ajudar mais?'

    expect(first(answer)?.title).toBe('Duna')
  })

  it('accepts typographic quotes', () => {
    expect(first('[{“title”: “Duna”, “authors”: [“Frank Herbert”]}]')).toMatchObject({
      title: 'Duna',
      authors: ['Frank Herbert'],
    })
  })

  it('reads the volume as a number, whether it came as text or as a number', () => {
    expect(first('{"title": "T", "volume": "12"}')?.volume).toBe(12)
    expect(first('{"title": "T", "volume": 3}')?.volume).toBe(3)
    expect(first('{"title": "T", "volume": "vol. 3"}')?.volume).toBeNull()
    expect(first('{"title": "T", "volume": -1}')?.volume).toBeNull()
  })

  it('takes one author or several in a text', () => {
    expect(first('{"title": "T", "authors": "A; B"}')?.authors).toEqual(['A', 'B'])
    expect(first('{"title": "T", "authors": "A"}')?.authors).toEqual(['A'])
  })

  it('cuts what the service would refuse for being too long', () => {
    const reading = first(
      JSON.stringify({
        title: 'a'.repeat(300),
        authors: Array.from({ length: 15 }, (_, n) => `A${n}`),
      }),
    )

    expect(reading?.title).toHaveLength(200)
    expect(reading?.authors).toHaveLength(10)
  })

  it('keeps no more than 60 books', () => {
    const books = Array.from({ length: 80 }, (_, n) => ({ title: `Livro ${n}` }))

    expect(parseReadings(JSON.stringify(books))).toHaveLength(60)
  })

  it('drops the books that came empty and keeps the others', () => {
    expect(parseReadings('[{"title": ""}, {"title": "Duna"}, "texto", 3]')).toHaveLength(1)
  })

  it('refuses what is not JSON', () => {
    expect(() => parseReadings('não sei')).toThrow(UNREADABLE_ANSWER)
    expect(() => parseReadings('[{"title": ')).toThrow(UNREADABLE_ANSWER)
  })

  it('refuses an answer without any book with title, author or ISBN', () => {
    expect(() => parseReadings('[{"title": "", "authors": [], "publisher": "Suma"}]')).toThrow(
      EMPTY_ANSWER,
    )
    expect(() => parseReadings('[1, 2]')).toThrow(EMPTY_ANSWER)
    expect(() => parseReadings('[]')).toThrow(EMPTY_ANSWER)
  })
})

describe('the prompt', () => {
  it('asks for the same fields that are read, as a list', () => {
    for (const field of ['title', 'authors', 'publisher', 'isbn', 'volume']) {
      expect(READING_PROMPT).toContain(`"${field}"`)
    }
    expect(READING_PROMPT).toContain('[{"title"')
  })
})
