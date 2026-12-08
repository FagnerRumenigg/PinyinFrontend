/** What only exists when the application runs in its own window. */
export function useDesktopWindow() {
  const bridge = window.biblioteca
  return { close: bridge ? () => bridge.close() : null }
}
