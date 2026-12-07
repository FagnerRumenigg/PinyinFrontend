// @vitest-environment node
import { describe, expect, it } from 'vitest'

import { apiProxy } from './apiProxy'

describe('apiProxy', () => {
  const env = { PINYIN_API_URL: 'http://127.0.0.1:8092', PINYIN_API_TOKEN: 'secret' }

  it('forwards to the back-end adding the token', () => {
    const proxy = apiProxy(env)

    expect(proxy.target).toBe(env.PINYIN_API_URL)
    expect(proxy.headers).toEqual({ Authorization: 'Bearer secret' })
    expect(proxy.rewrite?.('/api/copies?query=duna')).toBe('/copies?query=duna')
  })

  it('names the variables that are missing', () => {
    expect(() => apiProxy({ PINYIN_API_URL: ' ' })).toThrow('PINYIN_API_URL, PINYIN_API_TOKEN')
  })
})
