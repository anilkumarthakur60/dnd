# @anil-labs/dnd-react

## 0.1.2

### Patch Changes

- 2177d41: Accessibility fixes for keyboard mode. **Screen reader output changes:**
  
  - The container is now a `list` and items are `listitem`, replacing `option` without a `listbox`. `aria-grabbed` is removed.
  - `ariaLabel` now names the list itself, and also applies the list roles without `keyboard`.
  - Space and Enter on a button, link or field inside an item now activate it instead of picking the item up.
- Updated dependencies [bed80ac]
- Updated dependencies [628a2f0]
- Updated dependencies [2177d41]
  - @anil-labs/dnd-core@0.1.3

## 0.1.1

### Patch Changes

- fdf9919: Update `repository`, `homepage`, and `bugs` package.json fields to point at the renamed GitHub repo (`anilkumarthakur60/dnd`, previously `vue-dnd`).
- Updated dependencies [fdf9919]
  - @anil-labs/dnd-core@0.1.1
