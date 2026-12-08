import type { DesktopBridge, Reply } from '@/types/desktop'

import { ApiError } from './ApiError'
import type { Backend } from './Backend'

/** Reaches the back-end through the main process, which is the one that holds the token. */
export function createDesktopBackend(bridge: DesktopBridge): Backend {
  return {
    listCopies: async (page, query, listing) =>
      unwrap(await bridge.listCopies(page, query, listing)),
    getCopy: async (id) => unwrap(await bridge.getCopy(id)),
    createCopy: async (request) => unwrap(await bridge.createCopy(request)),
    updateCopy: async (id, request) => unwrap(await bridge.updateCopy(id, request)),
    searchSeries: async (query) => unwrap(await bridge.searchSeries(query)),
    checkService: async () => unwrap(await bridge.checkService()),
  }
}

function unwrap<T>(reply: Reply<T>): T {
  if (reply.ok) {
    return reply.data
  }
  const { message, fields, isUnavailable } = reply.error
  throw new ApiError(message, fields, isUnavailable)
}
