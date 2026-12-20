# Design system: responsive and accessible

BrightPath is used on phones by parents between tasks, on Chromebooks and tablets by students,
and on desktops by teachers and leaders. One responsive site serves all of them.

## 1. Principles

1. **Mobile first.** Design the 320px layout, then add columns as space allows.
2. **Calm, not childlike.** A clear, quiet interface for adults and older children. No
   animation for its own sake.
3. **Legible outdoors and at 200% zoom.** Strong contrast, generous spacing, no text in images.
4. **Status is never colour alone.** Every state has an icon and a text label.
5. **The AI is always identified.** A banner or label says when content is AI-generated or
   machine-translated.

## 2. Tokens

Defined as CSS custom properties in `src/app/globals.css` and exposed to Tailwind.

### Colour

| Token | Light | Use |
|---|---|---|
| `--bg` | `#f6f7f9` | Page plane |
| `--surface` | `#ffffff` | Cards, panels |
| `--surface-2` | `#eef1f5` | Inset areas, table headers |
| `--border` | `#d9dee6` | Hairlines |
| `--text` | `#16181d` | Primary text (contrast on surface 17:1) |
| `--text-2` | `#4b5563` | Secondary text (7.5:1) |
| `--brand` | `#1b64be` | Primary actions, links (6.0:1 on white) |
| `--brand-strong` | `#154f96` | Hover, active |
| `--brand-soft` | `#e6f0fd` | Selected backgrounds, focus wash |
| `--accent` | `#0f766e` | Secondary accent, "human" markers |

Status tokens. The fill is for icons and chart marks; the soft background and ink are for badges,
where text wears the ink, not the fill.

| Status | Fill | Soft | Ink | Icon |
|---|---|---|---|---|
| Good | `#0aac23` | `#e7f7ea` | `#14532d` | check-circle |
| Warning | `#fbb315` | `#fff4d6` | `#6b4700` | alert-triangle |
| Serious | `#f18a59` | `#fdebe1` | `#7c2d12` | alert-circle |
| Critical | `#dc3c3d` | `#fde8e8` | `#7f1d1d` | octagon-alert |
| Info | `#257de0` | `#e3eefc` | `#1e3a8a` | info |

Chart colours come from a validated palette (`docs/04` §6). Dark mode is **Later**; the tokens
are structured so it can be added by swapping values under `prefers-color-scheme`.

### Type

System sans throughout: `system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif`.
Base size 16px (1rem); body line height 1.5; headings 1.2.

| Name | Size | Use |
|---|---|---|
| `text-xs` | 0.75rem | Labels on charts, timestamps (never for essential text) |
| `text-sm` | 0.875rem | Secondary text, table cells |
| `text-base` | 1rem | Body |
| `text-lg` | 1.125rem | Card titles |
| `text-xl` | 1.25rem | Section titles |
| `text-2xl` | 1.5rem | Page titles |
| `text-4xl` | 2.25rem | Hero figure (one per view) |

Large standalone numbers use proportional figures; table columns and axis ticks use
`tabular-nums`.

### Space, radius, shadow

- Spacing scale: 4, 8, 12, 16, 24, 32, 48px. Page padding 16px on phones, 24px on tablets, 32px
  on desktop.
- Radius: 8px cards, 6px controls, 999px pills.
- Shadow: one soft level for overlays only. Cards use a hairline border.
- Focus ring: 2px solid `--brand` with a 2px offset, visible on every interactive element.

## 3. Breakpoints and layout

| Name | Width | Layout |
|---|---|---|
| Base | 320-479px | One column. Stat tiles in pairs. Top bar with school name, language and profile. Bottom tab bar with up to five destinations. |
| `sm` | 480-767px | One column with wider padding. |
| `md` | 768-1023px | Two-column grids. Navigation moves to a horizontal tab row under the top bar. |
| `lg` | 1024px and up | Fixed 256px left sidebar; content up to 1200px; three- and four-column grids. |

Rules:

- The page never scrolls horizontally at any width from 320px up (WCAG 1.4.10).
- Touch targets are at least 24×24 CSS pixels (WCAG 2.5.8); primary navigation and form controls
  are at least 44px high.
- Tables become stacked lists below `md`: each row is a card with its column labels as field
  names. No horizontal scroll containers for primary data.
- Charts resize with their container; labels are placed so they do not collide at 320px. When a
  chart cannot be read at that width, the table view is the default.
- Content reflows at 200% zoom (a 1280px desktop becomes 640 CSS pixels) with no loss of function.

**Print.** The app shell (header, sidebar, tab bar and More sheet) is `print:hidden`, so a printed page
is the content only. The substitute hand-off is designed for print: its back link and Print button are
hidden on paper.

## 4. Navigation

- **Skip link** is the first focusable element: "Skip to main content".
- **Desktop:** sidebar with role-specific destinations, current page marked with
  `aria-current="page"`.
- **Mobile:** bottom tab bar with the four most-used destinations and a "More" button that opens
  a sheet with the rest. The bar hides when the on-screen keyboard is open (tutor chat).
- **Top bar:** school name, language switch, notifications count, profile menu with sign out.
- One level of navigation per role. No nested menus.

## 5. Components

| Component | Notes |
|---|---|
| `Button` | Variants: primary, secondary, ghost, danger. Minimum height 44px. Loading state with `aria-busy`. |
| `Card` | Hairline border, 8px radius, 16px padding. Optional title and action. |
| `StatTile` | Label, value, optional delta and caption. Value in proportional figures. |
| `StatusBadge` | Icon + text. Uses status soft and ink tokens. Never colour alone. |
| `DataList` | Table on `md` and up; stacked cards below. Column headers stay associated. |
| `Field` | Visible label above the control, optional hint, error message linked by `aria-describedby`. |
| `AddToCalendarLink` | Plain `<a download>`, never `next/link`; in a list, the item title is an `aria-describedby` description, not part of the link's name. |
| `FormsTable`, `FormDetail` | Staff list and completion view. Status with `StatusBadge`; publish, close, remind and export in one row. |
| `SignForm` | A family's signature: fields, typed name, attestation checkbox. Errors with `role="alert"`. |
| `Banner` | AI disclosure, safety notice, time-limit nudge. Uses `role="status"` or `role="alert"` as appropriate. |
| `EmptyState` | Short explanation and one action. |
| `Sheet` | Mobile bottom sheet with focus trap and Escape to close. |
| `Tabs` | Keyboard arrow navigation, `role="tablist"`. |
| `ChatBubble` | Tutor conversation. Tutor messages are labelled "Study partner (AI)". |

## 6. Charts

Charts are plain SVG components with no chart library, so they render on the server and stay small.
They follow these rules:

- **Pick the form by the job.** A single value is a stat tile. A trend is a line. A comparison of
  magnitudes is ranked horizontal bars. A split of one whole into a few parts is a segmented bar.
- **Colour by job.** One series uses slot 1 blue. Several series use the categorical order
  blue `#257de0`, orange `#f47230`, aqua `#00b894`, yellow `#f2a600`. States use the status
  palette. The palette was checked with the validator for colour-vision separation and contrast.
- **Marks.** Lines 2px; bars at most 24px thick with a 4px rounded data end and a square
  baseline; a 2px surface gap between touching marks; hairline solid gridlines, never dashed.
- **Labels.** A legend is present for two or more series. A single series has no legend; the title
  names it. Direct-label the endpoint or extreme, never every point. Text wears text tokens, not
  the series colour.
- **Interaction.** Hover and keyboard focus show the same tooltip; the hit target is at least
  24px. Tooltips enhance and never gate: every chart has a **Table view** toggle with the same
  numbers.
- **Accessibility.** Each chart has a title, a one-sentence description, and `role="img"` with an
  `aria-label`; the table view is the accessible equivalent.

Charts in this release:

| View | Chart | Form |
|---|---|---|
| Leader dashboard | Attendance rate, last 8 weeks | Line, single series |
| Leader dashboard | Early-warning levels | Segmented bar, status colours, legend with icons and counts |
| Leader dashboard | Chronic absence by student group | Ranked horizontal bars, one hue |
| Leader dashboard | AI use by feature | Ranked horizontal bars, one hue |
| Student dashboard | Mastery by subject | Meter list |
| Teacher class page | Roster and assignments | Tables, stacked as cards on phones |
| Parent child page | Last 20 school days | Attendance strip with a legend |

## 7. Accessibility checklist

Every page is checked against this list, and the automated checks in `e2e/accessibility.spec.ts`
cover the items marked with ✓.

- ✓ One `<h1>` per page; headings nest without skipping levels.
- ✓ Landmarks: header, nav, main, footer (where present).
- ✓ Skip link works and is visible on focus.
- ✓ Every form control has a visible label; errors are announced.
- ✓ Focus is visible; focus order follows the visual order.
- ✓ Colour contrast meets 4.5:1 for text and 3:1 for large text and controls.
- ✓ No horizontal scrolling at 320px.
- ✓ Buttons and links have accessible names that make sense out of context.
- ✓ `prefers-reduced-motion` disables transitions.
- Status is never colour alone.
- Text can be resized to 200% without loss.
- The page `lang` matches the content; translated passages set their own `lang`.
- The tutor conversation is announced politely to screen readers (`aria-live="polite"`).
- Modals and sheets trap focus and restore it on close.

Target: WCAG 2.2 Level AA. The automated checks are a floor, not a substitute for testing with
assistive technology and with real users.
