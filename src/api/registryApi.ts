import type {
  Rename,
  RegistryEntries,
  RegistryKey,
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
  entry: RegistryKey,
  change: Rename | SeriesUpdate,
): Promise<void> {
  return backend.changeRegistryEntry(kind, entry, change)
}

export function deleteRegistryEntry(kind: RegistryKind, entry: RegistryKey): Promise<void> {
  return backend.deleteRegistryEntry(kind, entry)
}
