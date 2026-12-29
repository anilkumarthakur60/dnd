const HANDLE_LIST = 'data-dnd-handles'
const HANDLE = 'data-dnd-handle'

export interface DecorateOptions {
  handle?: string
}

/**
 * Mirrors list options onto the DOM, for what has to be in place before the
 * first interaction: the stylesheet can't know the `handle` selector, and the
 * browser decides whether a touch may scroll before `pointerdown` can react.
 *
 * A MutationObserver keeps the markers current as rows and handles come and go.
 */
export class ListDecorator {
  private observer: MutationObserver | null = null
  private options: DecorateOptions = {}

  constructor(private readonly el: HTMLElement) {}

  update(options: DecorateOptions): void {
    // Bindings push options on every render; only a change needs a new pass.
    if (options.handle === this.options.handle) return
    this.options = { handle: options.handle }
    this.sync()
    this.observe()
  }

  destroy(): void {
    this.update({})
  }

  private observe(): void {
    if (!this.options.handle) {
      this.observer?.disconnect()
      this.observer = null
      return
    }
    if (this.observer || typeof MutationObserver === 'undefined') return
    this.observer = new MutationObserver(() => this.sync())
    // Every attribute is watched: a handle selector may depend on any of them.
    this.observer.observe(this.el, { subtree: true, childList: true, attributes: true })
  }

  /** Only writes what differs, so the observer settles after its own changes. */
  private sync(): void {
    const { handle } = this.options
    this.el.toggleAttribute(HANDLE_LIST, !!handle)

    const wanted = new Set<Element>()
    if (handle) {
      for (const match of this.el.querySelectorAll(handle)) {
        if (this.isOwn(match)) wanted.add(match)
      }
    }
    for (const marked of this.el.querySelectorAll(`[${HANDLE}]`)) {
      if (!wanted.has(marked) && this.isOwn(marked)) marked.removeAttribute(HANDLE)
    }
    for (const match of wanted) {
      if (!match.hasAttribute(HANDLE)) match.setAttribute(HANDLE, '')
    }
  }

  /** Whether `node` sits in one of this list's rows, not a nested list's. */
  private isOwn(node: Element): boolean {
    return node.closest('[data-dnd-index]')?.parentElement === this.el
  }
}
