import { ref, watch } from 'vue'

/** A choice kept between openings; the first allowed value is used while nothing valid was saved. */
export function remembered<Value extends string>(key: string, allowed: Value[]) {
  const saved = localStorage.getItem(key) as Value
  const value = ref(allowed.includes(saved) ? saved : allowed[0]!)
  watch(value, (chosen) => localStorage.setItem(key, chosen as string))
  return value
}
