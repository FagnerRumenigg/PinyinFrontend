import type { Backend } from '@/api/Backend'

/** The only messages the window can send to the main process. */
export const CLOSE_CHANNEL = 'window:close'

export function backendChannel(operation: keyof Backend): string {
  return `backend:${operation}`
}
