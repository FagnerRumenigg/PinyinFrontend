import { openLink } from './openLink'

/** Opens an AI chat in a window of the program, or in the browser outside of it. */
export function openChat(url: string): void {
  if (window.biblioteca) {
    window.biblioteca.openChat(url)
  } else {
    openLink(url)
  }
}

/** The text the person copied; empty when there is none or the system does not let it be read. */
export async function readClipboard(): Promise<string> {
  try {
    if (window.biblioteca) {
      return await window.biblioteca.readClipboard()
    }
    return (await navigator.clipboard?.readText()) ?? ''
  } catch {
    return ''
  }
}
