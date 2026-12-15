import { isTauri } from '@tauri-apps/api/core'

import type { Backend } from './Backend'
import { createHttpBackend } from './httpBackend'
import { createHttpClient } from './httpClient'

/**
 * Installed, the window asks the application, which starts the back-end and adds the token.
 * In development the Vite proxy does that instead.
 */
const isInstalled = import.meta.env.PROD && isTauri()

/** The application starts the back-end on the first request and waits up to a minute for it. */
const INSTALLED_STARTUP_TIMEOUT_MS = 70_000

export const backend: Backend = isInstalled
  ? createHttpBackend(createHttpClient('http://api.localhost'), INSTALLED_STARTUP_TIMEOUT_MS)
  : createHttpBackend(createHttpClient('/api'))
