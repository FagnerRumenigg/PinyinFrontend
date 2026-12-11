import { ApiError } from '@/api/ApiError'
import { removeCover, saveCover } from '@/api/coversApi'
import type { CoverImage } from '@/types/catalog'
import type { Copy, CopyRequest } from '@/types/copy'

/** Color of a cover that was not saved yet; the definitive one is drawn when it is. */
export const PREVIEW_COLOR = '#3f3f3b'

export const COVER_NOT_SAVED =
  'O exemplar foi salvo, mas a capa não pôde ser guardada. Tente de novo em Editar.'

/** What to do with the cover on saving: undefined leaves it as it is, null removes it. */
export type CoverChange = CoverImage | null | undefined

export function dataUrl({ contentType, data }: CoverImage): string {
  return `data:${contentType};base64,${data}`
}

/**
 * Saves the copy and then its cover. A cover that fails does not undo the copy, which would be
 * registered twice on a new attempt: it is only reported.
 */
export function withCover(
  send: (request: CopyRequest) => Promise<Copy>,
  change: () => CoverChange,
  onCoverFailure: () => void,
) {
  return async (request: CopyRequest): Promise<Copy> => {
    const copy = await send(request)
    const cover = change()
    if (cover === undefined) {
      return copy
    }
    try {
      // A plain object: what is reactive cannot cross to the desktop process
      await (cover
        ? saveCover(copy.id, { contentType: cover.contentType, data: cover.data })
        : removeCover(copy.id))
    } catch (error) {
      if (!(error instanceof ApiError)) {
        throw error
      }
      onCoverFailure()
    }
    return copy
  }
}
