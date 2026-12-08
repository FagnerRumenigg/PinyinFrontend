<script setup lang="ts">
// Default cover, used when the copy has no image
defineProps<{
  title: string
  color: string
  author?: string
  publisher?: string
}>()
</script>

<template>
  <div class="cover" :style="{ backgroundColor: color }">
    <div class="frame">
      <p class="title">{{ title }}</p>
      <p v-if="author" class="author">{{ author }}</p>
      <p v-if="publisher" class="publisher">{{ publisher }}</p>
    </div>
  </div>
</template>

<style scoped>
.cover {
  width: 200px;
  aspect-ratio: 2 / 3;
  padding: 12px;
  border-radius: 6px;
  box-shadow: 0 6px 14px rgb(0 0 0 / 35%);
  color: #fdf6e3;
  text-align: center;
}

.frame {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 14px;
  height: 100%;
  padding: 10px;
  border: 1px solid #d9b45c;
  overflow: hidden;
  overflow-wrap: anywhere;
}

.title {
  font-size: 1.4rem;
  line-height: 1.2;
}

.author,
.publisher {
  font-size: 0.9rem;
}
</style>
