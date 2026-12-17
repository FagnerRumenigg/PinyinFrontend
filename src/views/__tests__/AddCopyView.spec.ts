import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'

import { routes } from '@/router'

import AddCopyView from '../AddCopyView.vue'

const NO_COLLECTIONS = '{"items":[],"totalElements":0,"totalPages":0}'

/** Suggestions and collections of the fields are answered apart, so that they do not count as calls. */
function stubFetch(fetchMock: typeof fetch) {
  vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
    if (path.startsWith('/api/suggestions')) return new Response('[]')
    if (path.startsWith('/api/collections')) return new Response(NO_COLLECTIONS)
    return fetchMock(path, init)
  })
}

function respondWith(body: object | string, status = 201) {
  const fetchMock = vi.fn<typeof fetch>(
    async () => new Response(typeof body === 'string' ? body : JSON.stringify(body), { status }),
  )
  stubFetch(fetchMock)
  return fetchMock
}

function sentBody(fetchMock: ReturnType<typeof respondWith>) {
  return JSON.parse(fetchMock.mock.calls[0]?.[1]?.body as string)
}

async function openForm(address = '/adicionar') {
  const router = createRouter({ history: createMemoryHistory(), routes })
  router.push(address)
  await router.isReady()
  const wrapper = mount(AddCopyView, { global: { plugins: [router] }, attachTo: document.body })

  const fill = (field: string, value: string) => wrapper.get(`#${field}`).setValue(value)
  const submit = async () => {
    await wrapper.get('form').trigger('submit')
    await flushPromises()
  }
  const titleValue = () => wrapper.get<HTMLInputElement>('#title').element.value
  return { wrapper, router, fill, submit, titleValue }
}

describe('AddCopyView', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    document.body.innerHTML = ''
  })

  it('registers with only the title and goes back to the library', async () => {
    const fetchMock = respondWith({ id: 1, title: 'Duna' })
    const { router, fill, submit } = await openForm()

    await fill('title', '  Duna ')
    await submit()

    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/copies')
    expect(sentBody(fetchMock)).toMatchObject({ title: 'Duna', authors: [], volume: null })
    expect(router.currentRoute.value.path).toBe('/')
  })

  it('starts with what was searched', async () => {
    const { wrapper, titleValue } = await openForm('/adicionar?titulo=Sandman&isbn=9788576573135')

    expect(titleValue()).toBe('Sandman')
    expect(wrapper.get<HTMLInputElement>('#isbn').element.value).toBe('9788576573135')
    expect(wrapper.get('details').attributes('open')).toBeDefined()
  })

  it('converts the optional information', async () => {
    const fetchMock = respondWith({ id: 1, title: 'Locke & Key' })
    const { wrapper, fill, submit } = await openForm()

    await fill('title', 'Locke & Key')
    await fill('authors', 'Joe Hill; Gabriel Rodríguez;')
    await fill('type', 'COMIC')
    await wrapper.get('input[value="numbered"]').setValue()
    await fill('volumeNumber', '2')
    await fill('acquiredOn', '2026-11-20')
    await submit()

    expect(sentBody(fetchMock)).toMatchObject({
      type: 'COMIC',
      authors: ['Joe Hill', 'Gabriel Rodríguez'],
      volume: 2,
      acquiredOn: '2026-11-20',
      publisher: null,
    })
  })

  it('sends zero for a single volume', async () => {
    const fetchMock = respondWith({ id: 1, title: 'Duna' })
    const { wrapper, fill, submit } = await openForm()

    await fill('title', 'Duna')
    await wrapper.get('input[value="single"]').setValue()
    await submit()

    expect(sentBody(fetchMock).volume).toBe(0)
  })

  it('asks for the number of a numbered volume before sending', async () => {
    const fetchMock = respondWith({})
    const { wrapper, fill, submit } = await openForm()

    await fill('title', 'Duna')
    await wrapper.get('input[value="numbered"]').setValue()
    await submit()

    expect(fetchMock).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('Informe o número do volume.')
  })

  it('clears the form to register another one', async () => {
    respondWith({ id: 1, title: 'Duna' })
    const { wrapper, router, fill, titleValue } = await openForm()

    await fill('title', 'Duna')
    await wrapper.get('.another').trigger('click')
    await flushPromises()

    expect(wrapper.get('[role="status"]').text()).toBe('“Duna” foi adicionado.')
    expect(titleValue()).toBe('')
    expect(router.currentRoute.value.path).toBe('/adicionar')
  })

  describe('series', () => {
    const SERIES = {
      name: 'Locke & Key',
      authors: ['Joe Hill', 'Gabriel Rodríguez'],
      type: 'COMIC',
      publisher: 'Panini',
    }
    const valueOf = (form: Awaited<ReturnType<typeof openForm>>, field: string) =>
      form.wrapper.get<HTMLInputElement>(`#${field}`).element.value

    it('suggests the saved series and fills only the empty fields', async () => {
      const fetchMock = respondWith([SERIES], 200)
      const form = await openForm()
      await form.fill('publisher', 'Devir')

      await form.fill('series', 'locke & key')
      await flushPromises()

      expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/series?query=locke+%26+key')
      expect(valueOf(form, 'series')).toBe('Locke & Key')
      expect(form.wrapper.findAll('.name').map((name) => name.text())).toEqual([
        'Joe Hill',
        'Gabriel Rodríguez',
      ])
      expect(valueOf(form, 'type')).toBe('COMIC')
      expect(valueOf(form, 'publisher')).toBe('Devir')
      expect(form.wrapper.text()).toContain('Preenchido a partir de Locke & Key: autores, tipo.')
      expect(form.wrapper.get('details').attributes('open')).toBeDefined()
    })

    it('closes the suggestions once a series is chosen', async () => {
      respondWith([SERIES], 200)
      const form = await openForm()
      const options = () => form.wrapper.findAll('datalist option')

      await form.fill('series', 'Lock')
      await flushPromises()
      expect(options().map((option) => option.attributes('value'))).toEqual(['Locke & Key'])

      await form.fill('series', 'Locke & Key')
      await flushPromises()
      expect(options()).toHaveLength(0)
    })

    it('leaves a new series as typed', async () => {
      respondWith([SERIES], 200)
      const form = await openForm()

      await form.fill('series', 'Locke')
      await flushPromises()

      expect(valueOf(form, 'series')).toBe('Locke')
      expect(form.wrapper.findAll('.name')).toHaveLength(0)
    })

    it('keeps working as plain text when the suggestions fail', async () => {
      respondWith('Bad Gateway', 502)
      const form = await openForm()

      await form.fill('series', 'Uzumaki')
      await flushPromises()

      expect(valueOf(form, 'series')).toBe('Uzumaki')
      expect(form.wrapper.find('datalist option').exists()).toBe(false)
    })

    it('prepares the next volume when registering another one', async () => {
      stubFetch(async (path) =>
        String(path).startsWith('/api/series')
          ? new Response('[]')
          : new Response(JSON.stringify({ id: 1, title: 'Bem-vindo a Lovecraft' }), {
              status: 201,
            }),
      )
      const form = await openForm()
      await form.fill('title', 'Bem-vindo a Lovecraft')
      await form.fill('series', 'Locke & Key')
      await form.wrapper.get('input[value="numbered"]').setValue()
      await form.fill('volumeNumber', '1')
      await form.fill('publisher', 'Panini')
      await form.fill('isbn', '9788576573135')

      await form.wrapper.get('.another').trigger('click')
      await flushPromises()

      expect(form.titleValue()).toBe('')
      expect(valueOf(form, 'volumeNumber')).toBe('2')
      expect(valueOf(form, 'publisher')).toBe('Panini')
      expect(valueOf(form, 'isbn')).toBe('')
    })
  })

  it('shows each error of the back-end under its field', async () => {
    respondWith(
      {
        message: 'Há campos inválidos.',
        fields: [
          { field: 'isbn', message: 'O ISBN deve ter 10 ou 13 dígitos.' },
          { field: 'authors[0]', message: 'Autor inválido.' },
        ],
      },
      400,
    )
    const { wrapper, fill, submit } = await openForm()

    await fill('title', 'Duna')
    await submit()

    expect(wrapper.get('#isbn').attributes('aria-invalid')).toBe('true')
    expect(wrapper.text()).toContain('O ISBN deve ter 10 ou 13 dígitos.')
    expect(wrapper.text()).toContain('Autor inválido.')
    expect(wrapper.get('details').attributes('open')).toBeDefined()
  })

  it('keeps what was typed when the service is down', async () => {
    respondWith('Bad Gateway', 502)
    const { wrapper, router, fill, submit, titleValue } = await openForm()

    await fill('title', 'Duna')
    await submit()

    expect(wrapper.get('[role="alert"]').text()).toContain('O que você preencheu continua aqui.')
    expect(titleValue()).toBe('Duna')
    expect(router.currentRoute.value.path).toBe('/adicionar')
  })

  it('repeats the failed action when trying again', async () => {
    respondWith('Bad Gateway', 502)
    const { wrapper, router, fill, submit, titleValue } = await openForm()
    await fill('title', 'Duna')
    await wrapper.get('.another').trigger('click')
    await flushPromises()
    expect(wrapper.get('button[type="submit"]').text()).toBe('Tentar novamente')

    respondWith({ id: 1, title: 'Duna' })
    await submit()

    expect(router.currentRoute.value.path).toBe('/adicionar')
    expect(titleValue()).toBe('')
    expect(wrapper.get('button[type="submit"]').text()).toBe('Adicionar ao acervo')
  })

  it('does not register twice while saving', async () => {
    const fetchMock = vi.fn<typeof fetch>(() => new Promise(() => {}))
    stubFetch(fetchMock)
    const { wrapper, fill, submit } = await openForm()

    await fill('title', 'Duna')
    await submit()
    await submit()

    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(wrapper.get('fieldset').attributes('disabled')).toBeDefined()
  })
})
