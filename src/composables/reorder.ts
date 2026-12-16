/** A new list with the item of that id taken to the index. */
export function movedTo<Item extends { id: number }>(
  items: Item[],
  id: number,
  index: number,
): Item[] {
  const moved = items.find((item) => item.id === id)
  if (!moved) {
    return items
  }
  const others = items.filter((item) => item !== moved)
  return [...others.slice(0, index), moved, ...others.slice(index)]
}
