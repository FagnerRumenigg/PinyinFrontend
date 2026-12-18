<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'

/** Space kept between the menu and the sides of the window. */
const MARGIN = 8

/** A menu opened where the pointer is; the items are the buttons of the slot. */
const props = defineProps<{ label: string; x: number; y: number }>()
const emit = defineEmits<{ close: [] }>()

const menu = useTemplateRef('menu')
const left = ref(props.x)
const top = ref(props.y)

const items = () => [...(menu.value?.querySelectorAll('button') ?? [])]

function close() {
  emit('close')
}

function closeWhenOutside(event: Event) {
  if (!menu.value?.contains(event.target as Node)) {
    close()
  }
}

/** The arrows walk the items, going around at the ends. */
function walk(delta: number) {
  const all = items()
  const current = all.indexOf(document.activeElement as HTMLButtonElement)
  all[(current + delta + all.length) % all.length]?.focus()
}

onMounted(() => {
  const { width, height } = menu.value!.getBoundingClientRect()
  left.value = Math.max(MARGIN, Math.min(props.x, window.innerWidth - width - MARGIN))
  top.value = Math.max(MARGIN, Math.min(props.y, window.innerHeight - height - MARGIN))
  items()[0]?.focus({ preventScroll: true })
  window.addEventListener('pointerdown', closeWhenOutside, true)
  window.addEventListener('scroll', closeWhenOutside, true)
  window.addEventListener('blur', close)
  window.addEventListener('resize', close)
})

onBeforeUnmount(() => {
  window.removeEventListener('pointerdown', closeWhenOutside, true)
  window.removeEventListener('scroll', closeWhenOutside, true)
  window.removeEventListener('blur', close)
  window.removeEventListener('resize', close)
})
</script>

<template>
  <div
    ref="menu"
    class="context-menu"
    role="menu"
    :aria-label="label"
    :style="{ left: `${left}px`, top: `${top}px` }"
    @keydown.esc.stop.prevent="close"
    @keydown.tab.prevent="close"
    @keydown.down.prevent="walk(1)"
    @keydown.up.prevent="walk(-1)"
    @contextmenu.prevent
  >
    <slot />
  </div>
</template>

<style scoped>
.context-menu {
  position: fixed;
  z-index: 10;
  display: grid;
  min-width: 220px;
  padding: 6px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-surface);
  background: var(--color-surface);
  box-shadow: 0 16px 40px rgb(0 0 0 / 35%);
  color: var(--color-text);
  transform-origin: top left;
}

@media (prefers-reduced-motion: no-preference) {
  .context-menu {
    animation: menu-in 150ms var(--ease-out);
  }
}

.context-menu :slotted(button) {
  padding: 9px 14px;
  border: 0;
  border-radius: var(--radius-control);
  background: transparent;
  color: var(--color-text);
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.context-menu :slotted(button:hover),
.context-menu :slotted(button:focus-visible) {
  background: color-mix(in srgb, var(--color-text) 8%, transparent);
}

.context-menu :slotted(button.danger) {
  color: var(--color-error);
}
</style>
