import { describe, expect, it, vi } from 'vitest'

import type { Backend } from '@/api/Backend'

import { createLocalService, type ServiceProcess } from '../localService'

const backend = { searchSeries: async () => [] } as unknown as Backend

function processThat(ready: Promise<Backend>, hasExited = () => false) {
  return {
    ready,
    hasExited,
    stop: vi.fn<() => Promise<void>>(async () => {}),
  } satisfies ServiceProcess
}

describe('local service', () => {
  it('starts on the first request and is reused', async () => {
    const launch = vi.fn<() => ServiceProcess>(() => processThat(Promise.resolve(backend)))
    const service = createLocalService(launch)
    expect(launch).not.toHaveBeenCalled()

    await Promise.all([service.backend.searchSeries(''), service.backend.searchSeries('a')])

    expect(launch).toHaveBeenCalledTimes(1)
  })

  it('reports as unavailable what could not start, and tries again later', async () => {
    const failed = processThat(Promise.reject(new Error('no java')))
    const launch = vi
      .fn<() => ServiceProcess>()
      .mockReturnValueOnce(failed)
      .mockReturnValue(processThat(Promise.resolve(backend)))
    const service = createLocalService(launch)

    await expect(service.backend.searchSeries('')).rejects.toMatchObject({ isUnavailable: true })
    expect(failed.stop).toHaveBeenCalled()

    await expect(service.backend.searchSeries('')).resolves.toEqual([])
  })

  it('starts again when the process has stopped', async () => {
    let exited = false
    const launch = vi.fn<() => ServiceProcess>(() =>
      processThat(Promise.resolve(backend), () => exited),
    )
    const service = createLocalService(launch)
    await service.backend.searchSeries('')

    exited = true
    await service.backend.searchSeries('')

    expect(launch).toHaveBeenCalledTimes(2)
  })

  it('stops the running process', async () => {
    const running = processThat(Promise.resolve(backend))
    const service = createLocalService(() => running)
    await service.backend.searchSeries('')

    await service.stop()

    expect(running.stop).toHaveBeenCalled()
  })

  it('does not start again after being stopped', async () => {
    const launch = vi.fn<() => ServiceProcess>(() => processThat(Promise.resolve(backend)))
    const service = createLocalService(launch)
    await service.stop()

    await expect(service.backend.searchSeries('')).rejects.toMatchObject({ isUnavailable: true })
    expect(launch).not.toHaveBeenCalled()
  })
})
