import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'

import { routes } from '@/router'
import type { Wish } from '@/types/wish'

const WISH: Wish = {
  id: 5,
  title: 'Piranesi',
  authors: ['Susanna Clarke'],
  desiredEdition: null,
  link: 'https://loja.example/piranesi',
  note: 'Quero conhecer a história.',
  fallbackCoverColor: '#333333',
  status: 'PENDING',
  createdAt: '2026-12-01T10:00:00Z',
  copyId: null,
}

function stubBackend(wishes: Wish[] = [WISH]) {
  const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
    const path = String(input)
    const method = init?.method ?? 'GET'
    if (method === 'DELETE') return new Response(null, { status: 204 })
    if (path.includes('/api/suggestions')) return answer([])
    if (path.includes('/api/collections'))
      return answer({ items: [], totalElements: 0, totalPages: 0 })
    if (path.includes('/counts')) return answer({ pending: 3, fulfilled: 0, abandoned: 0 })
    if (path.includes('/acquisition')) return answer({ id: 9, title: 'Piranesi' })
    if (method !== 'GET' || /\/wishes\/\d+$/.test(path)) return answer(WISH)
    return answer({ items: wishes, page: 0, size: 10, totalElements: wishes.length, totalPages: 1 })
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function answer(body: object) {
  return new Response(JSON.stringify(body))
}

/** The requests that change something, as "METHOD address". */
function changes(fetchMock: ReturnType<typeof stubBackend>) {
  return fetchMock.mock.calls
    .filter(([, init]) => init?.method !== 'GET')
    .map(([path, init]) => `${init?.method} ${path}`)
}

let unmount = () => {}

async function open(address: string) {
  const router = createRouter({ history: createMemoryHistory(), routes })
  router.push(address)
  await router.isReady()
  const wrapper = mount(RouterView, { global: { plugins: [router] } })
  unmount = () => wrapper.unmount()
  await flushPromises()

  const click = async (label: string) => {
    const button = wrapper.findAll('button').find((candidate) => candidate.text() === label)
    await button!.trigger('click')
    await flushPromises()
  }
  const submit = async () => {
    await wrapper.get('form').trigger('submit')
    await flushPromises()
  }
  const location = () => router.currentRoute.value.fullPath
  return { wrapper, click, submit, location }
}

afterEach(() => {
  unmount()
  vi.unstubAllGlobals()
})

describe('Quero comprar', () => {
  it('lists the pending wishes with their count', async () => {
    const fetchMock = stubBackend()

    const { wrapper } = await open('/quero-comprar')

    expect(wrapper.text()).toContain('Pendentes (3)')
    expect(wrapper.text()).toContain('Edição a definir')
    expect(wrapper.text()).toContain('de 1 desejos')
    expect(wrapper.text()).toContain('Quero conhecer a história.')
    expect(fetchMock.mock.calls.map(([path]) => String(path))).toContain(
      '/api/wishes?page=0&status=PENDING&sort=NEWEST&size=10',
    )
  })

  it('opens the saved link outside the application', async () => {
    stubBackend()
    const openWindow = vi.fn<typeof window.open>()
    vi.stubGlobal('open', openWindow)
    const { wrapper } = await open('/quero-comprar')

    await wrapper.get('a[href="https://loja.example/piranesi"]').trigger('click')

    expect(openWindow).toHaveBeenCalledWith(WISH.link, '_blank', 'noopener,noreferrer')
  })

  it('gives up a wish', async () => {
    const fetchMock = stubBackend()
    const { wrapper, click } = await open('/quero-comprar')

    await wrapper.get('[aria-label="Mais ações para Piranesi"]').trigger('click')
    await click('Desistir')

    expect(changes(fetchMock)).toEqual(['POST /api/wishes/5/abandonment'])
  })

  it('takes back and deletes what was given up, confirming the deletion', async () => {
    const fetchMock = stubBackend([{ ...WISH, status: 'ABANDONED' }])
    const { wrapper, click, submit } = await open('/quero-comprar?aba=desistidos')

    await wrapper.get('[aria-label="Mais ações para Piranesi"]').trigger('click')
    await click('Voltar a desejar')
    await wrapper.get('[aria-label="Mais ações para Piranesi"]').trigger('click')
    await click('Excluir desejo')
    await submit()

    expect(changes(fetchMock)).toEqual(['DELETE /api/wishes/5/abandonment', 'DELETE /api/wishes/5'])
  })

  it('leads from a fulfilled wish to its copy', async () => {
    stubBackend([{ ...WISH, status: 'FULFILLED', copyId: 9 }])

    const { wrapper } = await open('/quero-comprar?aba=realizados')

    expect(wrapper.get('a[href="/exemplar/9"]').text()).toBe('Ver exemplar')
    expect(wrapper.text()).not.toContain('Já adquiri')
  })

  it('saves a new wish and returns to the list', async () => {
    const fetchMock = stubBackend()
    const { wrapper, submit, location } = await open('/quero-comprar/adicionar')

    await wrapper.get('#wish-title').setValue('Piranesi')
    await wrapper.get('#wish-authors').setValue('Susanna Clarke;')
    await submit()

    const sent = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST')!
    expect(JSON.parse(String(sent[1]!.body))).toEqual({
      title: 'Piranesi',
      authors: ['Susanna Clarke'],
      desiredEdition: null,
      link: null,
      note: null,
    })
    expect(location()).toBe('/quero-comprar')
  })

  it('registers the copy of an acquired wish, already filled in', async () => {
    const fetchMock = stubBackend()
    const { wrapper, submit, location } = await open('/quero-comprar/5/adquirir')

    expect(wrapper.get<HTMLInputElement>('#title').element.value).toBe('Piranesi')
    await submit()

    expect(changes(fetchMock)).toEqual(['POST /api/wishes/5/acquisition'])
    expect(location()).toBe('/quero-comprar')
  })
})
