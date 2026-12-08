<script setup lang="ts">
// Default cover, used when the copy has no image
defineProps<{
  title: string
  color: string
  author?: string
  publisher?: string
  volume?: number | null
}>()
</script>

<template>
  <div class="cover" :style="{ backgroundColor: color }">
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
