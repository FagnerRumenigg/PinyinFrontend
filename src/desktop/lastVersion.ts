const STORAGE_KEY = 'lastVersion'

/** Records the running version and returns the one that ran before, if known. */
export function rememberVersion(version: string): string | null {
  const previous = localStorage.getItem(STORAGE_KEY)
  localStorage.setItem(STORAGE_KEY, version)
  return previous
}
