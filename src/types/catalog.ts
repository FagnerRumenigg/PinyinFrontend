export type CoverType = 'image/jpeg' | 'image/png' | 'image/webp'

/** The picture of a cover. It travels in Base64, which crosses the desktop bridge as text. */
export interface CoverImage {
  contentType: CoverType
  data: string
}

/** What was read from the photo of a book. */
export interface BookReadingFields {
  title: string | null
  authors: string[]
  publisher: string | null
  isbn: string | null
  volume: number | null
}

/** What was read from the photo of a book, with the editions the catalog knows for it. */
export interface BookPhotoReading extends BookReadingFields {
  editions: CatalogEdition[]
}

/** An edition as an external catalog knows it, to be reviewed before it is saved. */
export interface CatalogEdition {
  isbn: string
  title: string
  authors: string[]
  publisher: string | null
  cover: (CoverImage & { source: string }) | null
}
