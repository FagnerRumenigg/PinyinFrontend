import { mount, RouterLinkStub } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import { rememberMoment } from '@/composables/copyMoments'
import type { CopySummary } from '@/types/copy'

import ShelfBook from '../ShelfBook.vue'

const copy = {
  id: 5,
  title: 'Duna',
  authors: [],
  volume: null,
  lent: false,
  coverId: null,
  fallbackCoverColor: '#333333',
} as unknown as CopySummary

function shelve() {
  return mount(ShelfBook, { props: { copy }, global: { stubs: { RouterLink: RouterLinkStub } } })
}

describe('ShelfBook', () => {
  it('shows a new book arriving only the first time', () => {
    rememberMoment(copy.id, 'arrived')

    expect(shelve().classes()).toContain('arriving')
    expect(shelve().classes()).not.toContain('arriving')
  })
})
