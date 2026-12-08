import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'

import { routes } from '@/router'

const REMOVED = {
  copy: { id: 7, title: 'Duna', authors: [], fallbackCoverColor: '#333333' },
  removal: { removedOn: '2026-11-30', reason: 'LOST', note: 'Na mudança' },
}

function pageOf(items: object[]) {
  return { items, page: 0, totalElements: items.length, totalPages: items.length ? 1 : 0 }
}

/** Answers each listing with the next page; restoring answers with no content. */
function respondWithPages(...pages: object[][]) {
  const fetchMock = vi.fn<typeof fetch>(async (_, init) =>
    init?.method === 'DELETE'
      ? new Response(null, { status: 204 })
      : new Response(JSON.stringify(pageOf(pages.shift() ?? []))),
  )
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

let unmount = () => {}

async function open(address: string) {
  const router = createRouter({ history: createMemoryHistory(), routes })
  router.push(address)
  await router.isReady()
  const wrapper = mount(RouterView, { global: { plugins: [router] } })
  unmount = () => wrapper.unmount()
  await flushPromises()
  return { wrapper, router }
}

afterEach(() => {
  unmount()
  vi.unstubAllGlobals()
})

describe('HistoryView', () => {
  it('shows what left the collection', async () => {
    respondWithPages([REMOVED])

    const { wrapper } = await open('/historico')

    const row = wrapper.get('tbody tr').text()
    expect(row).toContain('Duna')
    expect(row).toContain('Autor não informado')
    expect(row).toContain('30/11/2026')
    expect(row).toContain('Perdido')
    expect(row).toContain('Na mudança')
  })

  it('asks for the reason and order chosen', async () => {
    const fetchMock = respondWithPages([REMOVED], [REMOVED])
    const { wrapper } = await open('/historico')

    await wrapper.get('#removal-reason').setValue('LOST')
    await flushPromises()

    const [path] = fetchMock.mock.lastCall!
    expect(path).toContain('reason=LOST')
    expect(path).toContain('sort=RECENT')
  })

  it('restores a copy and reads the list again', async () => {
    const fetchMock = respondWithPages([REMOVED], [])
    const { wrapper } = await open('/historico')

    await wrapper.get('[aria-label="Restaurar Duna"]').trigger('click')
    await flushPromises()

    expect(fetchMock.mock.calls[1]).toEqual(['/api/copies/7/removal', { method: 'DELETE' }])
    expect(wrapper.text()).toContain('Nenhum exemplar saiu do acervo')
  })

  it('offers to clear filters that found nothing', async () => {
    respondWithPages([])

    const { wrapper } = await open('/historico?motivo=SOLD')

    expect(wrapper.text()).toContain('Nenhum exemplar removido com esses filtros')
    expect(wrapper.text()).toContain('Limpar filtros')
  })
})
