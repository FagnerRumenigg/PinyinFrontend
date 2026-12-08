/// <reference types="vite/client" />

interface Window {
  /** Present only inside the desktop window */
  biblioteca?: import('./src/types/desktop').DesktopBridge
}
