import { vi } from 'vitest'

/** Replaces the system theme query, which does not exist in the test environment. */
export function stubSystemTheme(initial: 'light' | 'dark') {
  const listeners: Array<() => void> = []
  const query = {
    matches: initial === 'dark',
    addEventListener: (_event: string, listener: () => void) => listeners.push(listener),
  }
  vi.stubGlobal('matchMedia', () => query)

  return {
    change(theme: 'light' | 'dark') {
      query.matches = theme === 'dark'
      listeners.forEach((listener) => listener())
    },
  }
}
