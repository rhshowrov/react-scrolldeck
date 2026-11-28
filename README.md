# ScrollDeck

A React horizontal scroll container with mouse drag-to-scroll, native touch
scrolling, keyboard navigation, RTL support, and configurable edge fades.
Use it for filter toolbars, action rows, horizontal navigation, or cards.

**Free and open source under the [MIT license](./LICENSE).**

## Installation

```sh
npm install react-scrolldeck
# or
pnpm add react-scrolldeck
```

Requirements: React 18.2+ or React 19, and **Tailwind CSS v4** in the consuming app.
Tailwind v3 and applications without Tailwind are not supported in this version.
Node 22.13+ is the supported Node environment; contributors should use Node 24
from `.nvmrc`.

### Tailwind CSS v4 setup

Follow the [Tailwind installation guide](https://tailwindcss.com/docs/installation/using-vite)
for your framework. In your app's CSS entry, register the package explicitly:

```css
/* src/styles.css: paths are relative to this stylesheet */
@import "tailwindcss";
@source "../node_modules/react-scrolldeck/dist";
```

Adjust the relative path if your CSS entry is nested more deeply. Tailwind skips
`node_modules` during automatic source detection. The package ships static utility
classes and CSS variables; your Tailwind build generates the CSS. It does not ship
a reset, inject CSS, or require a theme provider.

### Install a local build

```sh
pnpm install --frozen-lockfile
pnpm pack --pack-destination artifacts
```

Then install the generated archive in another app:

```sh
pnpm add /absolute/path/to/react-scrolldeck/artifacts/react-scrolldeck-0.1.0.tgz
```

## Usage

```tsx
import ScrollDeck, { ScrollDeckItem } from "react-scrolldeck";

export function Filters() {
  return (
    <ScrollDeck aria-label="Filters" gap="12px">
      <button type="button">All</button>
      <button type="button">Open</button>
      <ScrollDeckItem minWidth="200px">
        <input aria-label="Search items" />
      </ScrollDeckItem>
    </ScrollDeck>
  );
}
```

Plain children are wrapped in non-shrinking items. Arrays and React fragments
are flattened, including nested and keyed fragments. Keys retain their scope so
reordering keyed fragments preserves child state. `ScrollDeck.Item` and the named
`ScrollDeckItem` export are the same component.

A custom component that returns several siblings is opaque to the parent. Render
those siblings directly, map them in the parent, or make the component represent
one item. ScrollDeck does not call child components to inspect their output.

Default and named `ScrollDeck` exports are identical. Both ESM and CommonJS have
TypeScript declarations and retain the React `"use client"` boundary:

```js
const { ScrollDeck, ScrollDeckItem } = require("react-scrolldeck");
```

## Pointer-accessible navigation

Provide click/tap controls when hiding scrollbars so users can reach content
without dragging. The forwarded ref is the native scrolling `HTMLDivElement`:

```tsx
import { useRef } from "react";
import ScrollDeck from "react-scrolldeck";

export function CardRow() {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <section aria-label="Featured cards">
      <div>
        <button
          type="button"
          aria-controls="featured-cards"
          onClick={() => ref.current?.scrollBy({ left: -240, behavior: "instant" })}
        >
          Scroll left
        </button>
        <button
          type="button"
          aria-controls="featured-cards"
          onClick={() => ref.current?.scrollBy({ left: 240, behavior: "instant" })}
        >
          Scroll right
        </button>
      </div>
      <ScrollDeck id="featured-cards" ref={ref} aria-label="Featured cards">
        <article>First card</article>
        <article>Second card</article>
      </ScrollDeck>
    </section>
  );
}
```

The buttons describe physical left/right movement in both LTR and RTL. Alternatively,
use `hideScrollbar={false}` to retain native scroll controls; scrollbar visibility
still follows the user's browser and operating-system preferences. Keyboard
navigation is available independently.

## Props

| Prop                               | Default             | Target / behavior                                                    |
| ---------------------------------- | ------------------- | -------------------------------------------------------------------- |
| `gap`                              | `"8px"`             | CSS gap between direct items                                         |
| `dragEnabled`                      | `true`              | Enable mouse dragging; touch remains native                          |
| `dragThreshold`                    | `6`                 | Horizontal pixels required to begin a mouse drag                     |
| `keyboardEnabled`                  | `true`              | Built-in keys and automatic Tab stop when overflowing                |
| `scrollStep`                       | `40`                | Pixels moved by Left/Right                                           |
| `showFade`                         | `true`              | Show overflow edge fades                                             |
| `fadeColor`                        | `"#ffffff"`         | Fade surface color; match the surrounding background                 |
| `fadeWidth`                        | `"24px"`            | CSS fade width                                                       |
| `fadeDuration`                     | `160`               | Fade transition in milliseconds                                      |
| `hideScrollbar`                    | `true`              | Set false to retain native scrollbars                                |
| `wrapperClassName`, `wrapperStyle` | Unset               | Explicit outer-wrapper styling slots                                 |
| `className`, `style`               | Unset               | Also style the outer wrapper; explicit wrapper slots take precedence |
| `scrollClassName`, `scrollStyle`   | Unset               | Style the inner scrolling surface                                    |
| `dir`                              | Inherited           | `ltr`, `rtl`, or `auto`; applied to wrapper and surface              |
| `role`                             | `region` when named | Native role on the scrolling surface                                 |
| `tabIndex`                         | Automatic           | Override surface focusability; `-1` removes sequential focus         |
| `aria-label`, `aria-labelledby`    | Unset               | Accessible name for the scroll region                                |
| `ref`                              | Unset               | Native scrolling `HTMLDivElement`                                    |
| Other div attributes and events    | Unset               | Forwarded to the inner scrolling surface                             |

**Slot contract:** `id`, `ref`, accessibility attributes, and events target the
inner scrolling surface. `className` and `style` target the outer wrapper. Prefer
`wrapperClassName` / `wrapperStyle` when you want to make that distinction explicit.
Caller Tailwind classes override conflicting defaults. Numeric threshold, step,
and duration values clamp negatives to zero; non-finite values use defaults.

`ScrollDeck.Item` accepts `minWidth` (default `"max-content"`), `className`, `style`,
native div attributes/events, and a div ref. CSS lengths are strings. Style props
also accept CSS custom properties.

Public CSS variables are `--scrolldeck-gap`, `--scrolldeck-fade-color`,
`--scrolldeck-fade-width`, `--scrolldeck-fade-duration`, and
`--scrolldeck-item-min-width`. Prefer the corresponding props for common changes.

## Interaction and accessibility

- Hold the primary mouse button and drag horizontally. Release, leaving the row,
  window blur, or disabling dragging ends the gesture.
- A completed drag suppresses the accidental mouse click. Fresh mouse clicks and
  keyboard activation remain available.
- Inputs, textareas, selects, editable content, comboboxes, and sliders keep their
  mouse gestures. Use `data-scrolldeck-ignore` on another custom gesture control.
- Touch scrolling remains native, including vertical page scrolling and pinch zoom.
- On the focused surface, Left/Right move physically left/right, Home goes to the
  reading start, and End goes to the reading end. Nested controls retain their keys.
- Provide an accessible name and click/tap navigation when scrollbars are hidden.
  ScrollDeck supplies scrolling, not tab selection or tablist semantics. Consumers
  implementing tabs own tab roles, focus management, selection, and panel relationships.
- Reduced motion disables fade transitions. Match `fadeColor` to dark surfaces
  with a prop or CSS variable.
- Native HTML attributes, refs, custom events, and portal-based children are supported.
  The wrapper clips overflow: render dropdown/calendar overlays through portals.
- Custom gesture handlers run first. `preventDefault()` skips the corresponding
  internal handling, except release cleanup and scroll-state refreshes always run.
- Resize and mutation observers refresh overflow when the viewport, items, or
  content change; listeners and observers are cleaned up on unmount. Without
  ResizeObserver, mutations and window resizing remain available, but CSS-only
  child resizing may need a window resize.

## Example and previews

```sh
pnpm dev
```

This builds and packs the package, refreshes the example's archive dependency,
and starts the example on `http://127.0.0.1:5175`. It includes click navigation,
RTL, editable input, dynamic items, fragments, and scrollbar controls. Restart
`pnpm dev` after library changes to refresh the archive.

Previews:

![ScrollDeck desktop example](https://raw.githubusercontent.com/rhshowrov/react-scrolldeck/main/docs/images/scrolldeck-react-horizontal-scroll-desktop.png)

![ScrollDeck mobile example](https://raw.githubusercontent.com/rhshowrov/react-scrolldeck/main/docs/images/scrolldeck-react-horizontal-scroll-mobile.png)

Images stay in GitHub and are excluded from the npm archive.

## Development and releases

See [CONTRIBUTING.md](./CONTRIBUTING.md) for setup and tests,
[RELEASING.md](./RELEASING.md) for publication steps, and
[CHANGELOG.md](./CHANGELOG.md) for release notes.

```sh
pnpm check:ci       # formatting, build, unit tests, types, exports/SSR, package lint, size
pnpm test:packed    # clean installed-archive consumers: React 18.2 and React 19
pnpm test:browser   # prepare/build the example, then Chromium, Firefox, WebKit, mobile emulation
pnpm release:check  # all release checks; does not publish
```

Before the browser suite, install browsers with `pnpm exec playwright install`.
The release suite needs registry access to install temporary clean consumers.
Browser automation supplements testing on physical touch devices; it does not
prove every operating-system or assistive-technology behavior.

The supported surface is a native horizontal scroll container. Snapping,
autoplay, virtualization, selection state, and data fetching belong to consumers.

## License

[MIT](./LICENSE) © 2026 Rakibul Hasan Showrov.
