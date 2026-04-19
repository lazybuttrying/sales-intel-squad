# Mobile-responsive checklist

What to verify on every page at 375px (iPhone SE) and 768px (iPad portrait). Run through this before shipping any UI change.

## Layout

- [ ] **No horizontal scroll on body.** Only intentional horizontal-scroll containers (heatmap, progress stepper) scroll.
- [ ] Page padding: `px-4 sm:px-6` minimum — tighter on mobile so content doesn't hug the edge with useless inner padding.
- [ ] Vertical padding: `py-8 sm:py-10` or `py-10 sm:py-14` for pages.
- [ ] Max width caps for readability: `max-w-3xl` (text pages like /, /about, /tutorial), `max-w-5xl` (dashboards like /team, /analytics).

## Headings

- [ ] H1 shrinks on mobile: `text-2xl font-bold sm:text-3xl` (or `text-3xl sm:text-4xl` for the home hero).
- [ ] Body text stays at `text-base` — don't shrink prose on mobile, it hurts readability.

## Flex / Grid

- [ ] Rows default to `flex-col`, go `sm:flex-row` only when needed.
- [ ] Grids use `grid gap-N` + `sm:grid-cols-N` — default is always single-column.
- [ ] `flex-wrap gap-3` on rows of buttons so they don't overflow. Never use `whitespace-nowrap` on a button row.

## Nav

- [ ] Logo has a short mobile variant (`SIS`) and full desktop variant (`Sales Intel Squad`).
- [ ] Nav list is horizontally scrollable with hidden scrollbar. Never try to fit all items at 375px.
- [ ] Active state stays visible even when scrolled.

## Tables / Grids of data

- [ ] Tables with >2 fixed columns get `overflow-x-auto` wrapper and `min-w-[XXX]` on inner grid.
- [ ] Heatmap: horizontal scroll with `min-w-[480px]` inner. Header indicates "scroll sideways on mobile".
- [ ] Activity rows stack avatar + content + badge in a single row; badge can wrap below content on very narrow.

## Forms

- [ ] Input + button submit row: `flex-col gap-2 sm:flex-row`.
- [ ] Labels have `mb-1 text-xs` for compact stacking.
- [ ] Textarea: `rows={8}` with `resize-y` so user can grow it.
- [ ] Disclosure (`<details>`): defaults to open when empty, collapsed when filled.

## Touch targets

- [ ] Interactive buttons ≥ 36px tall (`py-2` + `text-sm` works).
- [ ] Tap areas don't overlap — maintain `gap-2` minimum between buttons.

## Truncation / overflow

- [ ] Long URLs: `break-all` or `font-mono` + `truncate` in a `min-w-0 flex-1` parent.
- [ ] Email bodies: `whitespace-pre-wrap` so paragraph structure survives.
- [ ] Tables with long subjects: `truncate` on the subject cell.

## Current status (post-session)

Pages audited and updated:
- `/` — hero text scales, form stacks, Explainer single-column
- `/team` — header stacks on mobile, activity rows work, metrics grid is `sm:grid-cols-3`
- `/analytics` — heatmap has horizontal scroll, metrics grid is `sm:grid-cols-4`, bars render at narrow widths
- `/about` — all Sections single-column on mobile, Row (comparison table) stacks
- `/tutorial` — Step component: 9x9 number circle + `min-w-0 flex-1` content, works down to 320px
- `Nav` — logo has compact `SIS` variant, items horizontally scroll
- `Footer` — already used `flex-col sm:flex-row`
- `EmailPreview` — already used `flex-wrap` everywhere
- `ProgressStepper` — added horizontal scroll + `min-w-[140px]` per item
- `ToneStudio` — footer row is `flex-wrap`

## Pitfalls seen this session

- **Heatmap at 375px** — originally 60px + 9×1fr columns. The grid math made each cell <30px, illegible. Fix: `min-w-[480px]` + `overflow-x-auto` on the container.
- **Nav overflowing** — 5 nav items + 14-char logo never fits on 375px. Fix: short logo + scrollable nav.
- **Fixed `grid-cols-[240px_1fr_80px]` on /analytics lead breakdown** — `240px` was too wide. Stays as `sm:grid-cols-...`; mobile renders as single-column stacked rows which looks fine.

## Related

- [./storage-helpers.md](./storage-helpers.md)
- [../deploy/iterative-checkpoint-loop.md](../deploy/iterative-checkpoint-loop.md)
