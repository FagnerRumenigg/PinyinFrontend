<script setup lang="ts">
import { nextTick, ref } from 'vue'

import { useSuggestions, wholeValue } from '@/composables/useSuggestions'

import AppIcon from '../AppIcon.vue'

// The attributes of a text field go to the input, not to the box around it
defineOptions({ inheritAttrs: false })

const authors = defineModel<string[]>({ required: true })
const props = defineProps<{
  id: string
  find: (query: string) => Promise<string[]>
  invalid?: boolean
}>()

const NAME_SEPARATOR = ';'

const text = ref('')
const input = ref<HTMLInputElement>()

const { options, suggest } = useSuggestions(
  () => wholeValue(text.value),
  (query) => props.find(query),
)

/** What is being written becomes names, unless someone with that name is already there. */
function commit() {
  // The model only changes after the screen is updated, so the names are gathered before it is set
  const names = [...authors.value]
  for (const typed of text.value.split(NAME_SEPARATOR)) {
    const name = typed.trim()
    const isKnown = names.some((author) => author.toLowerCase() === name.toLowerCase())
    if (name && !isKnown) {
      names.push(name)
    }
  }
  if (names.length !== authors.value.length) {
    authors.value = names
  }
  text.value = ''
}

function remove(name: string) {
  authors.value = authors.value.filter((author) => author !== name)
  input.value?.focus()
}

async function type(event: Event) {
  text.value = (event.target as HTMLInputElement).value
  // Choosing from the list of the browser replaces the text, and so the choice is made
  const isChoice = (event as InputEvent).inputType === 'insertReplacementText'
  if (isChoice || text.value.includes(NAME_SEPARATOR)) {
    commit()
  }
  // The model only holds the new text after the screen is updated
  await nextTick()
  await suggest()
}

function press(event: KeyboardEvent) {
  if (event.key === 'Enter' && text.value.trim()) {
    // Enter finishes the name; it does not send the form
    event.preventDefault()
    commit()
  } else if (event.key === 'Backspace' && !text.value) {
    authors.value = authors.value.slice(0, -1)
  }
}
</script>

<template>
  <div class="chips" :class="{ invalid }" @click="input?.focus()">
    <ul v-if="authors.length" class="names" aria-label="Autores">
      <li v-for="author in authors" :key="author" class="name">
        <span>{{ author }}</span>
        <button type="button" :aria-label="`Tirar ${author}`" @click.stop="remove(author)">
          <AppIcon name="close" />
        </button>
      </li>
    </ul>
    <input
      v-bind="$attrs"
      :id="id"
      ref="input"
      :value="text"
      :list="`${id}-options`"
      :aria-invalid="invalid"
      autocomplete="off"
      @focus="suggest"
      @input="type"
      @keydown="press"
      @blur="commit"
    />
    <datalist :id="`${id}-options`">
      <option v-for="option in options" :key="option" :value="option" />
    </datalist>
  </div>
</template>

<style scoped>
/* Looks like the other fields; the names are inside it, before what is being written */
.chips {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 8px;
  min-height: 48px;
  padding: 6px 10px;
  border: 1px solid var(--color-line);
  border-radius: var(--radius-control);
  background: var(--color-button);
  box-shadow: var(--shadow);
  cursor: text;
}

.chips:focus-within {
  outline: 3px solid var(--color-accent);
  outline-offset: 2px;
}

.chips.invalid {
  border: 2px solid var(--color-error);
}

.names {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.name {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 3px 4px 3px 12px;
  border: 1px solid color-mix(in srgb, var(--color-primary) 35%, transparent);
  border-radius: var(--radius-control);
  background: color-mix(in srgb, var(--color-primary) 14%, var(--color-surface));
  font-weight: 700;
}

.name button {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--color-text-muted);
  cursor: pointer;
}

.name button :deep(svg) {
  width: 16px;
  height: 16px;
}

.name button:hover {
  background: color-mix(in srgb, var(--color-error) 16%, transparent);
  color: var(--color-error);
}

/* The box shows the focus and the error, so the field inside has no frame of its own */
.chips input {
  flex: 1 1 140px;
  width: auto;
  min-width: 0;
  padding: 7px 4px;
  border: 0;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
  outline: none;
}
</style>
