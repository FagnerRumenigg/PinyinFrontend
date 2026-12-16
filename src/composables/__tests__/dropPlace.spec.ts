import { describe, expect, it } from 'vitest'

import { placeInColumn, placeInGrid } from '../dropPlace'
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

describe('movedTo', () => {
  const items = [{ id: 1 }, { id: 2 }, { id: 3 }]

  it('takes the item to the index', () => {
    expect(movedTo(items, 3, 0).map(({ id }) => id)).toEqual([3, 1, 2])
    expect(movedTo(items, 1, 2).map(({ id }) => id)).toEqual([2, 3, 1])
    expect(movedTo(items, 9, 0)).toBe(items)
  })
})
