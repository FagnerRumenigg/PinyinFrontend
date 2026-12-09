import type { RouteLocationRaw } from 'vue-router'

/** One collection, with its search and page in the address, so that going back works. */
export function collectionLocation(id: number, term = '', page = 1): RouteLocationRaw {
  return {
    name: 'collection',
    params: { id },
    query: {
      ...(term.trim() && { busca: term }),
      ...(page > 1 && { pagina: String(page) }),
    },
  }
}
