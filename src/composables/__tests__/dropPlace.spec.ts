import { describe, expect, it } from 'vitest'

import { placeInColumn, placeInGrid, placeInPiles } from '../dropPlace'
import { movedTo } from '../reorder'

/** Elements that stand where the rectangles say, since there is no layout in the tests. */
function container(rectangles: [left: number, top: number][]) {
  const element = document.createElement('ul')
  rectangles.forEach(([left, top], index) => {
    const item = document.createElement('li')
    item.dataset.copyId = String(index + 1)
    item.getBoundingClientRect = () => new DOMRect(left, top, 100, 150)
    element.append(item)
  })
  return element
}

describe('placeInGrid', () => {
  // Two books in the first line and one in the second
  const grid = container([
    [0, 0],
    [100, 0],
    [0, 200],
  ])

  it('reads line by line', () => {
    expect(placeInGrid(grid, 10, 75, 99)).toBe(0)
    expect(placeInGrid(grid, 120, 75, 99)).toBe(1)
    expect(placeInGrid(grid, 300, 75, 99)).toBe(2)
    expect(placeInGrid(grid, 10, 250, 99)).toBe(2)
    expect(placeInGrid(grid, 300, 250, 99)).toBe(3)
  })

  it('does not count the book that is being dragged', () => {
    expect(placeInGrid(grid, 120, 75, 1)).toBe(0)
  })
})

describe('placeInColumn', () => {
  it('looks only at the height', () => {
    const column = container([
      [0, 0],
      [0, 200],
    ])

    expect(placeInColumn(column, 0, 10, 99)).toBe(0)
    expect(placeInColumn(column, 0, 100, 99)).toBe(1)
    expect(placeInColumn(column, 0, 400, 99)).toBe(2)
  })
})

describe('placeInPiles', () => {
  /** One pile of two columns side by side: books 1 and 2 on the left, 3 and 4 on the right */
  function pile() {
    const tray = document.createElement('div')
    const element = document.createElement('div')
    element.dataset.pile = '0'
    element.getBoundingClientRect = () => new DOMRect(0, 0, 300, 400)
    const columns = [
      { left: 0, ids: [1, 2] },
      { left: 200, ids: [3, 4] },
    ]
    for (const { left, ids } of columns) {
      const column = document.createElement('ul')
      column.dataset.column = ''
      column.getBoundingClientRect = () => new DOMRect(left, 0, 100, 400)
      ids.forEach((id, row) => {
        const book = document.createElement('li')
        book.dataset.copyId = String(id)
        book.getBoundingClientRect = () => new DOMRect(left, row * 100, 100, 100)
        column.append(book)
      })
      element.append(column)
    }
    tray.append(element)
    return tray
  }

  it('reads the pile from the left column to the right one', () => {
    expect(placeInPiles(pile(), 50, 10, 99)).toEqual({ pile: 0, index: 0 })
    expect(placeInPiles(pile(), 50, 150, 99)).toEqual({ pile: 0, index: 1 })
    expect(placeInPiles(pile(), 250, 10, 99)).toEqual({ pile: 0, index: 2 })
    expect(placeInPiles(pile(), 250, 120, 99)).toEqual({ pile: 0, index: 3 })
    expect(placeInPiles(pile(), 250, 390, 99)).toEqual({ pile: 0, index: 4 })
  })

  it('does not count the book that is being dragged', () => {
    expect(placeInPiles(pile(), 250, 10, 1)).toEqual({ pile: 0, index: 1 })
  })
})

describe('movedTo', () => {
  const items = [{ id: 1 }, { id: 2 }, { id: 3 }]

  it('takes the item to the index', () => {
    expect(movedTo(items, 3, 0).map(({ id }) => id)).toEqual([3, 1, 2])
    expect(movedTo(items, 1, 2).map(({ id }) => id)).toEqual([2, 3, 1])
    expect(movedTo(items, 9, 0)).toBe(items)
  })
})
