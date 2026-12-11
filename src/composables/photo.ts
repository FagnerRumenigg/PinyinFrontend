import type { CoverImage } from '@/types/catalog'

/** What phones and computers usually save. */
export const PHOTO_ACCEPT = 'image/jpeg,image/png,image/webp'

const PHOTO_TYPE = /^image\/(jpeg|png|webp)$/
const MAXIMUM_BYTES = 20 * 1024 * 1024

// Enough to choose a framing without keeping a whole photo in memory
const WORKING_SIDE = 2000
const COVER_WIDTH = 600
export const COVER_ASPECT = 2 / 3

/** Rejects, with a message for the person, a file that cannot be used. */
function check(file: File) {
  if (!PHOTO_TYPE.test(file.type)) {
    throw new Error('Use uma foto JPG, PNG ou WebP.')
  }
  if (file.size > MAXIMUM_BYTES) {
    throw new Error('A foto deve ter no máximo 20 MB.')
  }
}

function draw(source: CanvasImageSource, width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width)
  canvas.height = Math.round(height)
  const context = canvas.getContext('2d')!
  // JPEG has no transparency
  context.fillStyle = '#fff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(source, 0, 0, canvas.width, canvas.height)
  return canvas
}

/** The photo of a file, upright and not too large, as an address the page can show. */
export async function openPhoto(file: File): Promise<string> {
  check(file)
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new Error('Não foi possível abrir essa foto. Tente escolher outra.')
  }
  const scale = Math.min(1, WORKING_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = draw(bitmap, bitmap.width * scale, bitmap.height * scale)
  bitmap.close()
  return canvas.toDataURL('image/jpeg', 0.92)
}

/** What was framed, in the size a cover is kept: small on disk and still sharp. */
export function toCoverImage(framed: HTMLCanvasElement): CoverImage {
  const width = Math.min(COVER_WIDTH, framed.width)
  const cover = draw(framed, width, width / COVER_ASPECT)
  return { contentType: 'image/jpeg', data: cover.toDataURL('image/jpeg', 0.85).split(',')[1]! }
}
