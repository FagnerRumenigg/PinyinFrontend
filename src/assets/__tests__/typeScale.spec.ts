import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const SCALE = /^var\(--text-(small|body|large|title|display)\)$/
// Its text grows and shrinks with the width of the cover
const PROPORTIONAL = 'BookCover.vue'

const styled = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter(
  (file) => /\.(vue|css)$/.test(file) && !file.endsWith(PROPORTIONAL),
)

describe('type scale', () => {
  it('uses only the sizes of the scale', () => {
    const strays = styled.flatMap((file) =>
      [...readFileSync(join('src', file), 'utf8').matchAll(/font-size:\s*([^;]+);/g)]
        .filter(([, size]) => !SCALE.test(size!))
        .map(([, size]) => `${file}: ${size}`),
    )

    expect(strays).toEqual([])
  })
})
