import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'

import { routes } from '@/router'

import AppHeader from '../AppHeader.vue'

async function openHeader(address: string) {
  const router = createRouter({ history: createMemoryHistory(), routes })
  router.push(address)
  await router.isReady()
  const wrapper = mount(AppHeader, { global: { plugins: [router] } })
  const input = wrapper.get<HTMLInputElement>('input')

  const wait = async (milliseconds: number) => {
    await vi.advanceTimersByTimeAsync(milliseconds)
    await flushPromises()
  }
  const currentAddress = () => router.currentRoute.value.fullPath
  return { router, input, wait, currentAddress }
}

describe('AppHeader search', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('searches only after a pause in the typing', async () => {
    const { input, wait, currentAddress } = await openHeader('/')

    await input.setValue('du')
    await wait(200)
    await input.setValue('duna')
    await wait(200)
    expect(currentAddress()).toBe('/')

    await wait(100)
    expect(currentAddress()).toBe('/?busca=duna')
  })

  it('goes to the library when searching from another screen', async () => {
    const { input, wait, currentAddress } = await openHeader('/adicionar')

    await input.setValue('duna')
    await wait(300)

    expect(currentAddress()).toBe('/?busca=duna')
  })

  it('shows the term of the address and clears the search when erased', async () => {
    const { input, wait, currentAddress } = await openHeader('/?busca=duna')
    expect(input.element.value).toBe('duna')

    await input.setValue('')
    await wait(300)

    expect(currentAddress()).toBe('/')
  })

  it('drops a pending search when the user leaves the screen', async () => {
    const { router, input, wait, currentAddress } = await openHeader('/')

    await input.setValue('duna')
    await router.push('/adicionar')
    await wait(300)

    expect(currentAddress()).toBe('/adicionar')
    expect(input.element.value).toBe('')
  })
})
