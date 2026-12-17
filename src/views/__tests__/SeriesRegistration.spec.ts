import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'

import { useNotice } from '@/composables/useNotice'
import { routes } from '@/router'

import AddCopyView from '../AddCopyView.vue'

const NO_COLLECTIONS = '{"items":[],"totalElements":0,"totalPages":0}'

function respondWith(body: object, status = 201) {
  const registration = vi.fn<typeof fetch>(
    async () => new Response(JSON.stringify(body), { status }),
  )
  vi.stubGlobal('fetch', async (path: string, init?: RequestInit) => {
    if (path.startsWith('/api/collections')) return new Response(NO_COLLECTIONS)
    if (path === '/api/series/copies') return registration(path, init)
    return new Response('[]')
  })
  return registration
}

async function openSeriesForm() {
  const router = createRouter({ history: createMemoryHistory(), routes })
  router.push('/adicionar')
  await router.isReady()
  const wrapper = mount(AddCopyView, { global: { plugins: [router] }, attachTo: document.body })
  const choose = (way: string) =>
    wrapper
      .findAll('.ways button')
      .find((button) => button.text() === way)!
      .trigger('click')
  await choose('Cadastrar série')

  const fill = (field: string, value: string) => wrapper.get(`#${field}`).setValue(value)
  const submit = async () => {
    await wrapper.get('form').trigger('submit')
    await flushPromises()
  }
  return { wrapper, router, choose, fill, submit }
}

describe('Series registration', () => {
  beforeEach(() => useNotice().dismiss())

  afterEach(() => {
    vi.unstubAllGlobals()
    document.body.innerHTML = ''
  })

  it('sends the work once, with the number of volumes, and goes back to the library', async () => {
    const registration = respondWith({ registered: 12, skippedVolumes: [] })
    const { router, fill, submit } = await openSeriesForm()

    await fill('title', ' Vinland Saga ')
    await fill('volumes', '12')
    await fill('authors', 'Makoto Yukimura;')
    await submit()

    const body = JSON.parse(registration.mock.calls[0]?.[1]?.body as string)
    expect(body).toMatchObject({
      title: 'Vinland Saga',
      series: null,
      volumes: 12,
      authors: ['Makoto Yukimura'],
    })
    expect(body).not.toHaveProperty('isbn')
    expect(body).not.toHaveProperty('volume')
    expect(body).not.toHaveProperty('price')
    expect(router.currentRoute.value.path).toBe('/')
    expect(useNotice().message.value).toBe('12 volumes de Vinland Saga cadastrados.')
  })

  it('registers the series in the edition typed', async () => {
    const registration = respondWith({ registered: 2, skippedVolumes: [] })
    const { fill, submit } = await openSeriesForm()

    await fill('title', 'Soul Eater')
    await fill('editionName', ' Perfect Edition ')
    await fill('volumes', '2')
    await submit()

    const body = JSON.parse(registration.mock.calls[0]?.[1]?.body as string)
    expect(body.editionName).toBe('Perfect Edition')
    expect(useNotice().message.value).toBe('2 volumes de Soul Eater (Perfect Edition) cadastrados.')
  })

  it('says which volumes were already there', async () => {
    respondWith({ registered: 3, skippedVolumes: [1, 2, 3, 5] })
    const { fill, submit } = await openSeriesForm()

    await fill('title', 'Berserk, edição de luxo')
    await fill('series', 'Berserk')
    await fill('volumes', '7')
    await submit()

    expect(useNotice().message.value).toBe(
      '3 volumes de Berserk cadastrados. Você já tinha os volumes 1 a 3 e 5.',
    )
  })

  it('stays on the form when there was nothing new', async () => {
    respondWith({ registered: 0, skippedVolumes: [1, 2] })
    const { wrapper, router, fill, submit } = await openSeriesForm()

    await fill('title', 'Berserk')
    await fill('volumes', '2')
    await submit()

    expect(router.currentRoute.value.path).toBe('/adicionar')
    expect(wrapper.text()).toContain('Nada foi cadastrado: você já tem os volumes 1 e 2.')
  })

  it.each(['', '0', '201', '2,5'])(
    'asks how many volumes, instead of sending "%s"',
    async (typed) => {
      const registration = respondWith({})
      const { wrapper, fill, submit } = await openSeriesForm()

      await fill('title', 'Berserk')
      await fill('volumes', typed)
      await submit()

      expect(registration).not.toHaveBeenCalled()
      expect(wrapper.text()).toContain('Informe quantos volumes, de 1 a 200.')
    },
  )

  it('keeps what was typed while another way of registering is looked at', async () => {
    const { wrapper, choose, fill } = await openSeriesForm()
    await fill('title', 'Berserk')

    await choose('Cadastro manual')
    expect(wrapper.findAll('#title')).toHaveLength(1)
    expect(wrapper.get<HTMLInputElement>('#title').element.value).toBe('')

    await choose('Cadastrar série')
    expect(wrapper.get<HTMLInputElement>('#title').element.value).toBe('Berserk')
  })
})
