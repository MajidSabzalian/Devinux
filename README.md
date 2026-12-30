# Devinux UI Toolkit

Typed, RTL-aware UI components for modern web applications. Every component is a small
TypeScript class that renders plain DOM — no framework, no runtime dependencies.

Every component class extends the `d` DOM wrapper (`devinux extends d`), so a rendered
component is itself a jQuery-style wrapper over its root element.

- Version: **1.20.1**
- License: **MIT** (free and open source for everyone)
- Output: native ES modules (`ES2022`) + `.d.ts` declarations
- Styles: one compiled stylesheet with light, dark and RTL support

## Contents

```
devinux-1.20.1/
├── dist/
│   ├── base/
│   │   ├── devinux.js          # shared base class, `_d()` DOM helper, events
│   │   └── variable.js         # shared tokens/constants
│   └── controls/
│       ├── devinuxButton.js
│       ├── devinuxCheckBox.js
│       ├── devinuxCheckBoxList.js
│       ├── devinuxColorChooser.js
│       ├── devinuxComboBox.js
│       ├── devinuxContextMenu.js
│       ├── devinuxDatePicker.js
│       ├── devinuxDockManager.js
│       ├── devinuxFileBrowser.js
│       ├── devinuxGridView.js
│       ├── devinuxListBox.js
│       ├── devinuxMenuBar.js
│       ├── devinuxNotifyCenter.js
│       ├── devinuxPage.js
│       ├── devinuxPanel.js
│       ├── devinuxPropertyInfo.js
│       ├── devinuxRadioBox.js
│       ├── devinuxRadioBoxList.js
│       ├── devinuxSlider.js
│       ├── devinuxTabControl.js
│       ├── devinuxTextBox.js
│       ├── devinuxTreeView.js
│       └── dock/
│           ├── core/
│           ├── interaction/
│           ├── layout/
│           └── ui/
├── styles/
│   ├── default.css             # compiled stylesheet
│   ├── default.scss            # SCSS source
│   └── iransans/               # bundled IRANSans webfont (woff2, woff, ttf, eot)
├── package.json
├── LICENSE
└── README.md
```

Every `.js` file ships with its matching `.d.ts` and `.js.map`. The stylesheet declares
the IRANSans `@font-face` rules and uses it through `--font-family-sans`, so keep the
`styles/iransans/` folder next to `default.css`.

## Quick start

```html
<link rel="stylesheet" href="./styles/default.css">

<script type="module">
  import { devinuxButton } from './dist/controls/devinuxButton.js';
  import { devinuxTextBox } from './dist/controls/devinuxTextBox.js';

  const save = devinuxButton.primary({
    label: 'Save changes',
    icon: 'check',
    onClick: () => console.log('saved')
  });

  const email = devinuxTextBox.email({
    placeholder: 'you@example.com',
    required: true
  });

  document.body.appendChild(save.render().get(0));
  document.body.appendChild(email.render().get(0));
</script>
```

`render()` returns a `d` wrapper; use `.get(0)` to get the DOM element. For DOM work outside a
component, import `_d` from the base module as a jQuery-style keyword (see [`_d()` DOM helper](#_d-dom-helper)).
Option classes ship with defaults, so passing a partial object is enough.

## Components

| Component | Category | Module |
| --- | --- | --- |
| Button | Actions | `dist/controls/devinuxButton.js` |
| CheckBox | Selection | `dist/controls/devinuxCheckBox.js` |
| CheckBoxList | Selection | `dist/controls/devinuxCheckBoxList.js` |
| ColorChooser | Input | `dist/controls/devinuxColorChooser.js` |
| ComboBox | Dropdown | `dist/controls/devinuxComboBox.js` |
| ContextMenu | Overlay | `dist/controls/devinuxContextMenu.js` |
| DatePicker | Input | `dist/controls/devinuxDatePicker.js` |
| GridView | Data | `dist/controls/devinuxGridView.js` |
| ListBox | Selection | `dist/controls/devinuxListBox.js` |
| MenuBar | Navigation | `dist/controls/devinuxMenuBar.js` |
| NotifyCenter | Feedback | `dist/controls/devinuxNotifyCenter.js` |
| Page | Layout | `dist/controls/devinuxPage.js` |
| Panel | Layout | `dist/controls/devinuxPanel.js` |
| PropertyInfo | Data | `dist/controls/devinuxPropertyInfo.js` |
| RadioBox | Selection | `dist/controls/devinuxRadioBox.js` |
| RadioBoxList | Selection | `dist/controls/devinuxRadioBoxList.js` |
| Slider | Media | `dist/controls/devinuxSlider.js` |
| TabControl | Navigation | `dist/controls/devinuxTabControl.js` |
| TextBox | Text input | `dist/controls/devinuxTextBox.js` |
| TreeView | Navigation | `dist/controls/devinuxTreeView.js` |
| DockManager | Layout | `dist/controls/devinuxDockManager.js` |
| FileBrowser | Data | `dist/controls/devinuxFileBrowser.js` |

DatePicker ships with a full Persian (Solar Hijri) calendar by default, a switchable
Gregorian mode, range selection, min/max limits, an optional time picker (`showTime`)
and overridable `setValue`/`setRange`/`setTime` setters plus an `afterValueChange()`
hook for subclasses. ComboBox and DatePicker dropdown panels open as fixed overlays.

FileBrowser is a Windows-Explorer-style browser with a folder tree, lazy AJAX loading
via `provider` or a REST `url` (`action` query/JSON requests), inline nested
`children` for static trees, drag & drop uploads with progress and error rows,
multi-select, clipboard copy/cut/paste, move, create/rename/delete, custom file-type
icons and a picker mode with `accept` filtering.

Panel is a div-like container with a fully custom scrollbar: vertical, horizontal or both
axes, `auto` visibility that only shows a bar when its axis overflows, auto-hide with an idle
fade-out, smooth thumb animation and `inline` (reserved gutter) or `outline` (floating pill)
appearances with themeable colors.

ColorChooser provides a simple circular point or full-width background display. By default it opens
the native browser/OS color picker; set `nativePicker: false` to open a shared viewport-aware studio
dropdown with Color Palette (32 colors), Color Builder (spectrum, hue, alpha, R/G/B) and History
(last 32 colors in `localStorage` under `devinux:colorchooser:history`).

PropertyInfo is an object property editor: pass an `object` and it renders a two-column key/value
table, auto-detects text, number, boolean (checkbox), enum and color editors, groups nested objects
into expandable `tbody` sections inside one table, supports resizable Key/Value columns and lets
`mapper(path, value, object, defaultEditor)` customize the editor type per property.

Every component inherits the static `from(target, option)` method (jQuery style). Pass an id,
class, CSS selector, `HTMLElement` or `d()` wrapper and the rendered component replaces the
matched element while keeping its id, extra classes and inline styles. Container components
such as Panel move the existing children into the new component when no `content` option is set.

```js
import { devinuxPanel } from './dist/controls/devinuxPanel.js';

const panel = devinuxPanel.from('#sidebar', { height: 320, appearance: 'outline' });
```

## `_d()` DOM helper

`_d()` is a jQuery-style keyword that returns the Devinux `d` wrapper — the same wrapper type
returned by `render()`. Use it instead of `$` so it never collides with jQuery, globals or
native JavaScript/DOM methods: helpers live only on the wrapper and native prototypes are never
patched.

The `devinux` base class itself extends `d`, so every component instance is a wrapper over its
rendered root: `component instanceof d` is `true` and `component.find(...)`, `component.addClass(...)`,
`component.show()`, `component.get(0)` and `_d(component)` all work once the component is rendered.

```js
import { _d } from './dist/base/devinux.js';

const box = _d('#content'); // id, class, CSS selector, HTMLElement, d wrapper or HTML string

box.addClass('is-ready')
   .append('<span class="badge">New</span>')
   .find('.badge')
   .css({ padding: '2px 8px', borderRadius: '999px' });

_d('<span class="hint">Saved</span>').insertAfter('#toolbar');
_d('#notice').on('click', '.close', event => {
  _d(event.currentTarget).closest('.card').remove();
});

const width = _d('#content').width();
```

Supported jQuery-style method groups:

- **Traversal:** `find`, `children`, `parent`, `parents`, `parentsUntil`, `closest`, `siblings`,
  `next`, `prev`, `nextAll`, `prevAll`, `nextUntil`, `prevUntil`, `first`, `last`, `eq`, `slice`,
  `filter`, `not`, `has`, `is`, `add`, `index`.
- **Manipulation:** `append`, `prepend`, `before`, `after`, `appendTo`, `prependTo`, `insertAfter`,
  `insertBefore`, `replaceWith`, `replaceAll`, `wrap`, `wrapInner`, `wrapAll`, `unwrap`, `clone`,
  `remove`, `detach`, `empty`.
- **Attributes and styles:** `addClass`, `removeClass`, `toggleClass`, `hasClass`, `attr`,
  `removeAttr`, `prop`, `removeProp`, `data`, `removeData`, `css`, `html`, `text`, `val`, `width`,
  `height`, `innerWidth`, `innerHeight`, `outerWidth`, `outerHeight`, `offset`, `position`,
  `scrollTop`, `scrollLeft`, `show`, `hide`, `toggle`.
- **Events:** `on` (including delegated selectors, event maps and namespaces), `one`, `off`,
  `trigger`.
- **Storage/iteration:** `get`, `toArray`, `each`, `length`.

Selector strings use `document.querySelectorAll`, so elements must already be attached to the
document; pass an element or `d` wrapper for detached subtrees.

## Demo pages

The site pages under `site/` are plain HTML pages powered by the compiled
modules in `dist/`:

| Page | Source | Description |
| --- | --- | --- |
| `site/index.html` | static | Landing page with a live component preview |
| `site/demo.html` | `src/demo.ts` | Component explorer with variants, states and live samples |
| `site/dashboard.html` | `src/dashboard.ts` | RTL Persian CRM dashboard demo built from the toolkit |
| `site/docs.html` | `src/docs.ts` | Component reference with options, methods, events and previews |
| `site/start.html` | static | Download and setup guide |

Every system message (toasts and alerts) in the dashboard flows through NotifyCenter.

The dashboard demo combines MenuBar, Button, TextBox, ComboBox, CheckBox, CheckBoxList,
RadioBoxList, ListBox, Slider, Page (new-lead modal), TabControl, GridView and
NotifyCenter (toasts) in one data-rich RTL layout, with light and dark themes.

Every page keeps its own skin in a separate stylesheet next to the toolkit CSS
(`src/styles/index.css`, `demo.css`, `docs.css`, `start.css`, `dashboard.css`) and loads
Font Awesome locally from `src/styles/faw/css/all.min.css`, so no inline `<style>` blocks
or CDN requests are needed.

## Build from source

The sources live in `src/`. TypeScript is compiled to `dist/` and the SCSS to
`src/styles/default.css`.

```bash
npm install
npm run build      # tsc + sass
npm run watch      # recompile TypeScript on change
```

The download page serves `downloads/devinux-<version>.zip`; regenerate it after a build with:

```bash
npm run pack
```

## License

Devinux is free and open source software released under the [MIT License](./LICENSE).
You may use, copy, modify, merge, publish, distribute, sublicense and sell copies of the
toolkit, provided the copyright notice and permission notice are included in all copies.

## Change history

Every release records its changes in `docs/Agents/<version>.md` (one Markdown file per version,
for example `docs/Agents/1.20.1.md`) and in `docs/log.json`. Models and contributors should read the
relevant `Agents/<version>.md` files to understand what changed in each version.

## Notes

- Modules are ES modules; serve the folder over HTTP (for example `npx serve`) if your
  browser blocks module loading from `file://`.
- Import only the component modules you need — each file is standalone.
- Shared options (`rtl`, `dir`, `className`, `style`, `disabled`) are available on every
  interactive component.
