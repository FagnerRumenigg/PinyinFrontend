export interface FontChoice {
  value: string
  label: string
  /** What goes in font-family. */
  stack: string
}

/** The typefaces the user can pick for the titles and for the text. */
export const FONTS: FontChoice[] = [
  { value: 'arial', label: 'Arial / Helvetica', stack: "'Helvetica Neue', Arial, sans-serif" },
  { value: 'georgia', label: 'Georgia', stack: "Georgia, 'Times New Roman', serif" },
  {
    value: 'source-serif-4',
    label: 'Source Serif 4',
    stack: "'Source Serif 4 Variable', Cambria, Georgia, serif",
  },
]

export const STANDARD_FONT = FONTS[0]!.value

export function fontStack(value: string): string {
  return (FONTS.find((font) => font.value === value) ?? FONTS[0]!).stack
}
