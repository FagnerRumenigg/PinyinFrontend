import type { Appearance } from '@/types/appearance'
import type { CatalogEdition, CoverImage } from '@/types/catalog'
import type { CoverTones, CustomTone, CustomTonePage } from '@/types/coverTones'
import type {
  Collection,
  CollectionRequest,
  CollectionPage,
  CollectionSearch,
} from '@/types/collection'
import type { ShelfDetail, ShelfLayout, ShelfRequest, ShelfPage } from '@/types/shelf'
import type {
  ChosenGroup,
  Copy,
  CopyPage,
  CopyRequest,
  Listing,
  SelectionFilter,
  SelectionSummary,
} from '@/types/copy'
import type {
  Loan,
  LoanedCopyPage,
  LoanHistorySearch,
  LoanRequest,
  OpenLoanSearch,
  ReturnRequest,
} from '@/types/loan'
import type {
  Rename,
  RegistryEntries,
  RegistryKey,
  RegistryKind,
  RegistryPage,
  RegistrySearch,
  SeriesUpdate,
} from '@/types/registry'
import type { Removal, RemovalRequest, RemovalSearch, RemovedCopyPage } from '@/types/removal'
import type { Series, SeriesRegistration, SeriesRegistrationRequest } from '@/types/series'
import type { SuggestionField } from '@/types/suggestion'
import type { Wish, WishCounts, WishPage, WishRequest, WishSearch } from '@/types/wish'

/** What the screens need from the local service, however it is reached. */
export interface Backend {
  listCopies(page: number, query: string, listing?: Listing): Promise<CopyPage>
  /** How many copies can be marked, at once and by series or author. */
  summarizeSelection(query: string, filter: SelectionFilter): Promise<SelectionSummary>
  /** The ids of the copies to mark, in the order of the shelf; all of them without a group. */
  listSelectionIds(
    query: string,
    filter: SelectionFilter,
    group: ChosenGroup | null,
  ): Promise<number[]>
  getCopy(id: number): Promise<Copy>
  createCopy(request: CopyRequest): Promise<Copy>
  updateCopy(id: number, request: CopyRequest): Promise<Copy>
  /** For good, with their covers and loans: all of them or none. */
  deleteCopies(copyIds: number[]): Promise<void>
  searchSeries(query: string): Promise<Series[]>
  /** Series, authors or people, a page at a time, in alphabetical order. */
  listRegistry<Kind extends RegistryKind>(
    kind: Kind,
    search: RegistrySearch,
  ): Promise<RegistryPage<RegistryEntries[Kind]>>
  /** Changes it wherever it is written. Fails with 409 when a join must be confirmed. */
  changeRegistryEntry(
    kind: RegistryKind,
    entry: RegistryKey,
    change: Rename | SeriesUpdate,
  ): Promise<void>
  /** A series takes its volumes, an author leaves the books and a person takes their loans. */
  deleteRegistryEntry(kind: RegistryKind, entry: RegistryKey): Promise<void>
  /** Creates the volumes the person does not have yet, all or nothing. */
  registerSeries(request: SeriesRegistrationRequest): Promise<SeriesRegistration>
  listRemovals(search: RemovalSearch): Promise<RemovedCopyPage>
  removeCopy(id: number, removal: RemovalRequest): Promise<Removal>
  restoreCopy(id: number): Promise<void>
  lendCopy(id: number, loan: LoanRequest): Promise<Loan>
  returnCopy(id: number, request: ReturnRequest): Promise<Loan>
  listLoans(search: OpenLoanSearch): Promise<LoanedCopyPage>
  listLoanHistory(search: LoanHistorySearch): Promise<LoanedCopyPage>
  suggestRecipients(query: string): Promise<string[]>
  suggestValues(field: SuggestionField, query: string): Promise<string[]>
  listCollections(search: CollectionSearch): Promise<CollectionPage>
  getCollection(id: number): Promise<Collection>
  createCollection(request: CollectionRequest): Promise<Collection>
  updateCollection(id: number, request: CollectionRequest): Promise<Collection>
  /** Only the collection goes away, never its copies. */
  deleteCollection(id: number): Promise<void>
  addToCollection(id: number, copyIds: number[]): Promise<Collection>
  moveInCollection(id: number, copyId: number, position: number): Promise<void>
  removeFromCollection(id: number, copyIds: number[]): Promise<Collection>
  listShelves(page: number, size: number): Promise<ShelfPage>
  getShelf(id: number): Promise<ShelfDetail>
  createShelf(request: ShelfRequest): Promise<ShelfDetail>
  updateShelf(id: number, request: ShelfRequest): Promise<ShelfDetail>
  /** Only the shelf goes away: its copies stay in the library, on no shelf. */
  deleteShelf(id: number): Promise<void>
  addShelfRow(id: number): Promise<ShelfDetail>
  /** The copies of the level stay in the library, on no shelf. */
  /** A blank name leaves the level with its number. */
  renameShelfRow(id: number, rowId: number, name: string): Promise<ShelfDetail>
  removeShelfRow(id: number, rowId: number): Promise<void>
  /** The copies go to the end of the level, wherever they were. */
  placeInShelf(id: number, rowId: number, copyIds: number[]): Promise<ShelfDetail>
  takeOutOfShelf(id: number, copyIds: number[]): Promise<ShelfDetail>
  arrangeShelf(id: number, layout: ShelfLayout): Promise<ShelfDetail>
  organizeShelf(id: number): Promise<ShelfDetail>
  getCoverTones(): Promise<CoverTones>
  chooseCoverTones(selected: string[]): Promise<CoverTones>
  /** The tones the user made, in the order they were saved. */
  getCustomTones(page: number, size: number): Promise<CustomTonePage>
  saveCustomTone(color: string): Promise<CustomTone>
  deleteCustomTone(id: number): Promise<void>
  /** Every registered book and wish gets a color of the chosen tones again. */
  applyCoverTones(): Promise<void>
  listWishes(search: WishSearch): Promise<WishPage>
  countWishes(): Promise<WishCounts>
  getWish(id: number): Promise<Wish>
  createWish(request: WishRequest): Promise<Wish>
  updateWish(id: number, request: WishRequest): Promise<Wish>
  deleteWish(id: number): Promise<void>
  abandonWish(id: number): Promise<Wish>
  /** Takes back a wish that was given up. */
  resumeWish(id: number): Promise<void>
  /** Registers the copy and marks the wish as fulfilled, both or neither. */
  acquireWish(id: number, copy: CopyRequest): Promise<Copy>
  /** Brazilian editions with a title like this one; possibly none. */
  searchCatalog(title: string): Promise<CatalogEdition[]>
  /** null when the catalog does not know the ISBN. */
  findInCatalog(isbn: string): Promise<CatalogEdition | null>
  getCover(copyId: number): Promise<CoverImage>
  saveCover(copyId: number, image: CoverImage): Promise<void>
  removeCover(copyId: number): Promise<void>
  /** The standard look while the user has not chosen one. */
  getAppearance(): Promise<Appearance>
  /** Replaces the look kept, colors included. */
  saveAppearance(appearance: Appearance): Promise<Appearance>
  restoreAppearance(): Promise<Appearance>
  /** Fails when the service does not answer. */
  checkService(): Promise<void>
}
