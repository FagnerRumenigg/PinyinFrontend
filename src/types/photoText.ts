/** The pixels of a photo, four bytes each: red, green, blue and alpha. */
export interface PhotoPixels {
  width: number
  height: number
  data: Uint8Array
}

/** A piece of text found in a photo, with where it is and how sure the reader was. */
export interface RecognizedLine {
  text: string
  /** From 0 to 1 */
  score: number
  /** Center of the text, in pixels of the photo */
  x: number
  y: number
  /** Size along the reading direction and across it */
  length: number
  thickness: number
  /** True when the text runs up or down the photo, as on a book standing on a shelf */
  isVertical: boolean
}
