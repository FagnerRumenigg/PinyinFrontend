import type { Collection, CollectionRequest, CollectionSort } from '@/types/collection'
import type { Copy, CopyPage, CopyRequest, Listing } from '@/types/copy'
import type {
  Loan,
  LoanedCopyPage,
  LoanHistorySearch,
  LoanRequest,
  OpenLoanSearch,
  ReturnRequest,
} from '@/types/loan'
import type { Removal, RemovalRequest, RemovalSearch, RemovedCopyPage } from '@/types/removal'
import type { Series } from '@/types/series'
import type { SuggestionField } from '@/types/suggestion'

/** What the screens need from the local service, however it is reached. */
export interface Backend {
  listCopies(page: number, query: string, listing?: Listing): Promise<CopyPage>
  getCopy(id: number): Promise<Copy>
  createCopy(request: CopyRequest): Promise<Copy>
  updateCopy(id: number, request: CopyRequest): Promise<Copy>
  searchSeries(query: string): Promise<Series[]>
  listRemovals(search: RemovalSearch): Promise<RemovedCopyPage>
  removeCopy(id: number, removal: RemovalRequest): Promise<Removal>
  restoreCopy(id: number): Promise<void>
  lendCopy(id: number, loan: LoanRequest): Promise<Loan>
  returnCopy(id: number, request: ReturnRequest): Promise<Loan>
  listLoans(search: OpenLoanSearch): Promise<LoanedCopyPage>
  listLoanHistory(search: LoanHistorySearch): Promise<LoanedCopyPage>
  suggestRecipients(query: string): Promise<string[]>
  suggestValues(field: SuggestionField, query: string): Promise<string[]>
  listCollections(query: string, sort: CollectionSort): Promise<Collection[]>
  getCollection(id: number): Promise<Collection>
  createCollection(request: CollectionRequest): Promise<Collection>
  updateCollection(id: number, request: CollectionRequest): Promise<Collection>
  /** Only the collection goes away, never its copies. */
  deleteCollection(id: number): Promise<void>
  addToCollection(id: number, copyIds: number[]): Promise<Collection>
  removeFromCollection(id: number, copyIds: number[]): Promise<Collection>
  /** Fails when the service does not answer. */
  checkService(): Promise<void>
}
