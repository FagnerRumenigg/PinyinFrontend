export interface InvalidField {
  field: string
  message: string
}

/** Body that the back-end sends along with an error status. */
export interface ErrorResponse {
  message: string
  fields: InvalidField[]
}
