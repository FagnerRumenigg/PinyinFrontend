import type { CoverImage } from '@/types/catalog'

/** What phones and computers usually save. iPhones use HEIC or HEIF. */
export const PHOTO_ACCEPT = 'image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif'

const PHOTO_TYPE = /^image\/(jpeg|png|webp|heic|heif)$/
// Some systems give no type to a HEIC file, only its name
const PHOTO_NAME = /\.(jpe?g|png|webp|heic|heif)$/i
const HEIC = /^image\/hei[cf]$|\.hei[cf]$/i
const MAXIMUM_BYTES = 20 * 1024 * 1024

// Enough to choose a framing without keeping a whole photo in memory
const WORKING_SIDE = 2000
// The AI service shrinks what is larger than this anyway, so sending more only costs time
const READING_SIDE = 1568
const COVER_WIDTH = 600
export const COVER_ASPECT = 2 / 3

/** Rejects, with a message for the person, a file that cannot be used. */
function check(file: File) {
  if (!PHOTO_TYPE.test(file.type) && !PHOTO_NAME.test(file.name)) {
    throw new Error('Use uma foto JPG, PNG, WebP, HEIC ou HEIF.')
  }
  if (file.size > MAXIMUM_BYTES) {
    throw new Error('A foto deve ter no máximo 20 MB.')
  }
}

async function decode(file: File): Promise<ImageBitmap> {
  if (!HEIC.test(file.type) && !HEIC.test(file.name)) {
    return createImageBitmap(file)
  }
  // The converter is big, so it is only loaded when a photo needs it
  const { heicTo } = await import('heic-to/csp')
  return heicTo({ blob: file, type: 'bitmap' })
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
  return openScaled(file, WORKING_SIDE, 0.92)
}

/** The photo of a book, in the size the AI service reads: it travels to the back-end as JPEG. */
export async function openPhotoForReading(file: File): Promise<CoverImage> {
  const address = await openScaled(file, READING_SIDE, 0.85)
  return { contentType: 'image/jpeg', data: address.split(',')[1]! }
}

async function openScaled(file: File, largestSide: number, quality: number): Promise<string> {
  check(file)
  let bitmap: ImageBitmap
  try {
    bitmap = await decode(file)
  } catch {
    throw new Error('Não foi possível abrir essa foto. Tente escolher outra.')
  }
  const scale = Math.min(1, largestSide / Math.max(bitmap.width, bitmap.height))
  const canvas = draw(bitmap, bitmap.width * scale, bitmap.height * scale)
  bitmap.close()
  return canvas.toDataURL('image/jpeg', quality)
}

/** What was framed, in the size a cover is kept: small on disk and still sharp. */
export function toCoverImage(framed: HTMLCanvasElement): CoverImage {
  const width = Math.min(COVER_WIDTH, framed.width)
  const cover = draw(framed, width, width / COVER_ASPECT)
  return { contentType: 'image/jpeg', data: cover.toDataURL('image/jpeg', 0.85).split(',')[1]! }
}
