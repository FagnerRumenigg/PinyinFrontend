import type { Copy, CopyPage, CopyRequest, Listing } from '@/types/copy'
import type { Series } from '@/types/series'

/** What the screens need from the local service, however it is reached. */
export interface Backend {
  listCopies(page: number, query: string, listing?: Listing): Promise<CopyPage>
  getCopy(id: number): Promise<Copy>
  createCopy(request: CopyRequest): Promise<Copy>
  updateCopy(id: number, request: CopyRequest): Promise<Copy>
  searchSeries(query: string): Promise<Series[]>
  /** Fails when the service does not answer. */
  checkService(): Promise<void>
}
