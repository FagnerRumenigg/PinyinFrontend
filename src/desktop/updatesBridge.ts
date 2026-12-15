import { getVersion } from '@tauri-apps/api/app'
import { invoke } from '@tauri-apps/api/core'

import type { UpdatesBridge, UpdateState } from '@/types/updates'

import { rememberVersion } from './lastVersion'
import { createReleasesSource } from './releasesSource'
import { createUpdates } from './updates'

/** Updates as the screens see them. Only the installed application can update itself. */
export function createUpdatesBridge(isSupported: boolean): UpdatesBridge {
  const listeners = new Set<(state: UpdateState) => void>()
  const started = start()

  async function start() {
    const version = await getVersion()
    const updates = createUpdates(createReleasesSource(), {
      currentVersion: version,
      previousVersion: rememberVersion(version),
      // The installer replaces the files the back-end is using
      beforeInstall: () => invoke('stop_backend'),
      onChange: (state) => listeners.forEach((listener) => listener(state)),
    })
    if (isSupported) {
      void updates.checkQuietly()
    }
    return { version, updates }
  }

  return {
    async getSnapshot() {
      const { version, updates } = await started
      return { version, isSupported, state: updates.current() }
    },
    check: async () => (await started).updates.check(),
    download: async () => (await started).updates.download(),
    install: async () => (await started).updates.install(),
    onChange(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}
