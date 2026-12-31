# Keyboard & Accessibility

Enable `keyboard: true` and every item becomes focusable and reorderable without a pointer:

| Key | Action |
| --- | --- |
| <kbd>Tab</kbd> | Focus the next item. |
| <kbd>Space</kbd> / <kbd>Enter</kbd> | Pick up the focused item (or drop the held item). |
| <kbd>↑</kbd> <kbd>↓</kbd> <kbd>←</kbd> <kbd>→</kbd> | Move the held item one slot. |
| <kbd>Home</kbd> / <kbd>End</kbd> | Move the held item to the start / end. |
| <kbd>Esc</kbd> | Cancel and restore the original position. |

```vue
<Draggable v-model="items" keyboard aria-label="Task list" item-key="id">…</Draggable>
```

## What the engine renders

With keyboard mode on, items carry `tabindex="0"`, `aria-posinset` and `aria-setsize`. The held item also gets the `dnd-keyboard-active` class (a dashed outline by default). Being held is conveyed by the announcements below, not by `aria-grabbed`, which is deprecated.

With `keyboard` or `ariaLabel` set, the engine gives the container `role="list"` and each item `role="listitem"`, and puts `ariaLabel` on the container as its `aria-label`. This also applies to containers you render yourself (`useDraggable`, `createDraggable`, the Svelte action).

- A list is used rather than a `listbox` because an `option` may not contain buttons or links: screen readers can hide them.
- A `role` or `aria-label` you set yourself is left alone. If you declare `role="listbox"`, items get `role="option"`.
- Tables (`tbody`, `tr` and so on) keep their native roles.
- Content inside the container that isn't an item, such as a `header` or `footer` slot, sits inside the list.

## Controls inside an item

Space and Enter on a button, link or form field inside an item go to that control and don't pick the item up. <kbd>Esc</kbd> still cancels a move in progress. The exception is a control that is the drag [`handle`](./handles-and-filters.md), or contains it: that one picks the item up.

## Screen reader browse mode

A list item is not a widget, so a screen reader in browse mode may keep the arrow keys to itself. Switch it to focus (forms) mode to move items.

## Announcements

Grabs, moves, drops and cancels are announced through a shared visually-hidden `aria-live` region  one per document, created on demand. Pass `ariaLabel` (attribute `list-label` on `<dnd-list>`) so announcements name the list:

> "Picked up item 2 of 8 in Task list. Use arrow keys to move, Enter or Space to drop, Escape to cancel."

## Events

Committed keyboard reorders arrive live through the same `update`/`change` events as pointer drags, plus a summary `keyboard-move` event (`onKeyboardMove`) with the original and final index when the item is dropped.

## Pointer cancellation

During pointer drags, <kbd>Esc</kbd> cancels too: order is restored, the ghost animates home, and `onEnd` fires with `cancelled: true`.

## Reduced motion

All FLIP and ghost transitions respect `@media (prefers-reduced-motion: reduce)`; set `animation: 0` to disable them entirely.
