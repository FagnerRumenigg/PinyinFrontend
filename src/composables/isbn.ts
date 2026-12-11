// Digits, with the hyphens and spaces books print between them. A 10 ends in a digit or an X.
const CANDIDATE = /\d[\d -]{8,16}[\dXx]/g
const ISBN_13 = /^97[89]\d{10}$/
const ISBN_10 = /^\d{9}[\dX]$/
// A valid 10-digit number is common by chance, so it must be announced as an ISBN
const ANNOUNCED = /ISBN[^\d]{0,12}$/i

function weighted(digits: string, weight: (position: number) => number): number {
  return [...digits].reduce((sum, digit, position) => sum + Number(digit) * weight(position), 0)
}

/** True for an ISBN-13 whose check digit matches. */
export function isValidIsbn13(isbn: string): boolean {
  return ISBN_13.test(isbn) && weighted(isbn, (position) => (position % 2 === 0 ? 1 : 3)) % 10 === 0
}

function isValidIsbn10(isbn: string): boolean {
  if (!ISBN_10.test(isbn)) {
    return false
  }
  const total = [...isbn].reduce(
    (sum, char, position) => sum + (char === 'X' ? 10 : Number(char)) * (10 - position),
    0,
  )
  return total % 11 === 0
}

function toIsbn13(isbn10: string): string {
  const body = `978${isbn10.slice(0, 9)}`
  const check = (10 - (weighted(body, (position) => (position % 2 === 0 ? 1 : 3)) % 10)) % 10
  return `${body}${check}`
}

/** An ISBN-13 inside a run of digits, which may have a year or a price stuck to it. */
function isbn13In(digits: string): string | null {
  for (let start = 0; start + 13 <= digits.length; start++) {
    const window = digits.slice(start, start + 13)
    if (isValidIsbn13(window)) {
      return window
    }
  }
  return null
}

/** The first valid ISBN written in a text, as an ISBN-13 without separators. */
export function findIsbnInText(text: string): string | null {
  for (const match of text.matchAll(CANDIDATE)) {
    const digits = match[0].replace(/[ -]/g, '').toUpperCase()
    const isbn13 = isbn13In(digits)
    if (isbn13) {
      return isbn13
    }
    const before = text.slice(Math.max(0, match.index - 14), match.index)
    if (isValidIsbn10(digits) && ANNOUNCED.test(before)) {
      return toIsbn13(digits)
    }
  }
  return null
}
