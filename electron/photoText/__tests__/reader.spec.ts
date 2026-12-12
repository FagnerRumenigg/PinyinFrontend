import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { PhotoPixels, RecognizedLine } from '@/types/photoText'

import { PhotoTextReader, type TextWorker } from '../reader'

const photo: PhotoPixels = { width: 1, height: 1, data: new Uint8Array(4) }
const LINE: RecognizedLine = {
  text: 'Friday',
  score: 0.99,
  x: 1,
  y: 1,
  length: 10,
  thickness: 5,
  isVertical: false,
}

class FakeWorker implements TextWorker {
  readonly requests: { id: number }[] = []
  terminated = false
  private readonly listeners: Record<string, (value: never) => void> = {}

  on(event: string, listener: (value: never) => void) {
    this.listeners[event] = listener
  }

  postMessage(request: { id: number; photo: PhotoPixels }) {
    this.requests.push(request)
  }

  async terminate() {
    this.terminated = true
  }

  emit(event: 'message' | 'error' | 'exit', value?: unknown) {
    this.listeners[event]!(value as never)
  }
}

describe('PhotoTextReader', () => {
  let workers: FakeWorker[]
  let reader: PhotoTextReader

  beforeEach(() => {
    vi.useFakeTimers()
    workers = []
    reader = new PhotoTextReader(() => {
      const worker = new FakeWorker()
      workers.push(worker)
      return worker
    })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('gives back the lines the thread found', async () => {
    const reading = reader.read(photo)
    workers[0]!.emit('message', { id: workers[0]!.requests[0]!.id, lines: [LINE] })

    await expect(reading).resolves.toEqual([LINE])
  })

  it('starts the thread once, for all the photos', async () => {
    const first = reader.read(photo)
    const second = reader.read(photo)
    for (const { id } of workers[0]!.requests) {
      workers[0]!.emit('message', { id, lines: [] })
    }
    await Promise.all([first, second])

    expect(workers).toHaveLength(1)
  })

  it('fails with what the thread said when it could not read', async () => {
    const reading = reader.read(photo)
    workers[0]!.emit('message', { id: workers[0]!.requests[0]!.id, error: 'sem memória' })

    await expect(reading).rejects.toThrow('sem memória')
  })

  it('drops a thread that failed, so that the next photo starts another', async () => {
    const reading = reader.read(photo)
    workers[0]!.emit('error', new Error('quebrou'))
    await expect(reading).rejects.toThrow('quebrou')

    void reader.read(photo)

    expect(workers[0]!.terminated).toBe(true)
    expect(workers).toHaveLength(2)
  })

  it('gives up on a photo that takes too long', async () => {
    const reading = reader.read(photo).catch((error: Error) => error.message)

    await vi.advanceTimersByTimeAsync(90_000)

    await expect(reading).resolves.toContain('demorou demais')
    expect(workers[0]!.terminated).toBe(true)
  })

  it('lets the thread go when it has been idle for a while', async () => {
    const reading = reader.read(photo)
    workers[0]!.emit('message', { id: workers[0]!.requests[0]!.id, lines: [] })
    await reading

    await vi.advanceTimersByTimeAsync(30_000)

    expect(workers[0]!.terminated).toBe(true)
  })
})
