export type CopyMoment = 'arrived' | 'lent'

const pending = new Map<number, CopyMoment>()

/** Something that just happened to a copy, to be shown the next time it appears. */
export function rememberMoment(copyId: number, moment: CopyMoment) {
  pending.set(copyId, moment)
}

/** True only once, for whoever shows it first. */
export function takeMoment(copyId: number, moment: CopyMoment): boolean {
  if (pending.get(copyId) !== moment) {
    return false
  }
  pending.delete(copyId)
  return true
}
