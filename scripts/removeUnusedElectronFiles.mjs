// Runs after electron-builder assembles the application, before the installer is made.
import { rmSync } from 'node:fs'
import { join } from 'node:path'

// The DirectX shader compiler only serves WebGPU, which the application does not use
const UNUSED = ['dxcompiler.dll']

export default function removeUnusedElectronFiles({ appOutDir }) {
  for (const file of UNUSED) {
    rmSync(join(appOutDir, file), { force: true })
  }
}
