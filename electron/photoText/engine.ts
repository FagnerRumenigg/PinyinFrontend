import type { PhotoPixels, RecognizedLine } from '@/types/photoText'

import { boxesOfText, length, straightened, thickness } from './geometry'

/** A model that takes numbers in and gives numbers out, as onnxruntime does. */
export interface Model {
  run(
    input: Float32Array,
    dimensions: number[],
  ): Promise<{ data: Float32Array; dimensions: number[] }>
}

const CHANNELS = 4
const MAXIMUM_SIDE = 2000
const MODEL_STEP = 32
// The detector was trained with these averages and spreads, on blue, green and red in this order
const DETECTION_MEAN = [0.485, 0.456, 0.406]
const DETECTION_DEVIATION = [0.229, 0.224, 0.225]
const LINE_HEIGHT = 48
const MINIMUM_LINE_WIDTH = 8
const MAXIMUM_LINE_WIDTH = 2000

function nearestMultiple(value: number): number {
  return Math.max(MODEL_STEP, Math.round(value / MODEL_STEP) * MODEL_STEP)
}

/** The photo as the detector wants it: its sides multiples of 32, one plane per color. */
function detectionInput(photo: PhotoPixels, width: number, height: number): Float32Array {
  const plane = width * height
  const input = new Float32Array(3 * plane)
  const scaleX = photo.width / width
  const scaleY = photo.height / height
  for (let y = 0; y < height; y++) {
    const row = Math.min(photo.height - 1, Math.floor((y + 0.5) * scaleY))
    for (let x = 0; x < width; x++) {
      const column = Math.min(photo.width - 1, Math.floor((x + 0.5) * scaleX))
      const pixel = (row * photo.width + column) * CHANNELS
      for (let channel = 0; channel < 3; channel++) {
        const value = photo.data[pixel + 2 - channel]! / 255
        input[channel * plane + y * width + x] =
          (value - DETECTION_MEAN[channel]!) / DETECTION_DEVIATION[channel]!
      }
    }
  }
  return input
}

/** A line of text as the recognizer wants it: blue, green and red between -1 and 1. */
function lineInput(rgb: Uint8Array, width: number): Float32Array {
  const plane = width * LINE_HEIGHT
  const input = new Float32Array(3 * plane)
  for (let pixel = 0; pixel < plane; pixel++) {
    for (let channel = 0; channel < 3; channel++) {
      input[channel * plane + pixel] = (rgb[pixel * 3 + 2 - channel]! / 255 - 0.5) / 0.5
    }
  }
  return input
}

/** Reads the characters from what the recognizer answered, one guess per slice of the line. */
export function decodeCharacters(
  probabilities: Float32Array,
  slices: number,
  classes: number,
  characters: readonly string[],
): { text: string; score: number } {
  let text = ''
  let total = 0
  let count = 0
  let previous = -1
  for (let slice = 0; slice < slices; slice++) {
    let best = 0
    let bestValue = -Infinity
    for (let candidate = 0; candidate < classes; candidate++) {
      const value = probabilities[slice * classes + candidate]!
      if (value > bestValue) {
        bestValue = value
        best = candidate
      }
    }
    // Zero means "no character here", and a character repeated in a row is a single one
    if (best !== 0 && best !== previous) {
      text += characters[best] ?? ''
      total += bestValue
      count++
    }
    previous = best
  }
  return { text, score: count ? total / count : 0 }
}

/** Finds the pieces of text in a photo and reads them. */
export class TextEngine {
  constructor(
    private readonly detector: Model,
    private readonly recognizer: Model,
    /** Index 0 is "no character"; the last one is the space */
    private readonly characters: readonly string[],
  ) {}

  async read(photo: PhotoPixels): Promise<RecognizedLine[]> {
    const shrink = Math.min(1, MAXIMUM_SIDE / Math.max(photo.width, photo.height))
    const mapWidth = nearestMultiple(photo.width * shrink)
    const mapHeight = nearestMultiple(photo.height * shrink)
    const { data: probability } = await this.detector.run(
      detectionInput(photo, mapWidth, mapHeight),
      [1, 3, mapHeight, mapWidth],
    )
    const scaleX = photo.width / mapWidth
    const scaleY = photo.height / mapHeight
    const lines: RecognizedLine[] = []
    for (const box of boxesOfText(probability, mapWidth, mapHeight)) {
      const width = Math.round(
        Math.min(
          MAXIMUM_LINE_WIDTH,
          Math.max(MINIMUM_LINE_WIDTH, (LINE_HEIGHT * length(box)) / thickness(box)),
        ),
      )
      // Upside down or not is decided by which reading the recognizer is surer of
      const [straight, flipped] = await Promise.all(
        [false, true].map((isUpsideDown) =>
          this.recognize(
            straightened(photo, box, scaleX, scaleY, width, LINE_HEIGHT, isUpsideDown),
            width,
          ),
        ),
      )
      const best = flipped!.score > straight!.score ? flipped! : straight!
      lines.push({
        text: best.text,
        score: best.score,
        x: Math.round(box.centerX * scaleX),
        y: Math.round(box.centerY * scaleY),
        length: Math.round(length(box) * scaleX),
        thickness: Math.round(thickness(box) * scaleY),
        isVertical: Math.abs(box.directionY) > Math.abs(box.directionX),
      })
    }
    return lines
  }

  private async recognize(rgb: Uint8Array, width: number) {
    const { data, dimensions } = await this.recognizer.run(lineInput(rgb, width), [
      1,
      3,
      LINE_HEIGHT,
      width,
    ])
    return decodeCharacters(data, dimensions[1]!, dimensions[2]!, this.characters)
  }
}
