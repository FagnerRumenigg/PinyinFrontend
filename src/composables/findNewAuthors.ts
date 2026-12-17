import { suggestValues } from '@/api/suggestionsApi'

/** Suggestions for the name being written; someone already chosen is not suggested again. */
export async function findNewAuthors(chosen: string[], query: string): Promise<string[]> {
  const found = await suggestValues('AUTHOR', query)
  return found.filter((author) => !chosen.includes(author))
}
