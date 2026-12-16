/** The colors of the covers without a picture: the whole palette and the ones in use. */
export interface CoverTones {
  available: string[]
  selected: string[]
}

/** A tone the user made and kept. */
export interface CustomTone {
  id: number
  color: string
}

export interface CustomTonePage {
  items: CustomTone[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}
