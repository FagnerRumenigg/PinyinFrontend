import { ref, shallowRef } from 'vue'

import { getShelf, listShelves, SHELF_PAGE_SIZE } from '@/api/shelvesApi'
import type { Shelf, ShelfDetail, ShelfPage } from '@/types/shelf'

import { attempt } from './attempt'

/**
 * The shelves of the furniture, in order of name: their names come a page at a time, and the books
 * of a shelf are only asked for when it is on the screen.
 */
export function useShelfSlides() {
  /** One place for each shelf, null while its page was not asked for; null before the first page */
  const shelves = shallowRef<(Shelf | null)[] | null>(null)
  const opened = shallowRef<ReadonlyMap<number, ShelfDetail>>(new Map())
  const errorMessage = ref<string | null>(null)
  const opening = new Set<number>()

  const pageOf = (index: number) => Math.floor(Math.max(index, 0) / SHELF_PAGE_SIZE)

  /** The places of every shelf, with the ones of this page filled in. */
  function filled(places: (Shelf | null)[] | null, page: ShelfPage, number: number) {
    const all = Array.from({ length: page.totalElements }, (_, index) => places?.[index] ?? null)
    page.items.forEach((shelf, index) => (all[number * SHELF_PAGE_SIZE + index] = shelf))
    return all
  }

  async function loadPage(number: number) {
    shelves.value = filled(shelves.value, await listShelves(number), number)
  }

  function keep(shelf: ShelfDetail) {
    opened.value = new Map(opened.value).set(shelf.id, shelf)
  }

  const start = () => attempt(errorMessage, () => loadPage(0))

  /** Brings the books of the shelf of this place, if there is one and they are not here yet. */
  async function open(index: number) {
    if (index < 0 || index >= (shelves.value?.length ?? 0) || opening.has(index)) {
      return
    }
    opening.add(index)
    await attempt(errorMessage, async () => {
      if (!shelves.value?.[index]) {
        await loadPage(pageOf(index))
      }
      const id = shelves.value?.[index]?.id
      if (id !== undefined && !opened.value.has(id)) {
        keep(await getShelf(id))
      }
    })
    opening.delete(index)
  }

  /** The place of a shelf, or -1: the pages of names are asked for until it shows up. */
  async function find(id: number): Promise<number> {
    const place = () => shelves.value?.findIndex((shelf) => shelf?.id === id) ?? -1
    const pages = Math.ceil((shelves.value?.length ?? 0) / SHELF_PAGE_SIZE)
    for (let number = 1; place() < 0 && number < pages; number += 1) {
      await attempt(errorMessage, () => loadPage(number))
    }
    return place()
  }

  /** Asks again for everything after a change, keeping the screen until the answer arrives. */
  const reload = (index: number) =>
    attempt(errorMessage, async () => {
      let number = pageOf(index)
      let page = await listShelves(number)
      if (!page.items.length && number > 0) {
        number = 0
        page = await listShelves(number)
      }
      const places = filled(null, page, number)
      const id = places[index]?.id
      const shelf = id === undefined ? null : await getShelf(id)
      shelves.value = places
      opened.value = new Map(shelf ? [[shelf.id, shelf]] : [])
    })

  /** A shelf that came back changed. */
  function replace(changed: ShelfDetail) {
    keep(changed)
    shelves.value =
      shelves.value?.map((shelf) =>
        shelf?.id === changed.id ? { ...shelf, name: changed.name } : shelf,
      ) ?? null
  }

  return { shelves, opened, errorMessage, start, open, find, reload, replace }
}
