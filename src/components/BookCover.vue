<script setup lang="ts">
import { computed } from 'vue'

import { textColorOn } from '@/composables/toneColor'

// The picture of the cover or, without one, the default cover
const props = defineProps<{
  image?: string | null
  title: string
  color: string
  author?: string
  publisher?: string
  volume?: number | null
}>()

/** The same book always gets the same drawing: it comes from the letters of the title. */
const design = computed(() => {
  const sum = [...props.title].reduce((total, letter) => total + letter.charCodeAt(0), 0)
  return `design-${sum % 3}`
})
</script>

<template>
  <img v-if="image" class="cover picture" :src="image" :alt="`Capa de ${title}`" />
  <div
    v-else
    class="cover"
    :class="design"
    :style="{ '--cover-color': color, color: textColorOn(color) }"
  >
    <span class="motif" aria-hidden="true" />
    <p class="title">{{ title }}</p>
    <p v-if="author" class="detail">{{ author }}</p>
    <p v-if="publisher" class="detail">{{ publisher }}</p>
    <p v-if="volume" class="volume">Volume {{ volume }}</p>
  </div>
</template>

<style scoped>
.cover {
  position: relative;
  /* The text follows the width of the cover */
  width: var(--cover-width, 200px);
  font-size: calc(var(--cover-width, 200px) / 12);
  aspect-ratio: 2 / 3;
  padding: 1.3em 0.8em 1em 1.3em;
  /* Bound on the left side, where the spine shades and catches the light */
  border-radius: 2px 4px 4px 2px;
  background-color: var(--cover-color);
  background-image: linear-gradient(
    160deg,
    rgb(255 255 255 / 10%),
    transparent 45%,
    rgb(0 0 0 / 14%)
  );
  box-shadow:
    inset 5px 0 0 rgb(0 0 0 / 14%),
    inset 7px 0 0 rgb(255 255 255 / 10%),
    3px 5px 8px rgb(0 0 0 / 30%);
  color: #fdf6e3;
  overflow: hidden;
  overflow-wrap: anywhere;
  text-align: left;
}

/* The colors of the picture stay as they are */
.picture {
  display: block;
  padding: 0;
  object-fit: cover;
}

/* A square turned on the top corner and a ring on the bottom one, drawn with the color of the text */
.cover::before {
  content: '';
  position: absolute;
  top: 0;
  right: 0;
  width: 64%;
  aspect-ratio: 1;
  background: currentColor;
  opacity: 0.18;
  transform: translate(26%, -38%) rotate(25deg);
}

.cover::after {
  content: '';
  position: absolute;
  right: -22%;
  bottom: -18%;
  width: 76%;
  aspect-ratio: 1;
  border: 1px solid currentColor;
  border-radius: 50%;
  opacity: 0.35;
}

/* A small drawing on the bottom left: a ring, a leaning frame or a diamond, one for each book */
.motif {
  position: absolute;
  bottom: 1.1em;
  left: 1.4em;
  width: 3.2em;
  height: 2.4em;
  border: 1px solid currentColor;
  opacity: 0.75;
}

.design-0 .motif {
  width: 3em;
  height: 3em;
  border-radius: 50%;
  box-shadow:
    inset 0 0 0 0.35em transparent,
    inset 0 0 0 calc(0.35em + 1px) currentColor;
}

.design-1 .motif {
  transform: skew(-16deg);
}

.design-2 .motif {
  width: 2.2em;
  height: 2.2em;
  transform: rotate(45deg);
}

.title,
.detail {
  position: relative;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.title {
  -webkit-line-clamp: 4;
  line-clamp: 4;
  font-family: var(--font-title);
  font-size: 1.5em;
  font-weight: 750;
  letter-spacing: -0.035em;
  line-height: 1.05;
}

/* Every other book has its title in a serif face, as on printed covers */
.design-1 .title {
  font-family: Georgia, 'Source Serif 4 Variable', serif;
  font-weight: 500;
  letter-spacing: -0.02em;
}

.detail {
  -webkit-line-clamp: 2;
  line-clamp: 2;
  margin-top: 0.6em;
  font-size: 0.8em;
  line-height: 1.15;
}

.volume {
  position: absolute;
  right: 1em;
  bottom: 1.1em;
  font-size: 0.8em;
}
</style>
