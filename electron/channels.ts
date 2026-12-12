import type { Backend } from '@/api/Backend'

/** The only messages the window can send to the main process. */
export const CLOSE_CHANNEL = 'window:close'
export const OPEN_LINK_CHANNEL = 'link:open'
export const READ_PHOTO_TEXT_CHANNEL = 'photo:read-text'

export const UPDATE_CHANNELS = {
  getSnapshot: 'updates:snapshot',
  check: 'updates:check',
  download: 'updates:download',
  install: 'updates:install',
  changed: 'updates:changed',
} as const

export function backendChannel(operation: keyof Backend): string {
  return `backend:${operation}`
}
