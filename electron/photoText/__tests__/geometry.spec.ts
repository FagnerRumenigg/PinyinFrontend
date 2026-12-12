import { describe, expect, it } from 'vitest'

import { boxAround, boxesOfText, connectedGroups, length, thickness } from '../geometry'

/** A map of probabilities with a block of ones. */
function map(width: number, height: number, blocks: [number, number, number, number][]) {
  const probability = new Float32Array(width * height)
  for (const [x0, y0, x1, y1] of blocks) {
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        probability[y * width + x] = 0.9
      }
    }
  }
  return probability
}

describe('geometry', () => {
  it('separates what does not touch', () => {
    const groups = connectedGroups(
      map(20, 10, [
        [1, 1, 5, 3],
        [10, 5, 15, 8],
      ]),
      20,
      10,
      0.3,
    )

    expect(groups.map((group) => group.length).sort((a, b) => a - b)).toEqual([8, 15])
  })

  it('follows the direction of a line of text', () => {
    const [group] = connectedGroups(map(60, 40, [[5, 10, 45, 18]]), 60, 40, 0.3)
    const box = boxAround(group!, 60)

    expect(Math.abs(box.directionX)).toBeCloseTo(1, 1)
    expect(length(box)).toBeCloseTo(40, 0)
    expect(thickness(box)).toBeCloseTo(8, 0)
  })

  it('reads the long side as the direction of text standing up', () => {
    const [group] = connectedGroups(map(40, 60, [[10, 5, 18, 45]]), 40, 60, 0.3)
    const box = boxAround(group!, 40)

    expect(Math.abs(box.directionY)).toBeCloseTo(1, 1)
    expect(length(box)).toBeGreaterThan(thickness(box) * 4)
  })

  it('makes the boxes of the text a little bigger and drops specks', () => {
    const boxes = boxesOfText(
      map(80, 40, [
        [10, 10, 60, 20],
        [70, 30, 72, 32],
      ]),
      80,
      40,
    )

    expect(boxes).toHaveLength(1)
    expect(length(boxes[0]!)).toBeGreaterThan(50)
    expect(thickness(boxes[0]!)).toBeGreaterThan(10)
  })
})
