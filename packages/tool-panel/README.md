# Tool panel

A small, portable React kit for tool control panels: sliders, toggles, selects, inputs, steppers, swatches, and the panel chrome around them. Built from the "Tool UI" components in Figma (Portfolio Core 2026). It imports nothing from the app it sits in and is intended to move into MPDS.

## What's in the kit

```
packages/tool-panel/
  index.ts          the public API, one file
  tokens.css        default Light and Dark token values (the only raw values in the kit)
  tool-panel.css    all component styles, written against --tp-* tokens
  src/              components
  src/icons/        MPDS icons as React components, plus the untouched SVG exports
  demo/             cover-generator demo (the only place example content lives)
```

| Component | Purpose |
| --- | --- |
| `Panel` | Container. `width` (default 320), `theme` (`"light"` or `"dark"`). |
| `PanelHeader` | Title and an optional reset-all button (`onReset`). |
| `PanelFooter` | Slot for actions at the bottom of a panel. |
| `Section` | Collapsible section with chevron and a `summary` shown when collapsed. Controlled (`open`, `onOpenChange`) or uncontrolled (`defaultOpen`). |
| `Group` | Stack of rows with 1px dividers and a small radius. |
| `Nested` | Indented rows that render only while `open` is true. Put it after the toggle that drives it. |
| `SliderRow` | The whole row is the track. `label, value, min, max, step, format, parse, onChange`. |
| `ToggleRow` | Label and switch. `checked, onChange`. |
| `SelectRow` | Listbox. `variant="text"` or `"color"` (swatch, name, hex). `options: { value, label, color?, hex? }[]`. |
| `InputRow` | Text field. `layout="inline"` or `"stacked"`, `multiline` for a textarea, `truncate="middle"` to keep the end of a long value visible. |
| `MiddleTruncate` | Text that truncates in the middle so a file extension stays visible. Used by `ImageRow` for the name. |
| `StepperRow` | Minus, editable number, plus. `min, max, step`. |
| `ImageRow` | Full-bleed thumbnail, name, source line, replace and remove. `onReplace(file)`, `onRemove`. 56px tall. |
| `SwatchRow` | Radio group of colour swatches. `options: { value, color, label }[]`. |
| `Button` | `variant="primary"` or `"secondary"`, optional `icon`. |
| `Hint` | Muted helper text under a group. |
| Icons | `IconReset, IconChevronDown, IconChevronRight, IconChevronUpDown, IconUpload, IconDownload, IconClose, IconMinus, IconPlus`. |

Every control is controlled (`value` and `onChange`) and holds no tool logic. Labels, option lists and swatch colours all arrive as props.

```tsx
import { Panel, PanelHeader, Section, Group, SliderRow, ToggleRow } from "packages/tool-panel";
import "packages/tool-panel/tokens.css";
import "packages/tool-panel/tool-panel.css";

<Panel theme="dark">
  <PanelHeader title="Blur" onReset={reset} />
  <Section title="Shape">
    <Group>
      <SliderRow label="Radius" value={radius} min={0} max={100} format={(v) => `${v}px`} onChange={setRadius} />
      <ToggleRow label="Mirror" checked={mirror} onChange={setMirror} />
    </Group>
  </Section>
</Panel>
```

### Keyboard

- **SliderRow**: arrows step, Shift+arrow steps by 10, Page Up/Down step by 10, Home/End go to min/max, Enter opens the value for typing (Enter commits, Escape cancels). Drag anywhere on the row; hold Shift for fine adjustment.
- **SelectRow**: Enter, Space or arrows open; arrows, Home, End and typeahead move; Enter selects; Escape closes.
- **SwatchRow**: arrows move and select, Home/End jump.
- **StepperRow**: Arrow Up/Down step, Shift steps by 10.
- **ToggleRow, Section, Button**: Enter or Space.

All controls show a 2px focus ring on keyboard focus.

## Token contract

Components read only these custom properties. `tokens.css` supplies defaults that mirror Figma; a host can skip that file and define the same names from its own source.

**Colour (per theme)**

| Token | Used for | Light | Dark |
| --- | --- | --- | --- |
| `--tp-surface-default` | Panel, menu | `#ffffff` | `#0b0c0d` |
| `--tp-surface-subtle` | Rows | `#f4f5f6` | `#1f2223` |
| `--tp-surface-recessed` | Fields, hover | `#e5e8e9` | `#35393b` |
| `--tp-surface-track` | Switch off, thumbnail, slider handle at rest | `#bfc6ca` | `#7c8387` |
| `--tp-surface-inverse` | Primary button | `#0b0c0d` | `#ffffff` |
| `--tp-surface-fill` | Slider fill | `#0b0c0d14` | `#ffffff14` |
| `--tp-border-default` | Borders | `#0b0c0d29` | `#f6f5f429` |
| `--tp-border-subtle` | Row dividers, drawn over rows and fills | `#0b0c0d0f` | `#0b0c0d73` |
| `--tp-foreground-primary` | Text, icons, switch on | `#0b0c0d` | `#ffffff` |
| `--tp-foreground-muted` | Values, hints | `#70777b` | `#747b7f` |
| `--tp-foreground-on-inverse` | Primary button text | `#ffffff` | `#0b0c0d` |
| `--tp-focus-ring` | Focus outline | foreground-primary | foreground-primary |

**Shared**

- Radius: `--tp-radius-xs` 2px, `--tp-radius-sm` 4px, `--tp-radius-md` 8px, `--tp-radius-pill` 80px
- Font: `--tp-font-sans` (one family; there is no mono)
- Figures in values: `--tp-numeric` (`lining-nums tabular-nums`)
- Text: `--tp-text-sm-size` 14px, `--tp-text-xs-size` 12px, `--tp-text-2xs-size` 10px, `--tp-text-weight`, `--tp-text-leading`, `--tp-text-tracking`
- Button: `--tp-button-sm-size` 14px, `--tp-button-md-size` 16px, `--tp-button-weight`, `--tp-button-leading`, `--tp-button-tracking`
- Effects: `--tp-shadow-menu`

**Theming.** Light is the default. Dark applies under `[data-tp-theme="dark"]`, which `<Panel theme="dark">` sets; a host can also set the attribute on any ancestor. To follow the system setting, read `prefers-color-scheme` in the host and pass the result as `theme`.

**Fonts.** The kit loads no fonts. The stack names Universal Sans Display, then system fonts. The host loads the font; the demo uses the copy installed on the machine through `local()` sources, so no font files sit in the repo.

**Host CSS.** Styles are prefixed `tp-` and reset `button`, `input` and `textarea` inside `.tp-panel`, so global form styles in the host do not leak in.

## Requirements

- React 19
- [`torph`](https://www.npmjs.com/package/torph) (MIT, no dependencies) for morphing value and summary text, used through one internal wrapper (`src/MorphText.tsx`)
- A browser with the Popover API (`SelectRow` menu) and `field-sizing: content` (auto-growing stacked textarea; without it the textarea keeps a fixed height)

## Demo

`demo/CoverGeneratorDemo.tsx` recreates the cover-generator panel in both themes from one shared state object. In this repo it is mounted at `/tool-panel-demo` (unlinked, noindex) by `app/tool-panel-demo/page.tsx`, the only file outside this folder that touches the kit.

## Still needed to publish as a package

1. A `package.json`: name (for example `@mattplays/tool-panel`), `exports` for `.`, `./tokens.css` and `./tool-panel.css`, `sideEffects: ["*.css"]`, `react` and `react-dom` as peer dependencies, `torph` as a dependency.
2. A build step (tsup or similar) that emits ESM and `.d.ts` and keeps the `"use client"` directives.
3. A decision on tokens: keep `--tp-*` and map them to MPDS semantic tokens once those exist, or rename to the MPDS scheme. Today MPDS ships primitives only, so `tokens.css` carries the Figma values directly.
4. A decision on icons: import from the MPDS icon package instead of the nine copies in `src/icons`, once the package exposes the outlined, 2px-stroke variant used here.
5. Tests: unit tests for `snap` and `parseNumber`, interaction tests for slider drag and keyboard, listbox and radio group, plus an automated accessibility pass.
6. Designs for the states Figma does not yet cover (hover, focus, disabled, the select menu), then a pass to match them.
7. Move the demo to a standalone playground or Storybook so the package has no ties to this site.
8. Licence, changelog, versioning, and the registry to publish to (MPDS uses GitHub Packages).
