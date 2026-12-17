import type { DesiredEdition, Wish, WishRequest } from '@/types/wish'

/** The form of a wish as the user types it. */
export interface WishDraft {
  title: string
  authors: string[]
  desiredEdition: DesiredEdition | ''
  link: string
  note: string
}

export function emptyWishDraft(): WishDraft {
  return { title: '', authors: [], desiredEdition: '', link: '', note: '' }
}

export function toWishDraft(wish: Wish): WishDraft {
  return {
    title: wish.title,
    authors: [...wish.authors],
    desiredEdition: wish.desiredEdition ?? '',
    link: wish.link ?? '',
    note: wish.note ?? '',
  }
}

export function toWishRequest(draft: WishDraft): WishRequest {
  return {
    title: draft.title.trim(),
    authors: [...draft.authors],
    desiredEdition: draft.desiredEdition || null,
    link: draft.link.trim() || null,
    note: draft.note.trim() || null,
  }
}
