import { describe, expect, it, vi } from 'vitest'

import type { UpdateState } from '@/types/updates'

import { createUpdates, type UpdateSource } from '../updates'

function setUp(source: Partial<UpdateSource> = {}, previousVersion: string | null = null) {
  const states: UpdateState[] = []
  const steps: string[] = []
  const updates = createUpdates(
    {
      findNewVersion: async () => '1.2.0',
      download: async (onProgress) => onProgress(49.6),
      install: () => steps.push('install'),
      ...source,
    },
    {
      currentVersion: '1.1.0',
      previousVersion,
      beforeInstall: async () => void steps.push('release files'),
      onChange: (state) => states.push(state),
    },
  )
  return { updates, states, steps }
}

describe('updates', () => {
  it('announces a new version without downloading it', async () => {
    const download = vi.fn<UpdateSource['download']>()
    const { updates } = setUp({ download })

    await updates.checkQuietly()

    expect(updates.current()).toEqual({ status: 'available', version: '1.2.0' })
    expect(download).not.toHaveBeenCalled()
  })

  it('says nothing on opening when there is no internet', async () => {
    const { updates, states } = setUp({
      findNewVersion: async () => Promise.reject(new Error('offline')),
    })

    await updates.checkQuietly()

    expect(states).toEqual([])
  })

  it('answers a requested check, even without news or internet', async () => {
    const findNewVersion = vi
      .fn<UpdateSource['findNewVersion']>()
      .mockResolvedValueOnce(null)
      .mockRejectedValueOnce(new Error('offline'))
    const { updates } = setUp({ findNewVersion })

    await updates.check()
    expect(updates.current()).toEqual({ status: 'upToDate' })

    await updates.check()
    expect(updates.current()).toEqual({ status: 'checkFailed' })
  })

  it('shows the progress until the version is ready', async () => {
    const { updates, states } = setUp()
    await updates.checkQuietly()

    await updates.download()

    expect(states.slice(1)).toEqual([
      { status: 'downloading', version: '1.2.0', percent: 0 },
      { status: 'downloading', version: '1.2.0', percent: 50 },
      { status: 'ready', version: '1.2.0' },
    ])
  })

  it('lets a failed download be tried again', async () => {
    const download = vi
      .fn<UpdateSource['download']>()
      .mockRejectedValueOnce(new Error('cut'))
      .mockResolvedValue()
    const { updates } = setUp({ download })
    await updates.checkQuietly()

    await updates.download()
    expect(updates.current()).toEqual({ status: 'downloadFailed', version: '1.2.0' })

    await updates.download()
    expect(updates.current()).toEqual({ status: 'ready', version: '1.2.0' })
  })

  it('releases the files before installing', async () => {
    const { updates, steps } = setUp()
    await updates.checkQuietly()
    await updates.download()

    await updates.install()

    expect(steps).toEqual(['release files', 'install'])
  })

  it('does not install what was not downloaded', async () => {
    const { updates, steps } = setUp()
    await updates.checkQuietly()

    await updates.install()

    expect(steps).toEqual([])
  })

  it('confirms the version after an update', () => {
    expect(setUp({}, '1.0.0').updates.current()).toEqual({ status: 'installed', version: '1.1.0' })
    expect(setUp({}, '1.1.0').updates.current()).toEqual({ status: 'idle' })
  })
})
