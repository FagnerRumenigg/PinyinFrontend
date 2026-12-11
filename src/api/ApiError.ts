import type { InvalidField } from '@/types/apiError'

/** A request that failed, with a message that can be shown to the user. */
export class ApiError extends Error {
  readonly fields: InvalidField[]

  /** The local service did not answer at all, as opposed to answering with an error. */
  readonly isUnavailable: boolean

  /** The HTTP status, when the answer came straight from the local service. */
  readonly status?: number

  constructor(
    message: string,
    fields: InvalidField[] = [],
    isUnavailable = false,
    status?: number,
  ) {
    super(message)
    this.status = status
    this.isUnavailable = isUnavailable
    this.name = 'ApiError'
    this.fields = fields
  }
}
