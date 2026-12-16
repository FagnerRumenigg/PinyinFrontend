<script setup lang="ts">
import { textColorOn } from '@/composables/toneColor'

// The picture of the cover or, without one, the default cover
defineProps<{
  image?: string | null
  title: string
  color: string
  author?: string
  publisher?: string
  volume?: number | null
}>()
</script>

<template>
  <img v-if="image" class="cover picture" :src="image" :alt="`Capa de ${title}`" />
  <div v-else class="cover" :style="{ backgroundColor: color, color: textColorOn(color) }">
    <div class="frame">
      <p class="title">{{ title }}</p>
      <p v-if="author" class="detail">{{ author }}</p>
      <p v-if="publisher" class="detail">{{ publisher }}</p>
      <p v-if="volume" class="detail">Volume {{ volume }}</p>
    </div>
  </div>
</template>

<style scoped>
.cover {
  /* The text follows the width of the cover */
  width: var(--cover-width, 200px);
  font-size: calc(var(--cover-width, 200px) / 12);
  aspect-ratio: 2 / 3;
  padding: 0.7em;
  border-radius: 6px;
  box-shadow: 0 6px 14px rgb(0 0 0 / 35%);
  color: #fdf6e3;
  text-align: center;
}

/* The colors of the picture stay as they are */
.picture {
  display: block;
  padding: 0;
  object-fit: cover;
}

.frame {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 0.8em;
  height: 100%;
  padding: 0.6em;
  border: 1px solid #d9b45c;
  overflow: hidden;
  overflow-wrap: anywhere;
}

.title,
.detail {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  flex: none;
  overflow: hidden;
}

.title {
  -webkit-line-clamp: 4;
  line-clamp: 4;
  font-size: 1.35em;
  line-height: 1.2;
}

.detail {
  -webkit-line-clamp: 2;
  line-clamp: 2;
  font-size: 0.95em;
}
</style>
