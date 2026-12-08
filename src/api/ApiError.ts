import type { InvalidField } from '@/types/apiError'

/** A request that failed, with a message that can be shown to the user. */
export class ApiError extends Error {
  readonly fields: InvalidField[]

  /** The local service did not answer at all, as opposed to answering with an error. */
  readonly isUnavailable: boolean

  constructor(message: string, fields: InvalidField[] = [], isUnavailable = false) {
    super(message)
    this.isUnavailable = isUnavailable
    this.name = 'ApiError'
    this.fields = fields
  }
}
