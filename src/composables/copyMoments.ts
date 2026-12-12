export type CopyMoment = 'arrived' | 'lent'

const pending = new Map<number, CopyMoment>()

/** Something that just happened to a copy, to be shown the next time it appears. */
export function rememberMoment(copyId: number, moment: CopyMoment) {
  pending.set(copyId, moment)
}

/** A copy the moment is still to be shown for, without using it up. */
export function pendingCopy(moment: CopyMoment): number | null {
  return [...pending].find(([, waiting]) => waiting === moment)?.[0] ?? null
}

/** True only once, for whoever shows it first. */
export function takeMoment(copyId: number, moment: CopyMoment): boolean {
  if (pending.get(copyId) !== moment) {
    return false
  }
  pending.delete(copyId)
  return true
}
