import type { PhotoPixels } from '@/types/photoText'

/** A rectangle that may be turned: the center, the reading direction and the extent along both. */
export interface TextBox {
  centerX: number
  centerY: number
  /** Unit vector along the text; across the text it is perpendicular to it */
  directionX: number
  directionY: number
  alongStart: number
  alongEnd: number
  acrossStart: number
  acrossEnd: number
}

const CHANNELS = 4
const MINIMUM_PIXELS = 16
const MINIMUM_SCORE = 0.5
const MINIMUM_THICKNESS = 4
// How much the boxes grow, because the detector marks only the core of the letters
const UNCLIP_RATIO = 1.6

export function length(box: TextBox): number {
  return box.alongEnd - box.alongStart
}

export function thickness(box: TextBox): number {
  return box.acrossEnd - box.acrossStart
}

/** Groups of touching pixels whose probability is above the threshold. */
export function connectedGroups(
  probability: Float32Array,
  width: number,
  height: number,
  threshold: number,
): number[][] {
  const seen = new Uint8Array(width * height)
  const groups: number[][] = []
  const pending: number[] = []
  for (let start = 0; start < probability.length; start++) {
    if (probability[start]! <= threshold || seen[start]) {
      continue
    }
    const group: number[] = []
    seen[start] = 1
    pending.push(start)
    while (pending.length) {
      const pixel = pending.pop()!
      group.push(pixel)
      const x = pixel % width
      const y = (pixel - x) / width
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx
          const ny = y + dy
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) {
            continue
          }
          const next = ny * width + nx
          if (probability[next]! > threshold && !seen[next]) {
            seen[next] = 1
            pending.push(next)
          }
        }
      }
    }
    groups.push(group)
  }
  return groups
}

/** The smallest rectangle, turned to follow the main direction of the pixels, that holds them all. */
export function boxAround(pixels: number[], width: number): TextBox {
  let meanX = 0
  let meanY = 0
  for (const pixel of pixels) {
    meanX += pixel % width
    meanY += Math.floor(pixel / width)
  }
  meanX /= pixels.length
  meanY /= pixels.length
  let xx = 0
  let yy = 0
  let xy = 0
  for (const pixel of pixels) {
    const dx = (pixel % width) - meanX
    const dy = Math.floor(pixel / width) - meanY
    xx += dx * dx
    yy += dy * dy
    xy += dx * dy
  }
  const angle = 0.5 * Math.atan2(2 * xy, xx - yy)
  const directionX = Math.cos(angle)
  const directionY = Math.sin(angle)
  const box: TextBox = {
    centerX: meanX,
    centerY: meanY,
    directionX,
    directionY,
    alongStart: Infinity,
    alongEnd: -Infinity,
    acrossStart: Infinity,
    acrossEnd: -Infinity,
  }
  for (const pixel of pixels) {
    const dx = (pixel % width) - meanX
    const dy = Math.floor(pixel / width) - meanY
    const along = dx * directionX + dy * directionY
    const across = -dx * directionY + dy * directionX
    box.alongStart = Math.min(box.alongStart, along)
    box.alongEnd = Math.max(box.alongEnd, along + 1)
    box.acrossStart = Math.min(box.acrossStart, across)
    box.acrossEnd = Math.max(box.acrossEnd, across + 1)
  }
  return box
}

function grow(box: TextBox): TextBox {
  const margin =
    (length(box) * thickness(box) * UNCLIP_RATIO) / (2 * (length(box) + thickness(box)))
  return {
    ...box,
    alongStart: box.alongStart - margin,
    alongEnd: box.alongEnd + margin,
    acrossStart: box.acrossStart - margin,
    acrossEnd: box.acrossEnd + margin,
  }
}

/** Where there is text, from the detector's map of how likely each pixel is to belong to it. */
export function boxesOfText(probability: Float32Array, width: number, height: number): TextBox[] {
  const boxes: TextBox[] = []
  for (const group of connectedGroups(probability, width, height, 0.3)) {
    if (group.length < MINIMUM_PIXELS) {
      continue
    }
    const mean = group.reduce((sum, pixel) => sum + probability[pixel]!, 0) / group.length
    if (mean < MINIMUM_SCORE) {
      continue
    }
    const box = grow(boxAround(group, width))
    if (Math.min(length(box), thickness(box)) >= MINIMUM_THICKNESS) {
      boxes.push(box)
    }
  }
  return boxes
}

function sample(photo: PhotoPixels, x: number, y: number, channel: number): number {
  const x0 = Math.floor(x)
  const y0 = Math.floor(y)
  const fx = x - x0
  const fy = y - y0
  const at = (px: number, py: number) => {
    const column = Math.min(photo.width - 1, Math.max(0, px))
    const row = Math.min(photo.height - 1, Math.max(0, py))
    return photo.data[(row * photo.width + column) * CHANNELS + channel]!
  }
  return (
    at(x0, y0) * (1 - fx) * (1 - fy) +
    at(x0 + 1, y0) * fx * (1 - fy) +
    at(x0, y0 + 1) * (1 - fx) * fy +
    at(x0 + 1, y0 + 1) * fx * fy
  )
}

/**
 * The text of a box straightened out, as red, green and blue bytes, at the size given. Each pixel
 * is the average of a few points so that shrinking does not leave jagged letters.
 */
export function straightened(
  photo: PhotoPixels,
  box: TextBox,
  mapScaleX: number,
  mapScaleY: number,
  width: number,
  height: number,
  isUpsideDown: boolean,
): Uint8Array {
  const out = new Uint8Array(width * height * 3)
  const acrossDirectionX = -box.directionY
  const acrossDirectionY = box.directionX
  const alongSize = length(box)
  const acrossSize = thickness(box)
  const steps = Math.max(1, Math.min(4, Math.round((alongSize * mapScaleX) / width)))
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      for (let channel = 0; channel < 3; channel++) {
        let total = 0
        for (let sy = 0; sy < steps; sy++) {
          for (let sx = 0; sx < steps; sx++) {
            let fx = (x + (sx + 0.5) / steps) / width
            let fy = (y + (sy + 0.5) / steps) / height
            if (isUpsideDown) {
              fx = 1 - fx
              fy = 1 - fy
            }
            const along = box.alongStart + fx * alongSize
            const across = box.acrossStart + fy * acrossSize
            const mapX = box.centerX + along * box.directionX + across * acrossDirectionX
            const mapY = box.centerY + along * box.directionY + across * acrossDirectionY
            total += sample(photo, mapX * mapScaleX, mapY * mapScaleY, channel)
          }
        }
        out[(y * width + x) * 3 + channel] = total / (steps * steps)
      }
    }
  }
  return out
}
