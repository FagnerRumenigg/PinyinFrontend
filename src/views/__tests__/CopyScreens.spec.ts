import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'

import { routes } from '@/router'
import type { Copy } from '@/types/copy'

const COPY: Copy = {
  id: 7,
  title: 'Bem-vindo a Lovecraft',
  type: 'COMIC',
  authors: ['Joe Hill', 'Gabriel Rodríguez'],
  publisher: 'Panini',
  language: null,
  format: null,
  isbn: null,
  series: 'Locke & Key',
  volume: 1,
  acquiredOn: '2026-11-20',
  notes: 'Reler.',
  fallbackCoverColor: '#333333',
  createdAt: '2026-11-21T10:00:00Z',
  removal: null,
}

function respondWith(body: object, status = 200) {
  const fetchMock = vi.fn<typeof fetch>(async () => new Response(JSON.stringify(body), { status }))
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

  const currentPath = () => router.currentRoute.value.path
  const pressEscape = async () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    await flushPromises()
  }
  const submit = async () => {
    await wrapper.get('form').trigger('submit')
    await flushPromises()
  }
  return { wrapper, currentPath, pressEscape, submit }
}

afterEach(() => {
  unmount()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('CopyDetailsView', () => {
  it('shows what was filled and leaves out the rest', async () => {
    const fetchMock = respondWith(COPY)

    const { wrapper } = await open('/exemplar/7')

    expect(fetchMock).toHaveBeenCalledWith('/api/copies/7', { method: 'GET' })
    expect(wrapper.text()).toContain('Joe Hill · Gabriel Rodríguez')
    expect(wrapper.text()).toContain('Locke & Key · Volume 1')
    expect(wrapper.text()).toContain('Adquirido em 20/11/2026')
    expect(wrapper.findAll('dt').map((term) => term.text())).toEqual(['Tipo', 'Editora'])
  })

  it('closes with Escape', async () => {
    respondWith(COPY)
    const { currentPath, pressEscape } = await open('/exemplar/7')
    // the library, opened next, asks for a page of the collection
    respondWith({ items: [], totalElements: 0, totalPages: 0 })

    await pressEscape()

    expect(currentPath()).toBe('/')
  })

  it('tells when the copy does not exist', async () => {
    respondWith({ message: 'Exemplar 9 não encontrado.', fields: [] }, 404)

    const { wrapper } = await open('/exemplar/9')

    expect(wrapper.get('[role="alert"]').text()).toBe('Exemplar 9 não encontrado.')
    expect(wrapper.text()).toContain('Voltar à biblioteca')
  })
})

describe('EditCopyView', () => {
  it('sends every field and returns to the details', async () => {
    respondWith(COPY)
    const { wrapper, currentPath, submit } = await open('/exemplar/7/editar')
    const fetchMock = respondWith(COPY)

    await wrapper.get('#publisher').setValue('Devir')
    await submit()

    const [path, init] = fetchMock.mock.calls[0]!
    expect(path).toBe('/api/copies/7')
    expect(init?.method).toBe('PUT')
    expect(JSON.parse(init?.body as string)).toMatchObject({
      title: 'Bem-vindo a Lovecraft',
      authors: ['Joe Hill', 'Gabriel Rodríguez'],
      publisher: 'Devir',
      volume: 1,
      acquiredOn: '2026-11-20',
      notes: 'Reler.',
    })
    expect(currentPath()).toBe('/exemplar/7')
  })

  it('leaves without asking when nothing changed', async () => {
    respondWith(COPY)
    const confirm = vi.spyOn(window, 'confirm')
    const { currentPath, pressEscape } = await open('/exemplar/7/editar')

    await pressEscape()

    expect(confirm).not.toHaveBeenCalled()
    expect(currentPath()).toBe('/exemplar/7')
  })

  it('asks before discarding changes', async () => {
    respondWith(COPY)
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    const { wrapper, currentPath, pressEscape } = await open('/exemplar/7/editar')
    await wrapper.get('#title').setValue('Outro título')

    await pressEscape()
    expect(currentPath()).toBe('/exemplar/7/editar')

    confirm.mockReturnValue(true)
    await pressEscape()
    expect(currentPath()).toBe('/exemplar/7')
  })

  it('keeps what was typed when saving fails', async () => {
    respondWith(COPY)
    const { wrapper, currentPath, submit } = await open('/exemplar/7/editar')
    respondWith({ message: 'Falha.', fields: [] }, 500)

    await wrapper.get('#title').setValue('Outro título')
    await submit()

    expect(wrapper.get('[role="alert"]').text()).toContain('Falha.')
    expect(wrapper.get<HTMLInputElement>('#title').element.value).toBe('Outro título')
    expect(currentPath()).toBe('/exemplar/7/editar')
  })
})
