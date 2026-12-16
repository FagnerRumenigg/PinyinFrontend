import { computed, ref, shallowRef } from 'vue'

import { ApiError } from '@/api/ApiError'
import { searchSeries } from '@/api/seriesApi'
import type { Series } from '@/types/series'

import { fillFromSeries, type CopyDraft } from './copyDraft'

/**
 * Suggests the saved series and, when one is chosen, fills in what its volumes share. The
 * suggestions are only a help: if they cannot be loaded, the field remains a plain text one.
 */
export function useSeriesAutofill(draft: () => CopyDraft) {
  const suggestions = shallowRef<Series[]>([])
  const notice = ref<string | null>(null)
  let latestRequest = 0
  let pending = Promise.resolve()

  // Once the field holds a saved name the choice is made, and the browser must close the list
  const options = computed(() => {
    const isChosen = suggestions.value.some((series) => series.name === draft().series)
    // Each edition is suggested apart, but the name is written once
    const names = new Set(suggestions.value.map((series) => series.name))
    return isChosen ? [] : [...names]
  })

  function suggest() {
    pending = load(draft().series)
    return pending
  }

  async function load(query: string) {
    const request = ++latestRequest
    let found: Series[] = []
    try {
      found = await searchSeries(query)
    } catch (error) {
      if (!(error instanceof ApiError)) {
        throw error
      }
    }
    if (request === latestRequest) {
      suggestions.value = found
    }
  }

  /** Called when the user finishes the field; returns whether something was filled. */
  async function applyChosen(): Promise<boolean> {
    notice.value = null
    await pending
    const typed = comparable(draft().series)
    const named = suggestions.value.filter((series) => comparable(series.name) === typed)
    const chosen = ofTypedEdition(named)
    if (!chosen) {
      return false
    }
    // The saved spelling keeps the volumes together on the shelf
    draft().series = chosen.name
    const filled = fillFromSeries(draft(), chosen)
    if (filled.length === 0) {
      return false
    }
    notice.value = `Preenchido a partir de ${chosen.name}: ${filled.join(', ')}.`
    return true
  }

  /** The one of the edition typed or, without it, of the common one. */
  function ofTypedEdition(named: Series[]): Series | undefined {
    const edition = comparable(draft().editionName)
    return (
      named.find((series) => comparable(series.editionName ?? '') === edition) ??
      named.find((series) => !series.editionName) ??
      named[0]
    )
  }

  return { options, notice, suggest, applyChosen }
}

function comparable(text: string): string {
  return text.trim().normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}
