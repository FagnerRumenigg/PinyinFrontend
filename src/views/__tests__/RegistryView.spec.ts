import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'

import App from '@/App.vue'
import { routes } from '@/router'

const SERIES = {
  name: 'Vinland',
  editionName: null,
  authors: ['Makoto Yukimura'],
  type: 'MANGA',
  publisher: 'Panini',
  volumes: 12,
}

/** The service: lists answer by path and each change takes the next answer. */
function serve(...answers: Response[]) {
  return serveSeries(SERIES, ...answers)
}

function serveSeries(series: object, ...answers: Response[]) {
  const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
    if (init?.method === 'PUT' || init?.method === 'DELETE') {
      return answers.shift() ?? new Response(null, { status: 204 })
    }
    const url = String(input)
    const items = url.includes('/series/registry')
      ? [series]
      : url.includes('/people')
        ? [{ name: 'Ana', loans: 2, openLoans: 1 }]
        : url.includes('/authors')
          ? [{ name: 'Naoki Urasawa', books: 1 }]
          : []
    return Response.json({ items, totalElements: items.length, totalPages: 1 })
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

async function open(address: string) {
  // The welcome of the first opening would be in front of the screen
  localStorage.setItem('welcomeSeen', 'true')
  const router = createRouter({ history: createMemoryHistory(), routes })
  await router.push(address)
  const wrapper = mount(App, { global: { plugins: [router] }, attachTo: document.body })
  await flushPromises()
  const press = async (label: string) => {
    await wrapper.get(`[aria-label="${label}"]`).trigger('click')
    await flushPromises()
  }
  const submit = async () => {
    await wrapper.get('dialog form').trigger('submit')
    await flushPromises()
  }
  return { wrapper, press, submit }
}

const sent = (fetchMock: ReturnType<typeof serve>, method: string) =>
  fetchMock.mock.calls.filter(([, init]) => init?.method === method)

afterEach(() => {
  vi.unstubAllGlobals()
  localStorage.clear()
  document.body.innerHTML = ''
})

describe('RegistryView', () => {
  it('lists the series with what their volumes share', async () => {
    const fetchMock = serve()

    const { wrapper } = await open('/cadastros')

    expect(fetchMock).toHaveBeenCalledWith('/api/series/registry?page=0&size=10', { method: 'GET' })
    expect(wrapper.text()).toContain('Makoto Yukimura · Mangá · Panini · 12 volumes')
  })

  it('changes a series and asks before joining it with another', async () => {
    const refusal = Response.json(
      { message: 'Já existe “Monster”. Confirme para juntar os dois.', fields: [] },
      { status: 409 },
    )
    const fetchMock = serve(refusal)
    const { wrapper, press, submit } = await open('/cadastros')

    await press('Editar Vinland')
    await wrapper.get('#series-name').setValue('Monster')
    await submit()
    expect(wrapper.get('dialog').text()).toContain('Juntar as duas')
    await submit()

    const [first, second] = sent(fetchMock, 'PUT')
    expect(first![0]).toBe('/api/series/registry?name=Vinland')
    expect(JSON.parse(first![1]!.body as string)).toEqual({
      name: 'Monster',
      editionName: null,
      authors: ['Makoto Yukimura'],
      type: 'MANGA',
      publisher: 'Panini',
      merge: false,
    })
    expect(JSON.parse(second![1]!.body as string).merge).toBe(true)
    expect(wrapper.find('dialog').exists()).toBe(false)
  })

  it('tells the editions of a series apart, when showing and when changing', async () => {
    const fetchMock = serveSeries({ ...SERIES, editionName: 'Deluxe' })
    const { wrapper, press, submit } = await open('/cadastros')
    expect(wrapper.get('.entries .edition-tag').text()).toBe('Deluxe')

    await press('Excluir Vinland (Deluxe)')
    await submit()

    expect(sent(fetchMock, 'DELETE')[0]![0]).toBe(
      '/api/series/registry?name=Vinland&editionName=Deluxe',
    )
  })

  it('renames an author', async () => {
    const fetchMock = serve()
    const { wrapper, press, submit } = await open('/cadastros?aba=autores')

    await press('Editar Naoki Urasawa')
    await wrapper.get('#entry-name').setValue(' Urasawa ')
    await submit()

    const [change] = sent(fetchMock, 'PUT')
    expect(change![0]).toBe('/api/authors?name=Naoki+Urasawa')
    expect(change![1]!.body).toBe(JSON.stringify({ name: 'Urasawa', merge: false }))
    expect(wrapper.text()).toContain('“Urasawa” foi salvo.')
  })

  it('deletes a series only after the confirmation, which counts the volumes', async () => {
    const fetchMock = serve()
    const { wrapper, press, submit } = await open('/cadastros')

    await press('Excluir Vinland')
    expect(wrapper.get('dialog').text()).toContain('12 exemplares')
    expect(sent(fetchMock, 'DELETE')).toHaveLength(0)
    await submit()

    expect(sent(fetchMock, 'DELETE')[0]![0]).toBe('/api/series/registry?name=Vinland')
  })

  it('does not offer to delete a person who still has a copy', async () => {
    serve()
    const { wrapper, press } = await open('/cadastros?aba=pessoas')

    await press('Excluir Ana')

    const dialog = wrapper.get('dialog')
    expect(dialog.text()).toContain('empréstimo em aberto')
    expect(dialog.findAll('button').map((button) => button.text())).not.toContain('Excluir')
  })
})
