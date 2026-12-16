import type {
  AuthorSummary,
  PersonSummary,
  RegistryEntries,
  RegistryKey,
  RegistryKind,
  SeriesSummary,
} from '@/types/registry'

import { copyCountLabel } from './collectionLabels'
import { seriesLabel, TYPE_LABELS } from './copyDetails'

export interface RegistryTab {
  kind: RegistryKind
  /** As it goes in the address */
  slug: string
  label: string
  /** What is listed, in the plural */
  noun: string
  emptyMessage: string
}

export const REGISTRY_TABS: RegistryTab[] = [
  {
    kind: 'series',
    slug: 'series',
    label: 'Séries',
    noun: 'séries',
    emptyMessage: 'Nenhuma série encontrada.',
  },
  {
    kind: 'authors',
    slug: 'autores',
    label: 'Autores',
    noun: 'autores',
    emptyMessage: 'Nenhum autor encontrado.',
  },
  {
    kind: 'people',
    slug: 'pessoas',
    label: 'Pessoas',
    noun: 'pessoas',
    emptyMessage: 'Nenhuma pessoa encontrada. Elas aparecem quando você empresta um livro.',
  },
]

function counted(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`
}

const DESCRIPTIONS: { [Kind in RegistryKind]: (entry: RegistryEntries[Kind]) => string } = {
  series: (series: SeriesSummary) =>
    [
      series.authors.join(', '),
      series.type && TYPE_LABELS[series.type],
      series.publisher,
      counted(series.volumes, 'volume', 'volumes'),
    ]
      .filter(Boolean)
      .join(' · '),
  authors: (author: AuthorSummary) => counted(author.books, 'livro', 'livros'),
  people: (person: PersonSummary) =>
    [
      counted(person.loans, 'empréstimo', 'empréstimos'),
      person.openLoans && counted(person.openLoans, 'em aberto', 'em aberto'),
    ]
      .filter(Boolean)
      .join(' · '),
}

/** The whole name of an entry, with the edition of a series. */
export function entryLabel({ name, editionName }: RegistryKey): string {
  return seriesLabel(name, editionName)
}

/** The line under the name of an entry. */
export function describeEntry<Kind extends RegistryKind>(
  kind: Kind,
  entry: RegistryEntries[Kind],
): string {
  return DESCRIPTIONS[kind](entry)
}

/** What deleting does, which is different for each kind. */
export function deletionWarning<Kind extends RegistryKind>(
  kind: Kind,
  entry: RegistryEntries[Kind],
): string {
  if (kind === 'series') {
    const { volumes } = entry as SeriesSummary
    return `Exclui de vez ${copyCountLabel(volumes)}, com capas e histórico de empréstimos. Não dá para desfazer.`
  }
  if (kind === 'authors') {
    return 'O nome sai dos livros, que continuam na biblioteca.'
  }
  return 'O histórico de empréstimos dessa pessoa é apagado. Não dá para desfazer.'
}

/** A person with a copy cannot be deleted. */
export function isDeletionBlocked(entry: object): boolean {
  return 'openLoans' in entry && (entry as PersonSummary).openLoans > 0
}
