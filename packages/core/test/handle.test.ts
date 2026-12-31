import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSortable } from '../src'
import {
  firePointer,
  flush,
  installDomShims,
  makeListHarness,
  mockRect,
  registerSurface,
  resetSurfaces,
} from './helpers'

function list(html: string): HTMLUListElement {
  const ul = document.createElement('ul')
  ul.innerHTML = html
  document.body.appendChild(ul)
  return ul
}

/** Ids of the elements marked as drag handles. */
const handles = (root: Element): string[] =>
  Array.from(root.querySelectorAll('[data-dnd-handle]'), (el) => el.id)

const row = (id: string): string => `<li><span class="grip" id="${id}">::</span> text</li>`

beforeEach(() => installDomShims())

afterEach(() => {
  firePointer(document, 'pointerup', 0, 0)
  resetSurfaces()
  document.body.innerHTML = ''
})

describe('handle markers for the stylesheet', () => {
  it('marks the container and each handle', async () => {
    const ul = list(row('a') + row('b'))
    createSortable(ul, { handle: '.grip' })
    await flush()
    expect(ul.hasAttribute('data-dnd-handles')).toBe(true)
    expect(handles(ul)).toEqual(['a', 'b'])
  })

  it('marks nothing without a handle option', async () => {
    const ul = list(row('a'))
    createSortable(ul)
    await flush()
    expect(ul.hasAttribute('data-dnd-handles')).toBe(false)
    expect(handles(ul)).toEqual([])
  })

  it('marks handles added after the list was created', async () => {
    const ul = list(row('a'))
    createSortable(ul, { handle: '.grip' })
    ul.insertAdjacentHTML('beforeend', row('b'))
    ul.firstElementChild!.insertAdjacentHTML('beforeend', '<i class="grip" id="late"></i>')
    await flush()
    expect(handles(ul)).toEqual(['a', 'late', 'b'])
  })

  it('unmarks an element that stops matching', async () => {
    const ul = list(row('a'))
    createSortable(ul, { handle: '.grip' })
    await flush()
    ul.querySelector('#a')!.className = ''
    await flush()
    expect(handles(ul)).toEqual([])
  })

  it('can mark the item itself', async () => {
    const ul = list('<li id="a" class="grip">A</li>')
    createSortable(ul, { handle: '.grip' })
    await flush()
    expect(ul.firstElementChild!.hasAttribute('data-dnd-handle')).toBe(true)
  })

  it('follows option changes and cleans up on destroy', async () => {
    const ul = list(`<li><span class="grip" id="a"></span><span class="other" id="b"></span></li>`)
    const sortable = createSortable(ul, { handle: '.grip' })
    await flush()
    sortable.setOptions({ handle: '.other' })
    expect(handles(ul)).toEqual(['b'])
    sortable.setOptions({})
    expect(handles(ul)).toEqual([])
    expect(ul.hasAttribute('data-dnd-handles')).toBe(false)
    sortable.setOptions({ handle: '.grip' })
    sortable.destroy()
    expect(handles(ul)).toEqual([])
    expect(ul.hasAttribute('data-dnd-handles')).toBe(false)
  })

  it('leaves the rows of a nested list to that list', async () => {
    const ul = list(`<li><span class="grip" id="outer"></span><ul>${row('inner')}</ul></li>`)
    createSortable(ul, { handle: '.grip' })
    createSortable(ul.querySelector('ul')!) // a list of its own, without a handle
    await flush()
    expect(handles(ul)).toEqual(['outer'])
  })

  it('marks a list whose container the user rendered, as useDraggable does', async () => {
    const h = makeListHarness(['A'], { handle: 'li' })
    await flush()
    expect(h.container.className).toBe('')
    expect(h.container.hasAttribute('data-dnd-handles')).toBe(true)
    expect(h.itemEl(0).hasAttribute('data-dnd-handle')).toBe(true)
    h.destroy()
  })

  it('still starts a delayed touch drag from the handle', () => {
    vi.useFakeTimers()
    const ul = list(row('a') + row('b'))
    const onStart = vi.fn()
    mockRect(ul, () => ({ left: 0, top: 0, width: 100, height: 80 }))
    registerSurface(ul, () => ({ left: 0, top: 0, width: 100, height: 80 }))
    createSortable(ul, { handle: '.grip', delay: 200, onStart })
    firePointer(ul.querySelector('#a')!, 'pointerdown', 10, 10, { pointerType: 'touch' })
    vi.advanceTimersByTime(200)
    firePointer(document, 'pointermove', 10, 12, { pointerType: 'touch' })
    expect(onStart).toHaveBeenCalledOnce()
    vi.useRealTimers()
  })
})
