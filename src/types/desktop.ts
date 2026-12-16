import type { UpdatesBridge } from './updates'

/** What the desktop window offers to the screens. */
export interface DesktopBridge {
  close(): void
  /** Opens a web address in the browser of the person. */
  openLink(url: string): void
  updates: UpdatesBridge
}
