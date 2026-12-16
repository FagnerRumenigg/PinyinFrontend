<script setup lang="ts">
// Optional fields kept out of sight until they are wanted
const isOpen = defineModel<boolean>('open', { required: true })
defineProps<{ title: string; hint: string }>()
</script>

<template>
  <details :open="isOpen" @toggle="isOpen = ($event.target as HTMLDetailsElement).open">
    <summary>
      {{ title }}
      <small>{{ hint }}</small>
    </summary>

    <div class="inside">
      <slot />
    </div>
  </details>
</template>

<style scoped>
details {
  padding: 16px 20px;
  border: 1px solid var(--color-line);
  border-radius: 10px;
}

summary {
  font-size: var(--text-large);
  font-weight: 700;
  cursor: pointer;
}

summary small {
  display: block;
  color: var(--color-text-muted);
  font-size: var(--text-small);
  font-weight: 400;
}

.inside {
  display: grid;
  gap: 18px;
  margin-top: 20px;
}
</style>
