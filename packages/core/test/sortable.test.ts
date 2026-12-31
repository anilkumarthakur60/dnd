import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createSortable } from '../src'
import type { Sortable } from '../src'
import { firePointer, installDomShims, mockRect, registerSurface, resetSurfaces } from './helpers'

let container: HTMLElement
let sortable: Sortable | null = null

function texts(): string[] {
  return Array.from(container.children).map((c) => c.textContent ?? '')
}

beforeEach(() => {
  installDomShims()
  container = document.createElement('div')
  document.body.appendChild(container)
  for (const label of ['A', 'B', 'C']) {
    const child = document.createElement('div')
    child.textContent = label
    container.appendChild(child)
    mockRect(child, () => {
      const i = Array.prototype.indexOf.call(container.children, child)
      return { left: 0, top: i * 40, width: 100, height: 40 }
    })
  }
  mockRect(container, () => ({ left: 0, top: 0, width: 100, height: 120 }))
  registerSurface(container, () => ({ left: 0, top: 0, width: 100, height: 120 }))
})

afterEach(() => {
  firePointer(document, 'pointerup', 0, 0)
  sortable?.destroy()
  sortable = null
  resetSurfaces()
  document.body.innerHTML = ''
})

describe('createSortable (vanilla DOM)', () => {
  it('indexes children and applies the dnd-item class', () => {
    sortable = createSortable(container, { animation: 0 })
    const children = Array.from(container.children) as HTMLElement[]
    expect(children.map((c) => c.dataset.dndIndex)).toEqual(['0', '1', '2'])
    expect(children.every((c) => c.classList.contains('dnd-item'))).toBe(true)
  })

  it('reorders the real DOM on drag', () => {
    sortable = createSortable(container, { animation: 0 })
    const first = container.children[0] as HTMLElement
    firePointer(first, 'pointerdown', 50, 20)
    firePointer(document, 'pointermove', 50, 30)
    firePointer(document, 'pointermove', 50, 110)
    firePointer(document, 'pointerup', 50, 110)

    expect(texts()).toEqual(['B', 'C', 'A'])
    const children = Array.from(container.children) as HTMLElement[]
    expect(children.map((c) => c.dataset.dndIndex)).toEqual(['0', '1', '2'])
  })

  it('exposes the programmatic API via .list', () => {
    sortable = createSortable(container, { animation: 0 })
    sortable.list.move(0, 2)
    expect(texts()).toEqual(['B', 'C', 'A'])
  })

  it('applies keyboard a11y attributes when enabled', () => {
    sortable = createSortable(container, { animation: 0, keyboard: true })
    const first = container.children[0] as HTMLElement
    expect(first.tabIndex).toBe(0)
    expect(first.getAttribute('role')).toBe('listitem')
    expect(first.getAttribute('aria-setsize')).toBe('3')
  })
})

describe('swap mode during the FLIP animation', () => {
  it('ignores a tile that is still animating under the pointer', () => {
    sortable = createSortable(container, { swap: true, animation: 200 })
    const [a, b] = Array.from(container.children) as HTMLElement[]

    // While its animation runs, B is still painted over its old slot.
    let flying = false
    let finish = (): void => {}
    b.animate = (): Animation => {
      flying = true
      const anim = { onfinish: null as (() => void) | null, oncancel: null }
      finish = () => {
        flying = false
        anim.onfinish?.()
      }
      return anim as unknown as Animation
    }
    mockRect(b, () => {
      const i = Array.prototype.indexOf.call(container.children, b)
      return { left: 0, top: flying ? 40 : i * 40, width: 100, height: 40 }
    })

    firePointer(a, 'pointerdown', 50, 20)
    firePointer(document, 'pointermove', 50, 60)
    expect(texts()).toEqual(['B', 'A', 'C'])
    firePointer(document, 'pointermove', 50, 61)
    expect(texts()).toEqual(['B', 'A', 'C'])
    firePointer(document, 'pointermove', 50, 62)
    expect(texts()).toEqual(['B', 'A', 'C'])

    // Once it has settled, B is a swap target again.
    finish()
    firePointer(document, 'pointermove', 50, 20)
    expect(texts()).toEqual(['A', 'B', 'C'])
  })
})
