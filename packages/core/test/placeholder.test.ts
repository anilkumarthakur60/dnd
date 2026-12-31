import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { firePointer, installDomShims, makeListHarness, resetSurfaces } from './helpers'
import type { Harness } from './helpers'

const lists: Harness[] = []

/** `makeListHarness` renders synchronously, like the React adapter. */
function make(...args: Parameters<typeof makeListHarness>): Harness {
  const harness = makeListHarness(...args)
  lists.push(harness)
  return harness
}

const marked = (h: Harness): string[] =>
  Array.from(h.container.querySelectorAll('.dnd-placeholder'), (el) => el.textContent ?? '')

beforeEach(() => installDomShims())

afterEach(() => {
  firePointer(document, 'pointerup', 0, 0)
  lists.splice(0).forEach((h) => h.destroy())
  resetSurfaces()
})

describe('placeholder with a synchronous afterRender', () => {
  it('stays on the dragged item when it moves within a list', () => {
    const h = make(['A', 'B'])
    firePointer(h.itemEl(0), 'pointerdown', 50, 20)
    firePointer(document, 'pointermove', 50, 70)
    expect(h.items()).toEqual(['B', 'A'])
    expect(marked(h)).toEqual(['A'])
  })

  it('stays on the dragged item in swap mode', () => {
    const h = make(['A', 'B', 'C'], { swap: true })
    firePointer(h.itemEl(0), 'pointerdown', 50, 20)
    firePointer(document, 'pointermove', 50, 100)
    expect(h.items()).toEqual(['C', 'B', 'A'])
    expect(marked(h)).toEqual(['A'])
  })

  it('marks nothing once the item has spilled out of the list', () => {
    const h = make(['A', 'B'], { removeOnSpill: true })
    firePointer(h.itemEl(0), 'pointerdown', 50, 20)
    firePointer(document, 'pointermove', 500, 500)
    expect(h.items()).toEqual(['B'])
    expect(marked(h)).toEqual([])
  })

  it('follows the item back into its source list', () => {
    const h = make(['A', 'B'], { removeOnSpill: true })
    firePointer(h.itemEl(0), 'pointerdown', 50, 20)
    firePointer(document, 'pointermove', 500, 500)
    firePointer(document, 'pointermove', 50, 39)
    expect(h.items()).toEqual(['B', 'A'])
    expect(marked(h)).toEqual(['A'])
  })

  it('follows the item into another list', () => {
    const left = make(['A', 'B'], { group: 'g' })
    const right = make(['C', 'D'], { group: 'g' }, { left: 200 })
    firePointer(left.itemEl(0), 'pointerdown', 50, 20)
    firePointer(document, 'pointermove', 250, 10)
    expect(right.items()).toEqual(['A', 'C', 'D'])
    expect(marked(right)).toEqual(['A'])
    expect(marked(left)).toEqual([])
  })

  it('marks the folded block of a multi-drag', () => {
    const h = make(['A', 'B', 'C', 'D'], { multiDrag: true, sort: true })
    h.list.select([1, 3])
    // Starting outside every item keeps the pointer from reordering the block.
    firePointer(h.itemEl(1), 'pointerdown', 50, 60)
    firePointer(document, 'pointermove', 500, 500)
    expect(h.items()).toEqual(['A', 'B', 'D', 'C'])
    expect(marked(h)).toEqual(['B', 'D'])
  })
})
