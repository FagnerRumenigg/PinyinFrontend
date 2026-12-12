/** Which animations the user keeps on. Turning them off in Windows turns off all of them. */

export type Animation = 'screens' | 'arrival' | 'opening' | 'lending' | 'takeout' | 'removal'

const STORAGE_KEY = 'stillAnimations'

export function isStillBySystem(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
}

function turnedOff(): string[] {
  return (localStorage.getItem(STORAGE_KEY) ?? '').split(' ').filter(Boolean)
}

/** The choice of the user, whatever Windows says. */
export function isTurnedOn(animation: Animation): boolean {
  return !turnedOff().includes(animation)
}

export function turnAnimation(animation: Animation, on: boolean) {
  const others = turnedOff().filter((other) => other !== animation)
  localStorage.setItem(STORAGE_KEY, (on ? others : [...others, animation]).join(' '))
}

/** True when the animation is to be shown. */
export function isAnimated(animation: Animation): boolean {
  return !isStillBySystem() && isTurnedOn(animation)
}
