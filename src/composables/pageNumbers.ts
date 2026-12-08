/** First, last and the neighbours of the current page; null marks the pages left out. */
export function pageNumbers(current: number, total: number): (number | null)[] {
  const shown = [...new Set([1, current - 1, current, current + 1, total])]
    .filter((page) => page >= 1 && page <= total)
    .sort((first, second) => first - second)

  return shown.reduce<(number | null)[]>((pages, page) => {
    const previous = pages[pages.length - 1]
    if (previous && page - previous > 1) {
      pages.push(null)
    }
    pages.push(page)
    return pages
  }, [])
}
