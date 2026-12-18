export const LOOKS = [
  'lavender',
  'painted',
  'walnut',
  'oxblood',
  'tobacco',
  'aged-paper',
  'parchment',
] as const

/** The palette of the library; each one has a light and a dark scheme. */
export type Look = (typeof LOOKS)[number]

/** The colors a miniature of a look shows; they repeat the ones of theme.css. */
export interface LookSwatch {
  masthead: string
  background: string
  plank: string
  frame: string
}

export interface LookChoice {
  value: Look
  label: string
  description: string
  light: LookSwatch
  dark: LookSwatch
}

/** What the settings show of each look, in the order they are listed. */
export const LOOK_CHOICES: LookChoice[] = [
  {
    value: 'lavender',
    label: 'Lavanda',
    description: 'Azul-marinho, lilás e marfim.',
    light: { masthead: '#22223b', background: '#f2e9e4', plank: '#c9ada7', frame: '#4a4e69' },
    dark: { masthead: '#1c1c30', background: '#22223b', plank: '#a58f94', frame: '#4a4e69' },
  },
  {
    value: 'painted',
    label: 'Estante pintada',
    description: 'Verde-azulado e latão.',
    light: { masthead: '#1d3a3c', background: '#efe5d3', plank: '#e2a93b', frame: '#2f5d5a' },
    dark: { masthead: '#0a1315', background: '#0f1b1d', plank: '#e9b853', frame: '#2a504e' },
  },
  {
    value: 'walnut',
    label: 'Nogueira',
    description: 'Nogueira escura, pergaminho e papel envelhecido.',
    light: { masthead: '#302622', background: '#ede2cf', plank: '#d4be9d', frame: '#302622' },
    dark: { masthead: '#120d0b', background: '#1a1412', plank: '#a68a6d', frame: '#3b2e29' },
  },
  {
    value: 'oxblood',
    label: 'Bordô',
    description: 'Bordô, tabaco e pergaminho.',
    light: { masthead: '#67343a', background: '#ede2cf', plank: '#9a704f', frame: '#67343a' },
    dark: { masthead: '#160c0f', background: '#1f1215', plank: '#9a704f', frame: '#4a2328' },
  },
  {
    value: 'tobacco',
    label: 'Tabaco',
    description: 'Tabaco, couro e papel.',
    light: { masthead: '#4e392a', background: '#f1e7d6', plank: '#9a704f', frame: '#85603f' },
    dark: { masthead: '#130f0b', background: '#1c1611', plank: '#9a704f', frame: '#5e4229' },
  },
  {
    value: 'aged-paper',
    label: 'Papel envelhecido',
    description: 'Papel envelhecido, bordô e marrom.',
    light: { masthead: '#3b2e22', background: '#d4be9d', plank: '#9a704f', frame: '#5a4632' },
    dark: { masthead: '#15110c', background: '#1e1912', plank: '#a58b63', frame: '#4a3f2e' },
  },
  {
    value: 'parchment',
    label: 'Pergaminho',
    description: 'Pergaminho claro, com letras em nogueira.',
    light: { masthead: '#fbf7ef', background: '#ede2cf', plank: '#d4be9d', frame: '#d4be9d' },
    dark: { masthead: '#131110', background: '#1b1814', plank: '#a8977b', frame: '#3a332b' },
  },
]
