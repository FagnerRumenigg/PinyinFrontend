<script setup lang="ts">
import { useCoverImage, type Covered } from '@/composables/useCoverImage'

import BookCover from './BookCover.vue'

// The cover of a saved copy: its picture or, without one, the default cover
const props = defineProps<{
  copy: Covered & { title: string; fallbackCoverColor: string }
  author?: string
  publisher?: string
  volume?: number | null
}>()

const image = useCoverImage(() => props.copy)
</script>

<template>
  <BookCover
    :image="image"
    :title="copy.title"
    :color="copy.fallbackCoverColor"
    :author="author"
    :publisher="publisher"
    :volume="volume"
  />
</template>
