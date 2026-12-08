import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { forgetUpdates } from '@/composables/useUpdates'
import type { UpdatesBridge, UpdateState } from '@/types/updates'

import UpdateBanner from '../UpdateBanner.vue'
import UpdateSettings from '../UpdateSettings.vue'

function stubBridge(state: UpdateState, isSupported = true) {
  let notify: (state: UpdateState) => void = () => {}
  const updates = {
    getSnapshot: vi.fn<UpdatesBridge['getSnapshot']>(async () => ({
      version: '1.1.0',
      isSupported,
      state,
    })),
    check: vi.fn<UpdatesBridge['check']>(async () => {}),
    download: vi.fn<UpdatesBridge['download']>(async () => {}),
    install: vi.fn<UpdatesBridge['install']>(async () => {}),
    onChange: (listener: (state: UpdateState) => void) => {
      notify = listener
      return () => {}
    },
  }
  vi.stubGlobal('biblioteca', { updates })
  return { updates, change: (next: UpdateState) => notify(next) }
}

async function show(component: typeof UpdateBanner | typeof UpdateSettings) {
  const wrapper = mount(component)
  await flushPromises()
  return wrapper
}

function button(wrapper: Awaited<ReturnType<typeof show>>, label: string) {
  const found = wrapper.findAll('button').find((candidate) => candidate.text() === label)
  if (!found) throw new Error(`No button "${label}"`)
  return found
}

describe('updates on screen', () => {
  afterEach(() => {
    forgetUpdates()
    vi.unstubAllGlobals()
  })

  it('asks before downloading, then offers to install', async () => {
    const { updates, change } = stubBridge({ status: 'available', version: '1.2.0' })
    const wrapper = await show(UpdateBanner)
    expect(wrapper.text()).toContain('Versão 1.2.0 disponível.')
    expect(updates.download).not.toHaveBeenCalled()

    await button(wrapper, 'Atualizar').trigger('click')
    expect(updates.download).toHaveBeenCalled()

    change({ status: 'downloading', version: '1.2.0', percent: 40 })
    await flushPromises()
    expect(wrapper.text()).toContain('40%')

    change({ status: 'ready', version: '1.2.0' })
    await flushPromises()
    await button(wrapper, 'Reiniciar e instalar').trigger('click')
    expect(updates.install).toHaveBeenCalled()
  })

  it('hides when left for later', async () => {
    stubBridge({ status: 'available', version: '1.2.0' })
    const wrapper = await show(UpdateBanner)

    await button(wrapper, 'Depois').trigger('click')

    expect(wrapper.find('aside').exists()).toBe(false)
  })

  it('stays quiet when there is no news', async () => {
    stubBridge({ status: 'upToDate' })

    expect((await show(UpdateBanner)).find('aside').exists()).toBe(false)
  })

  it('shows the version and searches on request', async () => {
    const { updates } = stubBridge({ status: 'idle' })
    const wrapper = await show(UpdateSettings)
    expect(wrapper.text()).toContain('versão 1.1.0')

    await button(wrapper, 'Procurar atualizações').trigger('click')

    expect(updates.check).toHaveBeenCalled()
  })

  it('does not appear where the application cannot update itself', async () => {
    stubBridge({ status: 'idle' }, false)

    expect((await show(UpdateSettings)).find('section').exists()).toBe(false)
  })

  it('does not appear in the browser', async () => {
    expect((await show(UpdateBanner)).find('aside').exists()).toBe(false)
    expect((await show(UpdateSettings)).find('section').exists()).toBe(false)
  })
})
