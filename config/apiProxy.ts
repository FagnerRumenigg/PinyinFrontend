import type { ProxyOptions } from 'vite'

const REQUIRED = ['PINYIN_API_URL', 'PINYIN_API_TOKEN'] as const

/**
 * Forwards /api to the local back-end, adding the token on the server side so that
 * the browser never receives it.
 */
export function apiProxy(env: Record<string, string>): ProxyOptions {
  const missing = REQUIRED.filter((name) => !env[name]?.trim())
  if (missing.length > 0) {
    throw new Error(
      `Variáveis de ambiente não definidas (veja o .env.example): ${missing.join(', ')}`,
    )
  }

  return {
    target: env.PINYIN_API_URL,
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/api/, ''),
    headers: { Authorization: `Bearer ${env.PINYIN_API_TOKEN}` },
  }
}
