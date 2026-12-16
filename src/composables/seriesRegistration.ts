import type { SeriesRegistration, SeriesRegistrationRequest } from '@/types/series'

import { toRequest, type CopyDraft } from './copyDraft'

/** The same limit of the back-end. */
export const MAXIMUM_VOLUMES = 200

/** The typed number of volumes; null when it is not a number the registration accepts. */
export function parseVolumes(typed: string): number | null {
  const volumes = Number(typed.trim())
  return Number.isInteger(volumes) && volumes >= 1 && volumes <= MAXIMUM_VOLUMES ? volumes : null
}

/** What every volume shares. What is of each copy, as the ISBN or the price, is informed later. */
export function toSeriesRequest(draft: CopyDraft, volumes: number): SeriesRegistrationRequest {
  const { title, series, type, authors, publisher, language, format, collectionIds } =
    toRequest(draft)
  return { title, series, type, authors, publisher, language, format, collectionIds, volumes }
}

/** What to tell the person after registering the volumes of a work. */
export function describeRegistration(name: string, result: SeriesRegistration): string {
  const { registered, skippedVolumes } = result
  if (registered === 0) {
    return `Nada foi cadastrado: você já tem ${describeVolumes(skippedVolumes)}.`
  }
  const added = registered === 1 ? 'volume' : 'volumes'
  const done = registered === 1 ? 'cadastrado' : 'cadastrados'
  const message = `${registered} ${added} de ${name} ${done}.`
  return skippedVolumes.length
    ? `${message} Você já tinha ${describeVolumes(skippedVolumes)}.`
    : message
}

/** Ordered numbers as a person says them: "o volume 2", "os volumes 1 a 3 e 5". */
function describeVolumes(volumes: number[]): string {
  const runs: [number, number][] = []
  for (const volume of volumes) {
    const run = runs[runs.length - 1]
    if (run && volume === run[1] + 1) {
      run[1] = volume
    } else {
      runs.push([volume, volume])
    }
  }
  const parts = runs.flatMap(([first, last]) => {
    if (last - first < 2) {
      return first === last ? [`${first}`] : [`${first}`, `${last}`]
    }
    return [`${first} a ${last}`]
  })
  const last = parts.pop()!
  const list = parts.length ? `${parts.join(', ')} e ${last}` : last
  return volumes.length === 1 ? `o volume ${list}` : `os volumes ${list}`
}
