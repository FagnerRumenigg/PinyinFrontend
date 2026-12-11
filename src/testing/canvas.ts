import { vi } from 'vitest'

/** Stands in for the drawing of the browser, which does not exist in the test environment. */
export function stubCanvas({ width = 800, height = 1200 } = {}) {
  vi.stubGlobal('createImageBitmap', () => Promise.resolve({ width, height, close: () => {} }))
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    fillRect: () => {},
    drawImage: () => {},
    getImageData: () => ({}),
  } as unknown as CanvasRenderingContext2D)
  return vi
    .spyOn(HTMLCanvasElement.prototype, 'toDataURL')
    .mockReturnValue('data:image/jpeg;base64,YWJj')
}
