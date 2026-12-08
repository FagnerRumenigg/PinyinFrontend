import { autoUpdater, type ProgressInfo } from 'electron-updater'

import type { UpdateSource } from './updates'

/** The versions published on GitHub Releases, as configured in electron-builder.yml. */
export function createReleasesSource(): UpdateSource {
  autoUpdater.autoDownload = false
  autoUpdater.autoInstallOnAppQuit = false

  return {
    async findNewVersion() {
      const result = await autoUpdater.checkForUpdates()
      return result?.isUpdateAvailable ? result.updateInfo.version : null
    },
    async download(onProgress) {
      const report = (progress: ProgressInfo) => onProgress(progress.percent)
      autoUpdater.on('download-progress', report)
      try {
        await autoUpdater.downloadUpdate()
      } finally {
        autoUpdater.off('download-progress', report)
      }
    },
    // Shows the installer progress and opens the application again at the end
    install: () => autoUpdater.quitAndInstall(false, true),
  }
}
