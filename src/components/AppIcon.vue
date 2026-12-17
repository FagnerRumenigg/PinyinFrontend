<script setup lang="ts">
const PATHS = {
  book: 'M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zm0 0v14',
  layers: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5',
  cart: 'M3 4h2l3 11h10l2-8H7M9 18v1M17 18v1',
  people:
    'M9 4.5a3.5 3.5 0 110 7 3.5 3.5 0 010-7zM3 20c0-8 12-8 12 0M16 5a3.5 3.5 0 010 7M17 14c3 0 4 3 4 6',
  history: 'M4 12a8 8 0 108-8 9 9 0 00-7 3M4 3v5h5M12 8v5l3 2',
  gear: 'M12 9a3 3 0 110 6 3 3 0 010-6zM12 5a7 7 0 110 14 7 7 0 010-14zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
  help: 'M12 3a9 9 0 110 18 9 9 0 010-18zM9.5 9.5a2.5 2.5 0 114 2c-1 .7-1.5 1.2-1.5 2.3M12 17v.2',
  search: 'M10 3a7 7 0 110 14 7 7 0 010-14zM15 15l6 6',
  previous: 'M15 5l-7 7 7 7',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6',
  next: 'M9 5l7 7-7 7',
  close: 'M6 6l12 12M18 6L6 18',
  plus: 'M12 5v14M5 12h14',
  warning: 'M12 4l9 16H3zM12 10v4M12 17v.5',
  shelf: 'M5 4v16M10 4v16M14 5l5 15',
  list: 'M4 6h16M4 12h16M4 18h16',
  bookcase: 'M4 3v18M20 3v18M4 11h16M4 19h16M8 11V6M11 11V7M13 19v-5M16 19v-4',
  front: 'M5 4h14v16H5zM9 9h6',
  newBookcase: 'M3 4v16M13 12v8M3 12h10M3 20h10M18 3v8M14 7h8',
  newRow: 'M3 18h18M5 18v3M19 18v3M12 4v9M7.5 8.5h9',
  newCollection: 'M9 7l7 4-7 4-7-4zM2 16l7 4 7-4M18 2v8M14 6h8',
  newWish: 'M2 8h2l3 8h9l2-6H6M9 19v1M15 19v1M18 2v7M14.5 5.5h7',
  addBooks: 'M4 6v14M8 6v14M11 9l3 11M18 2v8M14 6h8',
} as const

export type IconName = keyof typeof PATHS

defineProps<{ name: IconName }>()
</script>

<template>
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path :d="PATHS[name]" />
  </svg>
</template>

<style scoped>
svg {
  flex: none;
  width: 24px;
  height: 24px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}
</style>
