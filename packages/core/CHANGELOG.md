# @anil-labs/dnd-core

## 0.1.3

### Patch Changes

- bed80ac: With the `handle` option, only the handle now blocks touch scrolling and text selection and shows the grab cursor. The rest of the row scrolls and selects as usual. Lists without `handle` are unchanged.
- 628a2f0: Fix the `dnd-placeholder` class landing on the wrong item when an adapter renders synchronously (React, Solid and `createSortable`).
- 2177d41: Accessibility fixes for keyboard mode. **Screen reader output changes:**
  
  - The container is now a `list` and items are `listitem`, replacing `option` without a `listbox`. `aria-grabbed` is removed.
  - `ariaLabel` now names the list itself, and also applies the list roles without `keyboard`.
  - Space and Enter on a button, link or field inside an item now activate it instead of picking the item up.

## 0.1.2

### Patch Changes

- 2b71780: Fix flickering in swap mode: an item still animating to its new slot is no longer treated as a swap target.

## 0.1.1

### Patch Changes

- fdf9919: Update `repository`, `homepage`, and `bugs` package.json fields to point at the renamed GitHub repo (`anilkumarthakur60/dnd`, previously `vue-dnd`).
