import { ref, watch } from 'vue'

import { getCover } from '@/api/coversApi'

import { dataUrl } from './coverImage'

export interface Covered {
  id: number
  coverId?: string | null
}

// A cover id never changes its picture, so each one is asked for only once
const pictures = new Map<string, Promise<string | null>>()

function load(copyId: number, coverId: string): Promise<string | null> {
  let picture = pictures.get(coverId)
  if (!picture) {
    picture = getCover(copyId)
      .then(dataUrl)
      .catch(() => {
        // The default cover stands in; the next screen tries again
        pictures.delete(coverId)
        return null
      })
    pictures.set(coverId, picture)
  }
  return picture
}

/** The address of the picture of a copy, null while there is none to show. */
export function useCoverImage(copy: () => Covered | null | undefined) {
  const image = ref<string | null>(null)

  watch(
    () => copy()?.coverId,
    async (coverId) => {
      image.value = null
      const current = copy()
      if (!current || !coverId) {
        return
      }
      const picture = await load(current.id, coverId)
      // The component may show another copy by now
      if (copy()?.coverId === coverId) {
        image.value = picture
      }
    },
    { immediate: true },
  )

  return image
}
