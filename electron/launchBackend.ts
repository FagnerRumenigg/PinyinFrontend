import { spawn, type ChildProcess } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { closeSync, mkdirSync, openSync } from 'node:fs'
import { createServer, type AddressInfo } from 'node:net'
import { join } from 'node:path'
import { setTimeout as pause } from 'node:timers/promises'

import type { Backend } from '@/api/Backend'
import { createHttpBackend } from '@/api/httpBackend'
import { createHttpClient } from '@/api/httpClient'

import type { ServiceProcess } from './localService'

const LOOPBACK = '127.0.0.1'
const STARTUP_TIMEOUT_MS = 60_000
const RETRY_INTERVAL_MS = 300

export interface BackendFiles {
  java: string
  jar: string
  /** Where the database and the log are kept */
  dataDirectory: string
}

/** Starts the back-end on a free port, with a token that exists only while it runs. */
export function launchBackend(files: BackendFiles): ServiceProcess {
  let child: ChildProcess | undefined
  let isOver = false

  async function start(): Promise<Backend> {
    const port = await freePort()
    if (isOver) {
      throw new Error('Stopped before starting')
    }
    const token = randomBytes(32).toString('hex')
    child = run(files, port, token)
    child.once('exit', () => (isOver = true))
    child.once('error', () => (isOver = true))

    const http = createHttpClient(`http://${LOOPBACK}:${port}`, {
      Authorization: `Bearer ${token}`,
    })
    const backend = createHttpBackend(http)
    await untilItAnswers(backend, () => isOver)
    return backend
  }

  return {
    ready: start(),
    hasExited: () => isOver,
    stop() {
      isOver = true
      return end(child)
    },
  }
}

function end(child: ChildProcess | undefined): Promise<void> {
  const isGone = !child?.pid || child.exitCode !== null || child.signalCode !== null
  if (isGone) {
    return Promise.resolve()
  }
  return new Promise((resolve) => {
    child.once('exit', () => resolve())
    child.kill()
  })
}

function run({ java, jar, dataDirectory }: BackendFiles, port: number, token: string) {
  const logs = join(dataDirectory, 'logs')
  mkdirSync(logs, { recursive: true })
  const log = openSync(join(logs, 'backend.log'), 'w')
  try {
    // The SQLite driver loads a native library
    return spawn(java, ['--enable-native-access=ALL-UNNAMED', '-jar', jar], {
      cwd: dataDirectory,
      env: {
        ...process.env,
        PINYIN_DATABASE: join(dataDirectory, 'pinyin.db'),
        SERVER_PORT: String(port),
        PINYIN_API_TOKEN: token,
      },
      stdio: ['ignore', log, log],
      windowsHide: true,
    })
  } finally {
    closeSync(log)
  }
}

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer()
    server.once('error', reject)
    server.listen(0, LOOPBACK, () => {
      const { port } = server.address() as AddressInfo
      server.close(() => resolve(port))
    })
  })
}

/** The back-end only listens after the database is migrated, so an answer means ready. */
async function untilItAnswers(backend: Backend, hasGivenUp: () => boolean) {
  const deadline = Date.now() + STARTUP_TIMEOUT_MS
  for (;;) {
    try {
      return await backend.checkService()
    } catch (error) {
      if (hasGivenUp() || Date.now() > deadline) {
        throw error
      }
      await pause(RETRY_INTERVAL_MS)
    }
  }
}
