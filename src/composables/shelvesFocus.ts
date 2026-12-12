import { ref } from 'vue'

/** The shelf the user was looking at, so that coming back from another screen shows it again. */
export const focusedShelfId = ref<number | null>(null)
