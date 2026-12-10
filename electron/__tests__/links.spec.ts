import { describe, expect, it, vi } from 'vitest'

import { openWebLink } from '../links'

describe('openWebLink', () => {
  it('opens a web address', async () => {
    const open = vi.fn<(url: string) => Promise<void>>()

    await openWebLink('https://loja.example/duna', open)

    expect(open).toHaveBeenCalledWith('https://loja.example/duna')
  })

  it.each(['file:///C:/Windows/system32/calc.exe', 'javascript:alert(1)', 'loja', 7, undefined])(
    'ignores %s',
    async (value) => {
      const open = vi.fn<(url: string) => Promise<void>>()

      await openWebLink(value, open)

      expect(open).not.toHaveBeenCalled()
    },
  )
})
