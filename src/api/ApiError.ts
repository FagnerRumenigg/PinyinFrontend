import type { InvalidField } from '@/types/apiError'

/** A request that failed, with a message that can be shown to the user. */
export class ApiError extends Error {
  readonly fields: InvalidField[]

  constructor(message: string, fields: InvalidField[] = []) {
    super(message)
    this.name = 'ApiError'
    this.fields = fields
  }
}
