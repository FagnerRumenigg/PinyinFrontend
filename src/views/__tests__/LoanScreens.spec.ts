import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'

import { routes } from '@/router'

const LOAN = {
  recipient: 'Mariana',
  lentOn: '2026-11-05',
  dueOn: '2026-11-14',
  note: null,
  status: 'OVERDUE',
  closedOn: null,
  outcome: null,
  returnNote: null,
}
const SUMMARY = {
  id: 7,
  title: 'Duna',
  authors: ['Frank Herbert'],
  series: null,
  volume: null,
  fallbackCoverColor: '#333333',
}
const COPY = {
  ...SUMMARY,
  publisher: null,
  notes: null,
  removal: null,
  loan: null,
  collections: [],
}

function pageOf(items: object[]) {
  return { items, totalElements: items.length, totalPages: items.length ? 1 : 0 }
}

/** Answers each request according to its method and address. */
function respond(answer: (path: string, method: string) => object) {
  const fetchMock = vi.fn<typeof fetch>(
    async (path, init) => new Response(JSON.stringify(answer(String(path), init!.method!))),
  )
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function sentBy(fetchMock: ReturnType<typeof respond>) {
  const [path, init] = fetchMock.mock.calls.find(([, options]) => options?.method === 'POST')!
  return { path, body: JSON.parse(init!.body as string) }
}

let unmount = () => {}

async function open(address: string) {
  const router = createRouter({ history: createMemoryHistory(), routes })
  router.push(address)
  await router.isReady()
  const wrapper = mount(RouterView, { global: { plugins: [router] } })
  unmount = () => wrapper.unmount()
  await flushPromises()

  const submit = async () => {
    await wrapper.get('form').trigger('submit')
    await flushPromises()
  }
  return { wrapper, router, submit }
}

afterEach(() => {
  unmount()
  vi.unstubAllGlobals()
})

describe('LendCopyView', () => {
  it('suggests names already used and sends the loan', async () => {
    const fetchMock = respond((path, method) => {
      if (path.startsWith('/api/loans/recipients')) return ['Mariana', 'Marcos']
      return method === 'POST' ? LOAN : COPY
    })
    const { wrapper, router, submit } = await open('/exemplar/7/emprestar')

    await wrapper.get('#recipient').setValue('Mar')
    await flushPromises()
    expect(wrapper.findAll('option').map((option) => option.attributes('value'))).toEqual([
      'Mariana',
      'Marcos',
    ])

    await wrapper.get('#recipient').setValue(' Mariana ')
    await wrapper.get('#lent-on').setValue('2026-11-05')
    await submit()

    expect(sentBy(fetchMock)).toEqual({
      path: '/api/copies/7/loan',
      body: { recipient: 'Mariana', lentOn: '2026-11-05', dueOn: null, note: null },
    })
    expect(router.currentRoute.value.path).toBe('/exemplar/7')
  })

  it('goes back to the details of a copy that is already lent', async () => {
    respond(() => ({ ...COPY, loan: LOAN }))

    const { router } = await open('/exemplar/7/emprestar')

    expect(router.currentRoute.value.path).toBe('/exemplar/7')
  })
})

describe('CopyDetailsView of a lent copy', () => {
  it('shows who has it and asks what happened before removing', async () => {
    respond(() => ({ ...COPY, loan: LOAN }))
    const { wrapper, submit } = await open('/exemplar/7')

    expect(wrapper.text()).toContain('Emprestado')
    expect(wrapper.text()).toContain('Mariana')
    expect(wrapper.text()).toContain('Em atraso')

    await wrapper.get('button.remove').trigger('click')
    const fetchMock = respond(() => pageOf([]))
    await wrapper.get('input[value="NOT_RETURNED"]').setValue(true)
    await submit()

    expect(sentBy(fetchMock).body).toMatchObject({ loanOutcome: 'NOT_RETURNED' })
  })

  it('stamps the cover while the copy is lent', async () => {
    respond(() => ({ ...COPY, loan: LOAN }))
    const { wrapper } = await open('/exemplar/7')

    expect(wrapper.get('.rubber-stamp').text()).toBe('Emprestado')
  })

  it('leaves the cover of a copy at home without a stamp', async () => {
    respond(() => COPY)
    const { wrapper } = await open('/exemplar/7')

    expect(wrapper.find('.rubber-stamp').exists()).toBe(false)
  })
})

describe('LoansView', () => {
  it('lists the open loans and registers a return', async () => {
    let lent = [{ copy: SUMMARY, loan: LOAN }]
    const fetchMock = respond((_, method) => {
      if (method === 'POST') {
        lent = []
        return LOAN
      }
      return pageOf(lent)
    })
    const { wrapper, submit } = await open('/emprestados')

    const row = wrapper.get('tbody tr').text()
    expect(row).toContain('Mariana')
    expect(row).toContain('14/11/2026')
    expect(row).toContain('Em atraso')
    expect(wrapper.get('nav a').text()).toBe('Em aberto (1)')

    await wrapper.get('[aria-label="Registrar devolução de Duna"]').trigger('click')
    await wrapper.get('#returned-on').setValue('2026-11-20')
    await submit()

    expect(sentBy(fetchMock)).toEqual({
      path: '/api/copies/7/loan/return',
      body: { returnedOn: '2026-11-20', note: null },
    })
    expect(wrapper.text()).toContain('Nenhum livro emprestado')
  })

  it('shows the history filtered by how it ended', async () => {
    const closed = { ...LOAN, status: null, closedOn: '2026-11-17', outcome: 'NOT_RETURNED' }
    const fetchMock = respond(() => pageOf([{ copy: SUMMARY, loan: closed }]))

    const { wrapper } = await open('/emprestados?aba=historico&encerramento=NOT_RETURNED')

    expect(fetchMock.mock.calls.map(([path]) => path)).toContain(
      '/api/loans/history?page=0&size=10&outcome=NOT_RETURNED',
    )
    expect(wrapper.get('tbody tr').text()).toContain('Sem devolução')
    expect(wrapper.get('tbody tr').text()).toContain('17/11/2026')
  })
})
