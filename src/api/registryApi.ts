import type {
  Rename,
  RegistryEntries,
  RegistryKind,
  RegistryPage,
  RegistrySearch,
  SeriesUpdate,
} from '@/types/registry'

import { backend } from './activeBackend'

export function listRegistry<Kind extends RegistryKind>(
  kind: Kind,
  search: RegistrySearch,
): Promise<RegistryPage<RegistryEntries[Kind]>> {
  return backend.listRegistry(kind, search)
}

/** A series takes more than a name. */
export function changeRegistryEntry(
  kind: RegistryKind,
  name: string,
  change: Rename | SeriesUpdate,
): Promise<void> {
  return backend.changeRegistryEntry(kind, name, change)
}

export function deleteRegistryEntry(kind: RegistryKind, name: string): Promise<void> {
  return backend.deleteRegistryEntry(kind, name)
}
