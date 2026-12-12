import type { Backend } from '@/api/Backend'

import type { InvalidField } from './apiError'
import type { PhotoPixels, RecognizedLine } from './photoText'
import type { UpdatesBridge } from './updates'

/** Errors travel as data because their class is lost between processes. */
export type Reply<T> =
  | { ok: true; data: T }
  | { ok: false; error: { message: string; fields: InvalidField[]; isUnavailable: boolean } }

/** What the desktop window exposes to the screens. */
export type DesktopBridge = {
  [Operation in keyof Backend]: (
    ...args: Parameters<Backend[Operation]>
  ) => Promise<Reply<Awaited<ReturnType<Backend[Operation]>>>>
} & {
  /** Reads the text of a photo, in the main process, which holds the models. */
  readPhotoText(photo: PhotoPixels): Promise<Reply<RecognizedLine[]>>
  close(): void
  /** Opens a web address in the browser of the person. */
  openLink(url: string): void
  updates: UpdatesBridge
}
