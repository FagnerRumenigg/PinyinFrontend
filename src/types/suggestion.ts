/** The fields of a copy whose saved values can be suggested. */
export const SUGGESTION_FIELDS = ['PUBLISHER', 'LANGUAGE', 'FORMAT', 'AUTHOR', 'LOCATION'] as const

export type SuggestionField = (typeof SUGGESTION_FIELDS)[number]
