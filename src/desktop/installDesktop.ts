import { invoke, isTauri } from '@tauri-apps/api/core'
import { getCurrentWindow } from '@tauri-apps/api/window'
import { readText } from '@tauri-apps/plugin-clipboard-manager'
import { openUrl } from '@tauri-apps/plugin-opener'

import { openWebLink } from './links'
import { createUpdatesBridge } from './updatesBridge'

/** Inside the desktop window, offers to the screens what a browser page cannot do. */
export function installDesktop(): void {
  if (!isTauri()) {
    return
  }
  const isInstalled = import.meta.env.PROD
  window.biblioteca = {
    close: () => void getCurrentWindow().close(),
    openLink: (url) => void openWebLink(url, openUrl),
    openChat: (url) => void invoke('open_chat', { url }).catch(() => openWebLink(url, openUrl)),
    readClipboard: () => readText().catch(() => ''),
    updates: createUpdatesBridge(isInstalled),
  }
  // An installed application has no browser menu; in development it gives access to the tools
  if (isInstalled) {
    window.addEventListener('contextmenu', (event) => event.preventDefault())
  }
}
