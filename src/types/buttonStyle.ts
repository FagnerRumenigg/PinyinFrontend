export const BUTTON_STYLES = ['text', 'icons'] as const

/** Whether the buttons that have a drawing show their name or the drawing. */
export type ButtonStyle = (typeof BUTTON_STYLES)[number]
