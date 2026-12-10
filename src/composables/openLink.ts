/** Opens a saved address outside the application. */
export function openLink(url: string): void {
  if (window.biblioteca) {
    window.biblioteca.openLink(url)
  } else {
    window.open(url, '_blank', 'noopener,noreferrer')
  }
}
