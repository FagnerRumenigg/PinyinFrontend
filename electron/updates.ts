import type { UpdateState } from '@/types/updates'

/** Where new versions come from. */
export interface UpdateSource {
  /** The version that can be downloaded, or null when this one is the newest. */
  findNewVersion(): Promise<string | null>
  download(onProgress: (percent: number) => void): Promise<void>
  install(): void
}

export interface UpdatesOptions {
  currentVersion: string
  /** The version that ran last time, or null on the first run */
  previousVersion: string | null
  /** Releases the files the installer is going to replace */
  beforeInstall: () => Promise<void>
  onChange: (state: UpdateState) => void
}

export type Updates = ReturnType<typeof createUpdates>

/** Nothing is downloaded or installed without being asked. */
export function createUpdates(source: UpdateSource, options: UpdatesOptions) {
  const { currentVersion, previousVersion, beforeInstall, onChange } = options
  const wasUpdated = previousVersion !== null && previousVersion !== currentVersion
  let state: UpdateState = wasUpdated
    ? { status: 'installed', version: currentVersion }
    : { status: 'idle' }

  function change(next: UpdateState) {
    state = next
    onChange(state)
  }

  function isBusy() {
    return ['checking', 'downloading', 'ready'].includes(state.status)
  }

  /** The check made on opening: it only speaks up when there is something new. */
  async function checkQuietly() {
    try {
      const version = await source.findNewVersion()
      if (version && !isBusy()) {
        change({ status: 'available', version })
      }
    } catch {
      // Without internet the application simply opens
    }
  }

  /** The check the person asked for: it always answers. */
  async function check() {
    if (isBusy()) {
      return
    }
    change({ status: 'checking' })
    try {
      const version = await source.findNewVersion()
      change(version ? { status: 'available', version } : { status: 'upToDate' })
    } catch {
      change({ status: 'checkFailed' })
    }
  }

  async function download() {
    if (state.status !== 'available' && state.status !== 'downloadFailed') {
      return
    }
    const { version } = state
    change({ status: 'downloading', version, percent: 0 })
    try {
      await source.download((percent) =>
        change({ status: 'downloading', version, percent: Math.round(percent) }),
      )
      change({ status: 'ready', version })
    } catch {
      change({ status: 'downloadFailed', version })
    }
  }

  async function install() {
    if (state.status !== 'ready') {
      return
    }
    await beforeInstall()
    source.install()
  }

  return { current: () => state, checkQuietly, check, download, install }
}
