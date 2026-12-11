import { ApiError } from '@/api/ApiError'
import { removeCover, saveCover } from '@/api/coversApi'
import type { CoverImage, CoverType } from '@/types/catalog'
import type { Copy, CopyRequest } from '@/types/copy'

/** Color of a cover that was not saved yet; the definitive one is drawn when it is. */
export const PREVIEW_COLOR = '#3f3f3b'

export const COVER_TYPES: readonly string[] = ['image/jpeg', 'image/png', 'image/webp']
const MAXIMUM_BYTES = 5 * 1024 * 1024

export const COVER_NOT_SAVED =
  'O exemplar foi salvo, mas a capa não pôde ser guardada. Tente de novo em Editar.'

/** What to do with the cover on saving: undefined leaves it as it is, null removes it. */
export type CoverChange = CoverImage | null | undefined

export function dataUrl({ contentType, data }: CoverImage): string {
  return `data:${contentType};base64,${data}`
}

/** Rejects, with a message for the person, a file that cannot be a cover. */
export function readCoverFile(file: File): Promise<CoverImage> {
  if (!COVER_TYPES.includes(file.type)) {
    return Promise.reject(new Error('Use uma imagem JPG, PNG ou WebP.'))
  }
  if (file.size > MAXIMUM_BYTES) {
    return Promise.reject(new Error('A imagem deve ter no máximo 5 MB.'))
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () =>
      resolve({
        contentType: file.type as CoverType,
        data: (reader.result as string).split(',')[1] ?? '',
      })
    reader.onerror = () => reject(new Error('Não foi possível ler a imagem.'))
    reader.readAsDataURL(file)
  })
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
