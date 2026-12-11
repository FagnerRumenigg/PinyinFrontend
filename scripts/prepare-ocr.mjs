// Gathers what the reading of text in photos needs, in build/ocr: the recognition models and the
// runtime that runs them. The installer carries that folder as "ocr", and development uses it too.
import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const OCR = resolve('build/ocr')
const MODELS = join(OCR, 'models')
const RUNTIME_PLATFORM = 'win32/x64'

// PaddleOCR PP-OCRv6 (Apache-2.0), in the ONNX files that the RapidOCR project publishes. The
// small versions read Portuguese and English and weigh 31 MB together.
const SOURCE = 'https://www.modelscope.cn/models/RapidAI/RapidOCR/resolve/v3.10.0/onnx/PP-OCRv6'
const MODEL_FILES = [
  {
    name: 'detection.onnx',
    url: `${SOURCE}/det/PP-OCRv6_det_small.onnx`,
    sha256: '090f04abcd9d9a7498bc4ebf677e4cb9bdce1fe4197ddb7e529f1ef44e1ff94f',
  },
  {
    name: 'recognition.onnx',
    url: `${SOURCE}/rec/PP-OCRv6_rec_small.onnx`,
    sha256: '6f327246b50388f3c176ae304bd95767ea6dc0c9ae92153ef8cbe210b3c14884',
  },
]

const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex')

async function fetchModel({ name, url, sha256: expected }) {
  const file = join(MODELS, name)
  if (existsSync(file) && sha256(readFileSync(file)) === expected) {
    return
  }
  console.log(`Baixando ${name}`)
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`Não foi possível baixar ${url} (${response.status}).`)
  }
  const bytes = Buffer.from(await response.arrayBuffer())
  if (sha256(bytes) !== expected) {
    throw new Error(`O arquivo ${name} não confere com o SHA-256 esperado.`)
  }
  writeFileSync(file, bytes)
}

function readVarint(bytes, from) {
  let value = 0
  let shift = 0
  let position = from
  for (;;) {
    const byte = bytes[position++]
    value += (byte & 0x7f) * 2 ** shift
    if (byte < 0x80) {
      return [value, position]
    }
    shift += 7
  }
}

/** The fields of a protobuf message that carry bytes, by number. */
function lengthDelimitedFields(bytes) {
  const fields = []
  let position = 0
  while (position < bytes.length) {
    let tag
    ;[tag, position] = readVarint(bytes, position)
    const wireType = tag & 7
    if (wireType === 0) {
      ;[, position] = readVarint(bytes, position)
    } else if (wireType === 1) {
      position += 8
    } else if (wireType === 5) {
      position += 4
    } else if (wireType === 2) {
      let length
      ;[length, position] = readVarint(bytes, position)
      fields.push({ number: tag >> 3, bytes: bytes.subarray(position, position + length) })
      position += length
    } else {
      throw new Error('Arquivo ONNX inesperado.')
    }
  }
  return fields
}

/** The characters the recognizer knows are written inside its model, as the "character" entry. */
function writeDictionary() {
  const model = lengthDelimitedFields(readFileSync(join(MODELS, 'recognition.onnx')))
  const ONNX_METADATA = 14
  for (const { number, bytes } of model) {
    if (number !== ONNX_METADATA) {
      continue
    }
    const [key, value] = lengthDelimitedFields(bytes).map((field) => field.bytes.toString('utf8'))
    if (key === 'character') {
      writeFileSync(join(MODELS, 'dictionary.txt'), value)
      return
    }
  }
  throw new Error('O modelo de leitura não traz a lista de caracteres.')
}

/** Only the files that Windows needs: the GPU parts are left out because the reading is on the CPU. */
function copyRuntime() {
  const modules = resolve('node_modules')
  const target = join(OCR, 'node_modules')
  cpSync(
    join(modules, 'onnxruntime-common/dist/cjs'),
    join(target, 'onnxruntime-common/dist/cjs'),
    {
      recursive: true,
    },
  )
  cpSync(
    join(modules, 'onnxruntime-common/package.json'),
    join(target, 'onnxruntime-common/package.json'),
  )
  cpSync(join(modules, 'onnxruntime-node/dist'), join(target, 'onnxruntime-node/dist'), {
    recursive: true,
  })
  cpSync(
    join(modules, 'onnxruntime-node/package.json'),
    join(target, 'onnxruntime-node/package.json'),
  )
  const binary = `onnxruntime-node/bin/napi-v6/${RUNTIME_PLATFORM}`
  for (const file of ['onnxruntime.dll', 'onnxruntime_binding.node']) {
    mkdirSync(join(target, binary), { recursive: true })
    cpSync(join(modules, binary, file), join(target, binary, file))
  }
}

mkdirSync(MODELS, { recursive: true })
for (const model of MODEL_FILES) {
  await fetchModel(model)
}
writeDictionary()
copyRuntime()
console.log(`Leitura de texto pronta em ${OCR}`)
