import type { Backend } from './Backend'
import { createDesktopBackend } from './desktopBackend'
import { createHttpBackend } from './httpBackend'
import { createHttpClient } from './httpClient'

/** In the desktop window the bridge is used; in the browser, the development proxy. */
export const backend: Backend = window.biblioteca
  ? createDesktopBackend(window.biblioteca)
  : createHttpBackend(createHttpClient('/api'))
