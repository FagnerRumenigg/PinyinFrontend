import type { Worker } from 'tesseract.js'

import type { TextLine } from './coverTitle'

/** What a photo says: all of its text, and line by line to tell the big letters from the small. */
export interface PhotoText {
  text: string
  lines: TextLine[]
}

// The worker holds a lot of memory, so it is let go when the photos are done
const IDLE_MILLISECONDS = 30_000

// A reader that fails inside its worker never answers, so waiting for it must end
const START_LIMIT_MILLISECONDS = 120_000
// Photos with text take a second or two; a photo of nothing but texture can take half a minute
const READING_LIMIT_MILLISECONDS = 20_000

class TooSlow extends Error {}

let worker: Promise<Worker> | undefined
let release: ReturnType<typeof setTimeout> | undefined

function scriptAddress(source: string): string {
  // The core must be addressed by a name that ends in js
  return `${URL.createObjectURL(new Blob([source], { type: 'text/javascript' }))}#.js`
}

/**
 * The reader asks the network for its languages, and there is none to ask: the worker is made to
 * answer for them itself. (Handing the languages over directly is broken in this version.)
 */
function answeringLanguages(workerSource: string, languages: Record<string, string>): string {
  const base64 = Object.fromEntries(
    Object.entries(languages).map(([code, dataUrl]) => [code, dataUrl.split(',')[1]]),
  )
  return `{
    const languages = ${JSON.stringify(base64)};
    const ask = self.fetch.bind(self);
    self.fetch = (address, ...rest) => {
      const code = /\\/(\\w+)\\.traineddata/.exec(String(address))?.[1];
      return code && languages[code]
        ? Promise.resolve(new Response(Uint8Array.from(atob(languages[code]), (c) => c.charCodeAt(0))))
        : ask(address, ...rest);
    };
  }
  ${workerSource}`
}

async function createReader(): Promise<Worker> {
  // Only loaded when asked for, and from the application itself: it must work offline
  const [
    { createWorker },
    { default: workerSource },
    { default: coreSource },
    { default: portuguese },
    { default: english },
  ] = await Promise.all([
    import('tesseract.js'),
    import('tesseract.js/dist/worker.min.js?raw'),
    import('tesseract.js-core/tesseract-core-simd-lstm.wasm.js?raw'),
    import('@tesseract.js-data/por/4.0.0_best_int/por.traineddata.gz?url&inline'),
    import('@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz?url&inline'),
  ])
  const worker = answeringLanguages(workerSource, { por: portuguese, eng: english })
  return createWorker('por+eng', 1, {
    workerPath: scriptAddress(worker),
    workerBlobURL: false,
    corePath: scriptAddress(coreSource),
    langPath: 'https://languages.invalid',
    cacheMethod: 'none',
  })
}

function releaseWhenIdle() {
  clearTimeout(release)
  release = setTimeout(async () => {
    const idle = await worker
    worker = undefined
    await idle?.terminate()
  }, IDLE_MILLISECONDS)
}

function within<T>(promise: Promise<T>, milliseconds: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout>
  const expiry = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new TooSlow()), milliseconds)
  })
  return Promise.race([promise, expiry]).finally(() => clearTimeout(timer))
}

/** A reader that never started is let go, so that the next photo tries again. */
function giveUp(): never {
  worker = undefined
  return unavailable()
}

function unavailable(): never {
  throw new Error('Não foi possível ler o texto das fotos.')
}

/** The text of a photo, in Portuguese or English. */
export async function readText(photo: HTMLCanvasElement): Promise<PhotoText> {
  clearTimeout(release)
  const reader = await within((worker ??= createReader()), START_LIMIT_MILLISECONDS).catch(giveUp)
  try {
    const { data } = await within(
      reader.recognize(photo, {}, { text: true, blocks: true }),
      READING_LIMIT_MILLISECONDS,
    )
    const lines = (data.blocks ?? []).flatMap(({ paragraphs }) =>
      paragraphs.flatMap(({ lines }) =>
        lines.map(({ text, confidence, bbox }) => ({
          text: text.trim(),
          confidence,
          height: bbox.y1 - bbox.y0,
        })),
      ),
    )
    releaseWhenIdle()
    return { text: data.text, lines }
  } catch (error) {
    // The reader is stuck on this photo, so it is let go
    worker = undefined
    void reader.terminate()
    return error instanceof TooSlow ? { text: '', lines: [] } : unavailable()
  }
}
