import type { UpdatesBridge } from './updates'

/** What the desktop window offers to the screens. */
export interface DesktopBridge {
  close(): void
  /** Opens a web address in the browser of the person. */
  openLink(url: string): void
  /** Opens a chat of AI in a window of the application; the browser takes over if it fails. */
  openChat(url: string): void
  /** The text the person copied, or an empty text when there is none. */
  readClipboard(): Promise<string>
  updates: UpdatesBridge
}
