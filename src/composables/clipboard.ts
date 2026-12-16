/** The text the person copied; empty when there is none or the system does not let it be read. */
export async function readClipboard(): Promise<string> {
  try {
    if (window.biblioteca) {
      return await window.biblioteca.readClipboard()
    }
    return (await navigator.clipboard?.readText()) ?? ''
  } catch {
    return ''
  }
}
