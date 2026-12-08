import { backend } from './activeBackend'

export function checkService(): Promise<void> {
  return backend.checkService()
}
