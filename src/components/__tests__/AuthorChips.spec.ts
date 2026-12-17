import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, reactive } from 'vue'

import AuthorChips from '../fields/AuthorChips.vue'

function open(authors: string[] = []) {
  const state = reactive({ authors })
  const wrapper = mount(
    defineComponent({
      components: { AuthorChips },
      setup: () => ({ state, find: async () => [] as string[] }),
      template: '<AuthorChips id="authors" v-model="state.authors" :find="find" />',
    }),
  )
  const input = wrapper.get('input')
  const names = () => wrapper.findAll('.name').map((name) => name.text())
  const write = (text: string) => input.setValue(text)
  return { state, wrapper, input, names, write }
}

describe('AuthorChips', () => {
  it('adds the name when Enter is pressed, without sending the form', async () => {
    const { state, input, write } = open()

    await write('Junji Ito')
    await input.trigger('keydown', { key: 'Enter' })

    expect(state.authors).toEqual(['Junji Ito'])
    expect((input.element as HTMLInputElement).value).toBe('')
  })

  it('adds the name that is left in the field when the person leaves it', async () => {
    const { state, input, write } = open()

    await write('  Junji Ito ')
    await input.trigger('blur')

    expect(state.authors).toEqual(['Junji Ito'])
  })

  it('splits the names pasted with a semicolon', async () => {
    const { state, write } = open()

    await write('Joe Hill; Gabriel Rodríguez')

    expect(state.authors).toEqual(['Joe Hill', 'Gabriel Rodríguez'])
  })

  it('does not add the same name twice, nor a blank one', async () => {
    const { state, input, write } = open(['Junji Ito'])

    await write('junji ito')
    await input.trigger('keydown', { key: 'Enter' })
    await write('   ')
    await input.trigger('blur')

    expect(state.authors).toEqual(['Junji Ito'])
  })

  it('takes a name away with its button', async () => {
    const { state, wrapper, names } = open(['Joe Hill', 'Gabriel Rodríguez'])

    await wrapper.get('[aria-label="Tirar Joe Hill"]').trigger('click')
    await flushPromises()

    expect(state.authors).toEqual(['Gabriel Rodríguez'])
    expect(names()).toEqual(['Gabriel Rodríguez'])
  })

  it('takes the last name away with Backspace only when nothing is being written', async () => {
    const { state, input, write } = open(['Joe Hill', 'Gabriel Rodríguez'])

    await write('Ga')
    await input.trigger('keydown', { key: 'Backspace' })
    expect(state.authors).toHaveLength(2)

    await write('')
    await input.trigger('keydown', { key: 'Backspace' })
    expect(state.authors).toEqual(['Joe Hill'])
  })

  it('adds the name chosen from the list of the browser', async () => {
    const { state, input } = open()

    ;(input.element as HTMLInputElement).value = 'Gabriel Rodríguez'
    await input.trigger('input', { inputType: 'insertReplacementText' })

    expect(state.authors).toEqual(['Gabriel Rodríguez'])
  })
})
