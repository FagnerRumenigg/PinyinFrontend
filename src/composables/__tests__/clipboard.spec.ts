import { afterEach, describe, expect, it, vi } from 'vitest'

import type { DesktopBridge } from '@/types/desktop'

import { readClipboard } from '../clipboard'

afterEach(() => {
  delete window.biblioteca
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('readClipboard', () => {
  it('reads through the program when there is one', async () => {
    window.biblioteca = { readClipboard: async () => 'copiado' } as unknown as DesktopBridge

    expect(await readClipboard()).toBe('copiado')
  })

  it('reads through the browser outside of the program', async () => {
    vi.stubGlobal('navigator', { clipboard: { readText: async () => 'do navegador' } })

    expect(await readClipboard()).toBe('do navegador')
  })

  it('gives an empty text when the system does not let it be read', async () => {
    vi.stubGlobal('navigator', {
      clipboard: {
        readText: async () => {
          throw new Error('negado')
        },
      },
    })

    expect(await readClipboard()).toBe('')
  })
})
