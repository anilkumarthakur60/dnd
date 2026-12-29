---
'@anil-labs/dnd-core': patch
'@anil-labs/dnd-react': patch
'@anil-labs/dnd': patch
'@anil-labs/dnd-solid': patch
'@anil-labs/dnd-element': patch
---

Accessibility fixes for keyboard mode. **Screen reader output changes:**

- The container is now a `list` and items are `listitem`, replacing `option` without a `listbox`. `aria-grabbed` is removed.
- `ariaLabel` now names the list itself, and also applies the list roles without `keyboard`.
- Space and Enter on a button, link or field inside an item now activate it instead of picking the item up.
