import { readPhotoText } from '@/api/photoTextApi'
import type { RecognizedLine } from '@/types/photoText'

/** Everything written in a photo, piece by piece. */
export function readLines(photo: HTMLCanvasElement): Promise<RecognizedLine[]> {
  const { width, height, data } = photo
    .getContext('2d')!
    .getImageData(0, 0, photo.width, photo.height)
  return readPhotoText({ width, height, data: new Uint8Array(data.buffer) })
}
