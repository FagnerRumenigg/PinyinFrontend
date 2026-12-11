// The thread that reads text from photos: it holds the models, and the main process asks it.
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { parentPort, workerData } from 'node:worker_threads'

import type { PhotoPixels } from '@/types/photoText'

import { type Model, TextEngine } from './photoText/engine'

interface Runtime {
  InferenceSession: {
    create(path: string): Promise<{
      inputNames: string[]
      outputNames: string[]
      run(
        feeds: Record<string, unknown>,
      ): Promise<Record<string, { data: Float32Array; dims: number[] }>>
    }>
  }
  Tensor: new (type: 'float32', data: Float32Array, dimensions: number[]) => unknown
}

const directory: string = workerData.ocrDirectory
// The runtime is not part of this file: it is a native library that comes in its own folder
const runtime = createRequire(join(directory, 'index.js'))('onnxruntime-node') as Runtime

async function loadModel(file: string): Promise<Model> {
  const session = await runtime.InferenceSession.create(join(directory, 'models', file))
  return {
    async run(input, dimensions) {
      const outputs = await session.run({
        [session.inputNames[0]!]: new runtime.Tensor('float32', input, dimensions),
      })
      const output = outputs[session.outputNames[0]!]!
      return { data: output.data, dimensions: [...output.dims] }
    },
  }
}

function loadCharacters(): string[] {
  const listed = readFileSync(join(directory, 'models', 'dictionary.txt'), 'utf8').split('\n')
  // "No character" comes first and the space last, as the recognizer was trained
  return ['', ...listed.slice(0, 18708), ' ']
}

const engine = Promise.all([loadModel('detection.onnx'), loadModel('recognition.onnx')]).then(
  ([detector, recognizer]) => new TextEngine(detector, recognizer, loadCharacters()),
)

parentPort!.on('message', async ({ id, photo }: { id: number; photo: PhotoPixels }) => {
  try {
    parentPort!.postMessage({ id, lines: await (await engine).read(photo) })
  } catch (error) {
    parentPort!.postMessage({ id, error: (error as Error).message })
  }
})
