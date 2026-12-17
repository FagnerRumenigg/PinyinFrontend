import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, reactive } from 'vue'

import { emptyDraft } from '@/composables/copyDraft'

import AuthorsAndTypeFields from '../fields/AuthorsAndTypeFields.vue'
import EditionFields from '../fields/EditionFields.vue'

function respond(values: string[]) {
  const fetchMock = vi.fn<typeof fetch>(async () => new Response(JSON.stringify(values)))
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function open(fields: typeof EditionFields | typeof AuthorsAndTypeFields) {
  const draft = reactive(emptyDraft())
  const wrapper = mount(
    defineComponent({
      components: { fields },
      setup: () => ({ draft }),
      template: '<fields v-model="draft" :errors="{}" />',
    }),
  )
  const options = (id: string) =>
    wrapper.findAll(`#${id}-options option`).map((option) => option.attributes('value'))
  const type = async (id: string, value: string) => {
    await wrapper.get(`#${id}`).setValue(value)
    await flushPromises()
  }
  return { draft, options, type }
}

afterEach(() => vi.unstubAllGlobals())

describe('suggested fields', () => {
  it('offers the saved publishers and closes the list after the choice', async () => {
    const fetchMock = respond(['Panini', 'Devir'])
    const { draft, options, type } = open(EditionFields)

    await type('publisher', 'i')
    expect(fetchMock.mock.calls[0]![0]).toBe('/api/suggestions?field=PUBLISHER&query=i')
    expect(options('publisher')).toEqual(['Panini', 'Devir'])

    await type('publisher', 'Panini')
    expect(options('publisher')).toEqual([])
    expect(draft.publisher).toBe('Panini')
  })

  it('suggests the author being written, but not the ones already added', async () => {
    const fetchMock = respond(['Joe Hill', 'Gabriel Rodríguez'])
    const { draft, options, type } = open(AuthorsAndTypeFields)
    draft.authors = ['Joe Hill']

    await type('authors', 'Gab')

    expect(fetchMock.mock.calls[0]![0]).toBe('/api/suggestions?field=AUTHOR&query=Gab')
    expect(options('authors')).toEqual(['Gabriel Rodríguez'])
  })

  it('remains a plain field when the suggestions cannot be loaded', async () => {
    vi.stubGlobal('fetch', vi.fn<typeof fetch>().mockRejectedValue(new TypeError('offline')))
    const { draft, options, type } = open(EditionFields)

    await type('publisher', 'Devir')

    expect(options('publisher')).toEqual([])
    expect(draft.publisher).toBe('Devir')
  })
})
