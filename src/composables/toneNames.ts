/** How each tone of the palette is called, for who does not tell the colors apart. */
const NAMES: Record<string, string> = {
  '#214E32': 'Verde-escuro',
  '#56611F': 'Oliva',
  '#2F5D5A': 'Verde-água',
  '#125E73': 'Petróleo',
  '#1F4260': 'Azul-marinho',
  '#3A3F8F': 'Azul',
  '#2E2E6E': 'Índigo',
  '#5A3A6E': 'Roxo',
  '#6E1F5C': 'Ameixa',
  '#8C2F4D': 'Vinho',
  '#7A2E2E': 'Vermelho-escuro',
  '#8A4B14': 'Ferrugem',
  '#6B4A1F': 'Caramelo',
  '#5C4033': 'Café',
  '#4A4A4A': 'Grafite',
  '#1C1C1C': 'Preto',
}

export function toneName(color: string): string {
  return NAMES[color] ?? color
}
