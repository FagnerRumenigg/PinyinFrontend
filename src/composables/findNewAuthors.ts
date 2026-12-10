import { suggestValues } from '@/api/suggestionsApi'

import { splitAuthors, typedAuthor } from './copyDraft'

/** Suggestions for the name being written; someone already in the field is not suggested again. */
export async function findNewAuthors(field: string, query: string): Promise<string[]> {
  const chosen = splitAuthors(typedAuthor(field).kept)
  const found = await suggestValues('AUTHOR', query)
  return found.filter((author) => !chosen.includes(author))
}
