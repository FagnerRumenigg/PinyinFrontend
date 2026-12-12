import type { PhotoPixels, RecognizedLine } from '@/types/photoText'

/** The part of a worker thread that the reader uses. */
export interface TextWorker {
  on(event: 'message', listener: (message: WorkerAnswer) => void): unknown
  on(event: 'error', listener: (error: Error) => void): unknown
  on(event: 'exit', listener: () => void): unknown
  postMessage(request: { id: number; photo: PhotoPixels }): void
  terminate(): Promise<unknown>
}

type WorkerAnswer = { id: number; lines: RecognizedLine[] } | { id: number; error: string }

interface Waiting {
  resolve(lines: RecognizedLine[]): void
  reject(error: Error): void
  timer: ReturnType<typeof setTimeout>
}

const IDLE_MILLISECONDS = 30_000
// Photos with text take a few seconds; a photo of nothing but texture may take longer
const READING_LIMIT_MILLISECONDS = 90_000

/**
 * Reads text from photos in a thread of its own, started when needed and let go after a while,
 * because the models take a lot of memory.
 */
export class PhotoTextReader {
  private worker: TextWorker | null = null
  private readonly waiting = new Map<number, Waiting>()
  private lastId = 0
  private idleTimer: ReturnType<typeof setTimeout> | undefined

  constructor(private readonly startWorker: () => TextWorker) {}

  read(photo: PhotoPixels): Promise<RecognizedLine[]> {
    clearTimeout(this.idleTimer)
    const worker = (this.worker ??= this.start())
    const id = ++this.lastId
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.fail(new Error('A leitura da foto demorou demais.'))
      }, READING_LIMIT_MILLISECONDS)
      this.waiting.set(id, { resolve, reject, timer })
      worker.postMessage({ id, photo })
    })
  }

  /** Lets the thread go, for when the application closes. */
  async stop() {
    clearTimeout(this.idleTimer)
    await this.release()
  }

  private start(): TextWorker {
    const worker = this.startWorker()
    worker.on('message', (answer) => this.answer(answer))
    worker.on('error', (error) => this.fail(error))
    worker.on('exit', () => this.fail(new Error('O leitor de texto parou.')))
    return worker
  }

  private answer(answer: WorkerAnswer) {
    const waiting = this.waiting.get(answer.id)
    if (!waiting) {
      return
    }
    clearTimeout(waiting.timer)
    this.waiting.delete(answer.id)
    if ('error' in answer) {
      waiting.reject(new Error(answer.error))
    } else {
      waiting.resolve(answer.lines)
    }
    if (this.waiting.size === 0) {
      this.idleTimer = setTimeout(() => void this.release(), IDLE_MILLISECONDS)
    }
  }

  /** A thread that failed is dropped, so that the next photo starts a fresh one. */
  private fail(error: Error) {
    for (const { reject, timer } of this.waiting.values()) {
      clearTimeout(timer)
      reject(error)
    }
    this.waiting.clear()
    void this.release()
  }

  private async release() {
    const worker = this.worker
    this.worker = null
    await worker?.terminate()
  }
}
