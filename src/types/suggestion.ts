/** The fields of a copy whose saved values can be suggested. */
export const SUGGESTION_FIELDS = ['PUBLISHER', 'EDITION_NAME', 'AUTHOR', 'PURCHASE_PLACE'] as const

export type SuggestionField = (typeof SUGGESTION_FIELDS)[number]
