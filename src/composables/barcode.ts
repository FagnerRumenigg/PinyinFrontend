import { drawPhoto } from './photo'

// Books print their ISBN as an EAN-13 that starts with 978 or 979
const ISBN_BARCODE = /^97[89]\d{10}$/

let reader: ReturnType<typeof loadReader> | undefined

async function loadReader() {
  // Only loaded when asked for, and from the application itself: it must work offline
  const [{ prepareZXingModule, readBarcodes }, { default: address }] = await Promise.all([
    import('zxing-wasm/reader'),
    import('zxing-wasm/reader/zxing_reader.wasm?url&inline'),
  ])
  const bytes = Uint8Array.from(atob(address.split(',')[1]!), (char) => char.charCodeAt(0))
  prepareZXingModule({ overrides: { wasmBinary: bytes.buffer } })
  return readBarcodes
}

/** The ISBN of the barcode in a photo, or null when none could be read. */
export async function readIsbn(file: File): Promise<string | null> {
  const canvas = await drawPhoto(file)
  const image = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height)
  const readBarcodes = await (reader ??= loadReader())
  const codes = await readBarcodes(image, { formats: ['EAN13'] })
  return codes.map((code) => code.text).find((text) => ISBN_BARCODE.test(text)) ?? null
}
