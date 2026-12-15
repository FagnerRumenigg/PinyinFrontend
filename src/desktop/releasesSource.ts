import { check, type Update } from '@tauri-apps/plugin-updater'

import type { UpdateSource } from './updates'

/** The versions published on GitHub Releases, as configured in tauri.conf.json. */
export function createReleasesSource(): UpdateSource {
  let newVersion: Update | null = null

  return {
    async findNewVersion() {
      newVersion = await check()
      return newVersion?.version ?? null
    },
    async download(onProgress) {
      if (!newVersion) {
        throw new Error('Nothing was found to download')
      }
      let total = 0
      let received = 0
      await newVersion.download((event) => {
        if (event.event === 'Started') {
          total = event.data.contentLength ?? 0
        } else if (event.event === 'Progress' && total > 0) {
          received += event.data.chunkLength
          onProgress((received / total) * 100)
        }
      })
    },
    // The installer closes the application and opens the new version
    install: () => void newVersion?.install(),
  }
}
