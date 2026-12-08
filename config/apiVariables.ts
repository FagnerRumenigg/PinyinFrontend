const REQUIRED = ['PINYIN_API_URL', 'PINYIN_API_TOKEN'] as const

export interface ApiVariables {
  url: string
  token: string
}

/** Reads where the back-end is and its token; there are no default values. */
export function apiVariables(env: Record<string, string | undefined>): ApiVariables {
  const missing = REQUIRED.filter((name) => !env[name]?.trim())
  if (missing.length > 0) {
    throw new Error(
      `Variáveis de ambiente não definidas (veja o .env.example): ${missing.join(', ')}`,
    )
  }
  return { url: env.PINYIN_API_URL!, token: env.PINYIN_API_TOKEN! }
}
