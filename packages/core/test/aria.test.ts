import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createSortable } from '../src'
import type { SortableOptions } from '../src'
import { fireKey, flush, installDomShims, makeListHarness, resetSurfaces } from './helpers'

function mount(html: string, options: SortableOptions, tag = 'div') {
  const el = document.createElement(tag)
  el.innerHTML = html
  document.body.appendChild(el)
  let held: number | null = null
  const sortable = createSortable(el, {
    ...options,
    onKeyboardStateChange: (index) => (held = index),
  })
  return { el, sortable, held: () => held }
}

const roles = (el: Element): (string | null)[] =>
  Array.from(el.children, (child) => child.getAttribute('role'))

/** Dispatch a key the way the browser would and report whether it was consumed. */
function press(target: Element, key: string): boolean {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
  target.dispatchEvent(event)
  return event.defaultPrevented
}

beforeEach(() => installDomShims())

afterEach(() => {
  resetSurfaces()
  document.body.innerHTML = ''
})

describe('list semantics', () => {
  it('uses list and listitem, and names the list', async () => {
    const { el } = mount('<div>A</div><div>B</div>', { keyboard: true, ariaLabel: 'Tasks' })
    await flush()
    expect(el.getAttribute('role')).toBe('list')
    expect(el.getAttribute('aria-label')).toBe('Tasks')
    expect(roles(el)).toEqual(['listitem', 'listitem'])
    expect(el.querySelector('[aria-grabbed]')).toBeNull()
  })

  it('never sets aria-grabbed, even while an item is held', async () => {
    const { el } = mount('<div>A</div>', { keyboard: true })
    fireKey(el.firstElementChild!, ' ')
    await flush()
    expect(el.querySelector('[aria-grabbed]')).toBeNull()
  })

  it('applies to a container and rows the user rendered, as useDraggable does', async () => {
    const h = makeListHarness(['A', 'B'], { keyboard: true, ariaLabel: 'Tasks' })
    await flush()
    expect(h.container.getAttribute('role')).toBe('list')
    expect(h.itemEl(1).getAttribute('role')).toBe('listitem')
    h.list.move(0, 1) // the harness re-renders brand new rows
    await flush()
    expect(h.itemEl(1).getAttribute('role')).toBe('listitem')
    h.destroy()
  })

  it('keeps roles and labels the author set', async () => {
    const el = document.createElement('div')
    el.setAttribute('role', 'menu')
    el.setAttribute('aria-label', 'Mine')
    el.innerHTML = '<div role="menuitem">A</div>'
    document.body.appendChild(el)
    const sortable = createSortable(el, { keyboard: true, ariaLabel: 'Theirs' })
    await flush()
    sortable.destroy()
    expect(el.getAttribute('role')).toBe('menu')
    expect(el.getAttribute('aria-label')).toBe('Mine')
    expect(roles(el)).toEqual(['menuitem'])
  })

  it('leaves table semantics alone', async () => {
    const { el } = mount('<tr><td>A</td></tr>', { keyboard: true }, 'tbody')
    await flush()
    expect(el.hasAttribute('role')).toBe(false)
    expect(roles(el)).toEqual([null])
  })

  it('adds nothing without keyboard or ariaLabel, and cleans up afterwards', async () => {
    const { el, sortable } = mount('<div>A</div>', {})
    await flush()
    expect(el.hasAttribute('role')).toBe(false)
    sortable.setOptions({ keyboard: true, ariaLabel: 'Tasks' })
    expect(roles(el)).toEqual(['listitem'])
    sortable.setOptions({})
    expect(el.hasAttribute('role')).toBe(false)
    expect(el.hasAttribute('aria-label')).toBe(false)
    expect(roles(el)).toEqual([null])
  })
})

describe('controls inside a row', () => {
  const html = `<div><span class="text">A</span><button>Delete</button><a href="#x">Open</a><input></div>`

  it.each(['button', 'a', 'input'])('lets Space and Enter reach a nested %s', (selector) => {
    const { el, held } = mount(html, { keyboard: true })
    const control = el.querySelector(selector)!
    expect(press(control, 'Enter')).toBe(false)
    expect(press(control, ' ')).toBe(false)
    expect(held()).toBeNull()
  })

  it('still picks the row up from the row itself and from plain content', () => {
    const { el, held } = mount(html, { keyboard: true })
    expect(press(el.querySelector('.text')!, ' ')).toBe(true)
    expect(held()).toBe(0)
  })

  it('picks the row up from a button that is the drag handle', () => {
    const { el, held } = mount('<div><button class="grip"><b>::</b></button></div>', {
      keyboard: true,
      handle: '.grip',
    })
    expect(press(el.querySelector('.grip')!, 'Enter')).toBe(true)
    expect(held()).toBe(0)
  })

  it('picks the row up from a button holding the handle icon', () => {
    const { el, held } = mount('<div><button><i class="grip">::</i></button></div>', {
      keyboard: true,
      handle: '.grip',
    })
    expect(press(el.querySelector('button')!, 'Enter')).toBe(true)
    expect(held()).toBe(0)
  })

  it('still cancels with Escape from a nested control', () => {
    const { el, held } = mount(html, { keyboard: true })
    press(el.firstElementChild!, ' ')
    press(el.querySelector('button')!, 'Escape')
    expect(held()).toBeNull()
  })
})

describe('existing setups', () => {
  it('gives rows option inside a listbox the author declared', async () => {
    const el = document.createElement('div')
    el.setAttribute('role', 'listbox')
    el.innerHTML = '<div>A</div>'
    document.body.appendChild(el)
    createSortable(el, { keyboard: true })
    await flush()
    expect(roles(el)).toEqual(['option'])
  })

  it('does not carry a role into a grouped list that sets none', async () => {
    const from = mount('<div>A</div>', { keyboard: true, group: 'g' })
    const to = mount('', { group: 'g' })
    await flush()
    const node = from.sortable.list.removeAt(0)!
    to.sortable.list.insertAt(0, node)
    await flush()
    expect(roles(to.el)).toEqual([null])
  })
})
