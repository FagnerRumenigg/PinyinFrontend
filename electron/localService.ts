import { ApiError } from '@/api/ApiError'
import type { Backend } from '@/api/Backend'

/** One run of the back-end started by the application. */
export interface ServiceProcess {
  /** Resolves when it answers, rejects when it cannot be started. */
  ready: Promise<Backend>
  hasExited(): boolean
  stop(): void
}

export interface LocalService {
  backend: Backend
  stop(): void
}

/**
 * A back-end that is started on the first request and started again if it stops. Requests
 * wait until it is ready, so the screens stay in "opening" meanwhile.
 */
export function createLocalService(launch: () => ServiceProcess): LocalService {
  let running: ServiceProcess | null = null

  async function connect(): Promise<Backend> {
    if (!running || running.hasExited()) {
      running = launch()
    }
    const current = running
    try {
      return await current.ready
    } catch {
      current.stop()
      if (running === current) {
        running = null
      }
      throw new ApiError('Não foi possível iniciar o serviço local.', [], true)
    }
  }

  return {
    backend: {
      listCopies: async (page, query, listing) =>
        (await connect()).listCopies(page, query, listing),
      getCopy: async (id) => (await connect()).getCopy(id),
      createCopy: async (request) => (await connect()).createCopy(request),
      updateCopy: async (id, request) => (await connect()).updateCopy(id, request),
      searchSeries: async (query) => (await connect()).searchSeries(query),
      checkService: async () => (await connect()).checkService(),
    },
    stop: () => running?.stop(),
  }
}
