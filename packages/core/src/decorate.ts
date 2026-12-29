const HANDLE_LIST = 'data-dnd-handles'
const HANDLE = 'data-dnd-handle'
/** Marks a `role` / `aria-label` as ours, so an author's is never touched. */
const OWN_ROLE = 'data-dnd-role'
const OWN_LABEL = 'data-dnd-label'

/** Elements whose native table semantics a list role would destroy. */
const TABLE_PARTS = new Set(['TABLE', 'THEAD', 'TBODY', 'TFOOT', 'TR', 'TH', 'TD'])

export interface DecorateOptions {
  handle?: string
  keyboard?: boolean
  ariaLabel?: string
}

function setOwn(el: Element, name: string, marker: string, value: string | null): void {
  const ours = el.hasAttribute(marker)
  if (value === null) {
    if (!ours) return
    el.removeAttribute(name)
    el.removeAttribute(marker)
    return
  }
  if (!ours && el.hasAttribute(name)) return
  if (el.getAttribute(name) !== value) el.setAttribute(name, value)
  if (!ours) el.setAttribute(marker, '')
}

/** Take our markers off a node that is moving to another list. */
export function undecorate(node: Element): void {
  setOwn(node, 'role', OWN_ROLE, null)
  node.removeAttribute(HANDLE)
  for (const handle of node.querySelectorAll(`[${HANDLE}]`)) handle.removeAttribute(HANDLE)
}

/**
 * Mirrors list options onto the DOM, for what has to be in place before the
 * first interaction: the stylesheet can't know the `handle` selector, the
 * browser decides whether a touch may scroll before `pointerdown` can react,
 * and screen readers need roles on containers the engine did not render.
 *
 * A MutationObserver keeps the markers current as rows and handles come and go.
 */
export class ListDecorator {
  private observer: MutationObserver | null = null
  private options: DecorateOptions = {}
  /**
   * The handles this list marked. A row can stop being ours after we marked
   * something in it, once a nested list indexes its own rows.
   */
  private marked = new Set<Element>()

  constructor(private readonly el: HTMLElement) {}

  update({ handle, keyboard, ariaLabel }: DecorateOptions): void {
    const previous = this.options
    // Bindings push options on every render; only a change needs a new pass.
    if (
      handle === previous.handle &&
      !!keyboard === !!previous.keyboard &&
      ariaLabel === previous.ariaLabel
    ) {
      return
    }
    this.options = { handle, keyboard, ariaLabel }
    this.sync()
    this.observe()
  }

  destroy(): void {
    this.update({})
  }

  private observe(): void {
    const { handle, keyboard, ariaLabel } = this.options
    if (!handle && !keyboard && !ariaLabel) {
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
    this.syncHandles()
    this.syncSemantics()
  }

  private syncHandles(): void {
    const { handle } = this.options
    this.el.toggleAttribute(HANDLE_LIST, !!handle)

    const wanted = new Set<Element>()
    if (handle) {
      for (const match of this.el.querySelectorAll(handle)) {
        if (this.isOwn(match)) wanted.add(match)
      }
    }
    for (const node of this.marked) {
      // A node that has left the container is the next list's to manage.
      if (!wanted.has(node) && this.el.contains(node)) node.removeAttribute(HANDLE)
    }
    this.marked = wanted
    for (const match of wanted) {
      if (!match.hasAttribute(HANDLE)) match.setAttribute(HANDLE, '')
    }
  }

  private syncSemantics(): void {
    const { keyboard, ariaLabel } = this.options
    const active = !!keyboard || !!ariaLabel
    const table = TABLE_PARTS.has(this.el.tagName)

    setOwn(this.el, 'role', OWN_ROLE, active && !table ? 'list' : null)
    setOwn(this.el, 'aria-label', OWN_LABEL, ariaLabel || null)

    const containerRole = active ? this.el.getAttribute('role') : null
    const rowRole =
      containerRole === 'list' ? 'listitem' : containerRole === 'listbox' ? 'option' : null
    for (const row of this.el.querySelectorAll(':scope > [data-dnd-index]')) {
      setOwn(row, 'role', OWN_ROLE, TABLE_PARTS.has(row.tagName) ? null : rowRole)
    }
  }

  /** Whether `node` sits in one of this list's rows, not a nested list's. */
  private isOwn(node: Element): boolean {
    return node.closest('[data-dnd-index]')?.parentElement === this.el
  }
}
