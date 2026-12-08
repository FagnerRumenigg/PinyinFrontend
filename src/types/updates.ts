/** Where the application is in the process of updating itself. */
export type UpdateState =
  | { status: 'idle' }
  | { status: 'checking' }
  | { status: 'upToDate' }
  | { status: 'available'; version: string }
  | { status: 'downloading'; version: string; percent: number }
  | { status: 'ready'; version: string }
  | { status: 'installed'; version: string }
  | { status: 'checkFailed' }
  | { status: 'downloadFailed'; version: string }

export interface UpdateSnapshot {
  /** Version that is running */
  version: string
  /** Only the installed application can update itself */
  isSupported: boolean
  state: UpdateState
}

/** What the desktop window exposes about updates. */
export interface UpdatesBridge {
  getSnapshot(): Promise<UpdateSnapshot>
  check(): Promise<void>
  download(): Promise<void>
  install(): Promise<void>
  /** Returns the function that stops listening */
  onChange(listener: (state: UpdateState) => void): () => void
}
