<script setup lang="ts">
import { useCoverImage, type Covered } from '@/composables/useCoverImage'

// The small cover of the lists; the list gives it its size
const props = defineProps<{ copy: Covered & { fallbackCoverColor: string } }>()

const image = useCoverImage(() => props.copy)
</script>

<template>
  <img v-if="image" class="picture" :src="image" alt="" />
  <span v-else :style="{ backgroundColor: copy.fallbackCoverColor }" />
</template>

<style scoped>
.picture {
  object-fit: cover;
}
</style>
