import { getJson } from './httpClient'

const STARTUP_TIMEOUT_MS = 10_000

/** Asks for as little as possible, only to know whether the local service answers. */
export async function checkService(): Promise<void> {
  await getJson('/copies?page=0&size=1', { timeoutMs: STARTUP_TIMEOUT_MS })
}
