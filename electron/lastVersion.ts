import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

/** Records the running version and returns the one that ran before, if known. */
export function rememberVersion(directory: string, version: string): string | null {
  const file = join(directory, 'last-version.txt')
  const previous = read(file)
  mkdirSync(directory, { recursive: true })
  writeFileSync(file, version)
  return previous
}

function read(file: string): string | null {
  try {
    return readFileSync(file, 'utf8').trim() || null
  } catch {
    return null
  }
}
