import { readonly, ref } from 'vue'

import { ApiError } from '@/api/ApiError'
import { listCopies } from '@/api/copiesApi'

const STORAGE_KEY = 'welcomeSeen'

const isOpen = ref(false)
/** False when asked to see the welcome again. */
const isFirstVisit = ref(false)

function hasBeenSeen(): boolean {
  return localStorage.getItem(STORAGE_KEY) !== null
}

function markAsSeen() {
  localStorage.setItem(STORAGE_KEY, 'true')
}

/** Shown by itself only once, to who opens an empty library. */
async function greetNewcomer() {
  if (hasBeenSeen()) {
    return
  }
  try {
    const { totalElements } = await listCopies()
    if (totalElements === 0) {
      isFirstVisit.value = true
      isOpen.value = true
    } else {
      markAsSeen()
    }
  } catch (error) {
    // Without an answer it is tried again the next time
    if (!(error instanceof ApiError)) {
      throw error
    }
  }
}

function open() {
  isFirstVisit.value = false
  isOpen.value = true
}

function close() {
  isOpen.value = false
  markAsSeen()
}

export function useWelcome() {
  return {
    isOpen: readonly(isOpen),
    isFirstVisit: readonly(isFirstVisit),
    greetNewcomer,
    open,
    close,
  }
}
