export function copyCountLabel(count: number): string {
  return count === 1 ? '1 exemplar' : `${count} exemplares`
}
