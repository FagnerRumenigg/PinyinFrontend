import type { ProxyOptions } from 'vite'

import { apiVariables } from './apiVariables.ts'

/**
 * Forwards /api to the local back-end, adding the token on the server side so that
 * the browser never receives it.
 */
export function apiProxy(env: Record<string, string>): ProxyOptions {
  const { url, token } = apiVariables(env)

  return {
    target: url,
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/api/, ''),
    headers: { Authorization: `Bearer ${token}` },
  }
}
