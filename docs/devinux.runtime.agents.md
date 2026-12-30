# Devinux Runtime Guide for AI Agents

This file is the **consumer guide** for using the Devinux UI Toolkit in an application.
It is written for AI coding agents: follow the rules below, prefer the documented patterns,
and verify exact option/method signatures in `dist/**/*.d.ts` when in doubt.

- Version: **1.20.1**
- License: **MIT** (free and open source for everyone)
- Runtime: native browser ES modules (`ES2022`), zero runtime dependencies
- Language: TypeScript with `.d.ts` declarations, usable from plain JavaScript
- Styling: `styles/default.css` (or `src/styles/default.css` inside this repository)

---

## 1. Non-negotiable rules

1. **Import compiled ES modules with the `.js` extension.**
   - Components: `import { devinuxButton } from './dist/controls/devinuxButton.js';`
   - Base helpers/types: `import { devinux, d, _d, devinuxEvents } from './dist/base/devinux.js';`
   - Prefer `_d(selector)` as the jQuery-style keyword for DOM work; it returns the same `d` wrapper type as `render()`.
   - Never import `.ts` files from application code.
2. **Load the stylesheet once** before using components:
   - Packaged/download bundle: `<link rel="stylesheet" href="./styles/default.css">`
   - This repository's pages: `<link rel="stylesheet" href="./src/styles/default.css">`
   - Keep `iransans/` next to `default.css`. Load Font Awesome separately only if you use `icon` names.
3. **Instantiate with `new Component({...})` or a documented static factory.**
   - Never call a component class without `new` (for example `devinuxCheckBox({...})` is wrong; use `new devinuxCheckBox({...})` or `devinuxCheckBox.checked({...})`).
   - Options objects are partial: option classes supply defaults, so pass only what you need.
4. **Mount normal components with `render().get(0)`**:
   ```ts
   const button = new devinuxButton({ label: 'Save', icon: 'check' });
   document.body.appendChild(button.render().get(0)!);
   ```
   `render()` returns a `d` wrapper; `.get(0)` returns the root `HTMLElement`.
5. **Exceptions that mount themselves or have dedicated mount methods:**
   - `devinuxPage`: use `.modalTo(...)` for dialogs, `.portalTo(...)` for inline content.
   - `devinuxContextMenu`: `.render()` creates and appends its hidden menu to `document.body`; attach it to a target with the `target` option or `.attachTo(...)`.
   - `devinuxNotifyCenter`: `.notify(...)`/`.success(...)` etc. auto-render and auto-mount to `document.body`; static helpers use a shared hub.
   - `devinuxDockManager`: append `dock.render().get(0)!` to the page.
6. **After static `from()` upgrading, do not call `render()` again.**
   `from()` already renders and replaces the source element; read the root with `.getElement()` (or `component.get$()?.get(0)`) or query the document.
7. **Use option callbacks for events** (`onClick`, `onChange`, `onSelect`, ...).
   Most components also support `component.on(event, handler)` and `devinux:<event>` DOM events for events they emit via `trigger()`.
8. **Support RTL using `rtl: true` and/or `dir: 'rtl'`** as supported by each component.
   `rtl: true` takes precedence and adds the component's `--rtl` class.
9. **Call `destroy()` when removing components with global listeners/timers/overlays**
   (ContextMenu, NotifyCenter, DatePicker, Page, DockManager, Slider, ComboBox, ColorChooser, TreeView, GridView, FileBrowser, Panel).
10. **Treat HTML strings as trusted markup.** `content`/`html` options insert markup as HTML;
    for untrusted user data use text/options fields or create DOM nodes with `textContent`.

---

## 2. Core base API

### `d` DOM wrapper and `_d()` keyword

`_d()` is the jQuery-style entry point (use it instead of `$` so it never collides with
jQuery or globals). It returns the same `d` wrapper type as `component.render()`.
Helpers live only on the wrapper; native prototypes and globals are never patched.

```ts
import { _d } from './dist/base/devinux.js';

const box = _d('#content');      // id, class, CSS selector, HTMLElement, d wrapper or HTML string
const empty = _d();              // empty wrapper
const root = component.render(); // also returns d
const el = root.get(0)!;         // HTMLElement | undefined

box.addClass('is-ready')
   .append('<span class="badge">New</span>')
   .find('.badge')
   .css({ padding: '2px 8px', borderRadius: '999px' });

_d('<span class="hint">Saved</span>').insertAfter('#toolbar');
_d('#notice').on('click', '.close', event => {
  _d(event.currentTarget).closest('.card').remove();
});
```

Method groups (all chainable unless noted):

- **Traversal:** `find`, `children`, `parent`, `parents`, `parentsUntil`, `closest`, `siblings`,
  `next`, `prev`, `nextAll`, `prevAll`, `nextUntil`, `prevUntil`, `first`, `last`, `eq`, `slice`,
  `filter`, `not`, `has`, `is`, `add`, `index`.
- **Manipulation:** `append`, `prepend`, `before`, `after`, `appendTo`, `prependTo`,
  `insertAfter`, `insertBefore`, `replaceWith`, `replaceAll`, `wrap`, `wrapInner`, `wrapAll`,
  `unwrap`, `clone(withDataAndEvents?)`, `remove`, `detach`, `empty`.
  `append`/`prepend`/`before`/`after` accept multiple contents; existing nodes move to the last
  target and are cloned for earlier targets.
- **Attributes/styles:** `addClass`, `removeClass`, `toggleClass`, `hasClass`, `attr`,
  `removeAttr`, `prop`, `removeProp`, `data`, `removeData`, `css`, `html`, `text`, `val`,
  `width`, `height`, `innerWidth`, `innerHeight`, `outerWidth`, `outerHeight`, `offset`,
  `position`, `scrollTop`, `scrollLeft`, `show`, `hide`, `toggle`.
- **Events:** `on(events, handler)`, `on(events, selector, handler)` (delegation),
  `on({ event: handler })`, `one(...)`, `off(...)`, `trigger(event, data?)`.
  Events support whitespace-separated names and `.namespace` suffixes. Handlers are stored per
  element, so `on()` and `off()` work across separate `_d()` wrapper instances.
- **Storage/iteration:** `get(index?)` (negative index supported), `toArray()`,
  `each((index, element) => ...)`, `length`.

Notes:

- Selector strings use `document.querySelectorAll`; the target must already be in the document.
  Pass an element or `d` wrapper for detached subtrees.
- `render()`/`from()` return a `d` wrapper; read the DOM node with `.get(0)`.
- `clone(true)` copies event handlers registered through `_d()`/`d`; `clone()` copies markup only.
- `remove()` cleans registered handlers; `detach()` keeps them.
- HTML strings passed to `_d()`/`append()`/`html()` are trusted markup; use `text()` or DOM
  APIs for untrusted data.

### `devinux` base members

`devinux` extends `d`, so **every component instance is a `d` wrapper over its rendered root**:
`component instanceof d === true`, `_d(component)` returns the same instance, and all `d` helpers
(`find`, `addClass`, `attr`, `css`, `show`, `hide`, `get`, `toArray`, `length`, ...) work directly on
the component after `render()`/`initialize()`. The root node is still `component.getElement()` or
`component.get(0)`.

```ts
component.getElement()        // HTMLElement | null (rendered root)
component.get$()              // d | null (wrapper that produced the root)
component.get(0) / .length    // inherited from d (after render)
component.id                  // component/root id
component.classid             // component type id ('button', 'panel', ...)
component.option              // resolved options object
component.on(event, fn)       // register component (bus) event handler — unchanged
component.on(event, selector, fn) / component.on({ event: fn })  // DOM listener via d
component.off(event, fn?)     // removes component handler(s) and matching DOM bindings
component.trigger(event, data) // trigger handler + DOM CustomEvent `devinux:<event>`
component.setAttr(name, value) / getAttr(name)
component.addClass(name) / removeClass(name) / toggleClass(name)
component.setStyle(property, value)
component.destroy()
```

Collision rules (the component method keeps its documented meaning):

- `panel.append(content)` appends content to the panel body; the `d.append(...contents)` overload is
  also accepted and returns the wrapper.
- `menuBar.toggle(key)` toggles a menu item, `treeView.toggle(id)` toggles a node; calling
  `toggle()` / `toggle(true|false)` on those two falls back to `d.toggle()` (show/hide the root).
- `fileBrowser.remove(ids)` deletes entries; `fileBrowser.remove()` starts the delete for the current
  selection and returns `this` (`deleteEntries(ids?)` is the `Promise<void>` variant).
- `dockManager.on/off` keep the Dock event API; the `d` selector/event-map signatures bind DOM
  listeners on the root instead.

### Upgrading existing DOM: `Component.from(target, option)`

Every component class inherits the static jQuery-style `from()` method:

```ts
import { devinuxPanel } from './dist/controls/devinuxPanel.js';

const panel = devinuxPanel.from('#sidebar', { height: 320, appearance: 'outline' });
const box = devinuxPanel.from('.content-box', { appearance: 'inline' });
const fromEl = devinuxPanel.from(existingElement, { height: 200 });
```

- `target`: CSS selector string (`#id`, `.class`, any selector), `HTMLElement`, or `d()` wrapper.
- `from()` renders the component, replaces the matched element in place, and returns the instance.
- Preserves the source element's `id`, extra classes, and inline styles (including shorthand values with `var(...)`), unless an explicit option overrides the same property.
- Containers override `absorbTarget()`; `devinuxPanel` moves the source element's children into the panel content when `option.content` is not supplied.
- For selector strings, `document.querySelector` is used, so the target must already be in the DOM. Pass an element/wrapper when working with a detached subtree.
- Missing selector: returns a rendered instance that was not inserted; do not rely on it being mounted.

---

## 3. Component selection cheat sheet

| Need | Use | Module under `dist/controls/` |
| --- | --- | --- |
| Button / link action | `devinuxButton` | `devinuxButton.js` |
| Single-line input | `devinuxTextBox` | `devinuxTextBox.js` |
| Color input / color studio | `devinuxColorChooser` | `devinuxColorChooser.js` |
| Single checkbox / radio | `devinuxCheckBox`, `devinuxRadioBox` | `devinuxCheckBox.js`, `devinuxRadioBox.js` |
| Small option lists | `devinuxCheckBoxList`, `devinuxRadioBoxList` | matching files |
| Select list with filtering/paging | `devinuxListBox` | `devinuxListBox.js` |
| Dropdown select / searchable dropdown | `devinuxComboBox` | `devinuxComboBox.js` |
| Date/time/range picker (Persian or Gregorian) | `devinuxDatePicker` | `devinuxDatePicker.js` |
| Tabbed area | `devinuxTabControl` | `devinuxTabControl.js` |
| Modal dialog or inline page region | `devinuxPage` | `devinuxPage.js` |
| Scrollable container with custom scrollbar | `devinuxPanel` | `devinuxPanel.js` |
| Object property editor (key/value table) | `devinuxPropertyInfo` | `devinuxPropertyInfo.js` |
| Data grid / tree grid / AJAX grid | `devinuxGridView` | `devinuxGridView.js` |
| Hierarchical tree / lazy tree | `devinuxTreeView` | `devinuxTreeView.js` |
| Menu bar dropdowns | `devinuxMenuBar` | `devinuxMenuBar.js` |
| Right-click menu | `devinuxContextMenu` | `devinuxContextMenu.js` |
| Toast/alert hub | `devinuxNotifyCenter` | `devinuxNotifyCenter.js` |
| Image/content carousel | `devinuxSlider` | `devinuxSlider.js` |
| File explorer / picker / uploader | `devinuxFileBrowser` | `devinuxFileBrowser.js` |
| Dockable IDE-style workspace | `devinuxDockManager` | `devinuxDockManager.js` |

Common option names across components: `rtl`, `dir` (when supported), `className`, `style`, `ariaLabel`, and component-specific `on*` callbacks. Option classes are exported as `devinux<Name>Option`, and constructors accept `Partial<devinux<Name>Option>`.

---

## 4. Components — options, APIs, and patterns

### Button — `devinuxButton`

- Options: `variant` (`primary|secondary|success|danger|warning|info|outline|ghost|link`), `size` (`xs|sm|md|lg|xl`), `type`, `label`, `icon`, `iconPosition`, `disabled`, `loading`, `fullWidth`, `href`, `target`, `rel`, `onClick`, `onMouseDown`, `onFocus`, `onBlur`, `onKeyDown`.
- Static factories: `.primary()`, `.secondary()`, `.success()`, `.danger()`, `.warning()`, `.info()`, `.outline()`, `.ghost()`, `.link()`, `.create()`.
- Methods: `focus()`, `blur()`, `click()`.

```ts
const save = devinuxButton.primary({ label: 'Save', icon: 'check', onClick: () => console.log('saved') });
const link = new devinuxButton({ label: 'Docs', href: '/docs', variant: 'outline', target: '_blank' });
document.body.append(save.render().get(0)!, link.render().get(0)!);
```

### TextBox — `devinuxTextBox`

- Options: `type` (`text|email|password|number|tel|url|search`), `value`, `placeholder`, `disabled`, `readonly`, `maxLength`, `pattern`, `autofocus`, `required`, callbacks (`onInput`, `onChange`, `onFocus`, `onBlur`, `onKeyDown`, `onKeyUp`).
- Static factories: `.text()`, `.email()`, `.password()`, `.number()`, `.tel()`, `.url()`, `.search()`, `.create()`.
- Methods: `focus()`, `blur()`, `select()`, `clear()`, `refresh()`, plus value getters/setters.

```ts
const email = devinuxTextBox.email({ placeholder: 'you@example.com', required: true, value: 'a@b.com' });
document.body.appendChild(email.render().get(0)!);   // root element is the <input>
```

### CheckBox / RadioBox — `devinuxCheckBox`, `devinuxRadioBox`

- Options: `checked`, `label`, `indeterminate` (CheckBox), `disabled`, `value` (`'on'`), `name`, `rtl`, `dir`, callbacks.
- Factories: `.checked()`, `.unchecked()`, `.disabled()`, `.create()`.
- Methods: `check()`, `uncheck()`, `toggle()` (CheckBox), `focus()`, `blur()`, `refresh()`.

```ts
const cb = new devinuxCheckBox({ label: 'Send updates', checked: true, onChange: e => console.log((e.target as HTMLInputElement).checked) });
const plan = new devinuxRadioBox({ label: 'Pro', name: 'plan', value: 'pro', checked: true });
```

### CheckBoxList / RadioBoxList — `devinuxCheckBoxList`, `devinuxRadioBoxList`

- Item shapes:
  - CheckBoxList: `{ label: string; value: string; checked?: boolean; disabled?: boolean }`
  - RadioBoxList: `{ label: string; value: string; disabled?: boolean }`
- Options: `items`, `selectedValues` (CheckBoxList) / `selectedValue` (RadioBoxList), `disabled`, `inline`, `name` (RadioBoxList), `onChange`, `onItemClick`, `onItemChange`.
- Methods: `addItem()`, `removeItem()`, `clearSelection()`, `selectValue()`, `isSelected()`, `focus()`, `blur()`, `refresh()`; CheckBoxList adds `deselectValue()`.

```ts
const list = new devinuxCheckBoxList({
  items: [
    { label: 'Email', value: 'email' },
    { label: 'SMS', value: 'sms' },
    { label: 'Push', value: 'push', disabled: true }
  ],
  selectedValues: ['email'],
  onChange: values => console.log(values)
});
```

### ListBox — `devinuxListBox`

- Options: `items` (`{ label, value, disabled?, icon?, description? }`), `selectedValues`, `mode` (`'single' | 'multi'`), `showCheckbox`, `isPaginational`, `isFilterable`, `pageSize`, `pageSizeOptions`, `disabled`, `rtl`, `dir`, and AJAX: `ajax`, `url`, `method`, `fetcher`, `headers`, `params`, `responseMapper`, `queryParam`, `pageParam`, `pageSizeParam`, plus text/event options.
- Methods: `selectValue()`, `deselectValue()`, `toggleValue()`, `clearSelection()`, `selectAll()`, `isSelected()`, `setFilter()`, `clearFilter()`, `setPage()`, `reload()`, `focus()`, `blur()`, `refresh()`.

```ts
const list = new devinuxListBox({
  mode: 'multi',
  isFilterable: true,
  pageSize: 5,
  items: [
    { label: 'Email', value: 'email', icon: 'envelope' },
    { label: 'Push', value: 'push', icon: 'bell', disabled: true }
  ],
  selectedValues: ['email'],
  onChange: values => console.log(values)
});
document.body.appendChild(list.render().get(0)!);
list.selectValue('sms');
```

Remote source with `fetcher(context)` where `context = { query, page, pageSize, signal }`; return `ListBoxItem[]` or `{ items, total }`. Alternatively use `url`/`ajax: true`.

### ComboBox — `devinuxComboBox`

- Options: `items` (`{ label, value, disabled? }`), `selectedValue`, `placeholder`, `disabled`, `required`, `autofocus`, `searchable`, `size` (`sm|md|lg`), remote options (`remote`, `url`, `method`, `fetcher`, `headers`, `params`, `queryParam`, `pageParam`, `pageSizeParam`, `pageSize`, `page`, `debounce`, `infiniteScroll`, `credentials`, `responseMapper`), text options (`loadingText`, `emptyText`, `moreText`, `errorText`), and callbacks (`onChange`, `onInput`, `onFocus`, `onBlur`, `onKeyDown`, `onSearch`, `onLoad`, `onError`, `onOpen`, `onClose`).
- Factories: `.disabled()`, `.searchable()`, `.remote()`, `.create()`.
- Methods: `open()`, `close()`, `toggle()`, `isOpen()`, `load()`, `loadMore()`, `reload()`, `search(query)`, `addItem()`, `removeItem()`, `clearSelection()`, `isSelected()`, `isLoading()`, `hasMoreItems()`, `isRemote()`, `focus()`, `blur()`, `refresh()`, `destroy()`.

```ts
const country = new devinuxComboBox({
  placeholder: 'Select a country',
  searchable: true,
  items: [
    { label: 'Iran', value: 'ir' },
    { label: 'Germany', value: 'de' }
  ],
  selectedValue: 'de',
  onChange: value => console.log(value)
});
document.body.appendChild(country.render().get(0)!);
```

Remote `fetcher(context)` receives `{ query, page, pageSize, signal }` and returns `ComboBoxItem[]` or `{ items, total?, hasMore? }`; `url` mode uses query params by default, or `method: 'POST'` when needed.

### ColorChooser — `devinuxColorChooser`

- Options: `value`, `display` (`simple|full`), `size` (`minimal|medium|big`; the control dimensions stay fixed), `nativePicker` (default `true`), `disabled`, `readonly`, `rtl`, `dir`, `className`, `style`, `ariaLabel`, `onChange`, `onOpen`, `onClose`.
- `display: 'simple'` shows a circular color point; `'full'` shows a full-width background field. The color code is not printed beside the control.
- `nativePicker: true` opens the native browser/OS color input on click. Set `nativePicker: false` (or call `open()`) to show the custom studio dropdown.
- Studio dropdown: one shared dropdown per page built with `devinuxTabControl` — Color Palette (32 primary colors), Color Builder (spectrum drag, hue rotation, alpha, R/G/B) and History (last 32 colors shared via `localStorage` key `devinux:colorchooser:history`, deduped, newest first). Selecting a palette color seeds the Builder; the dropdown flips above/below and stays inside the viewport.
- Methods: `setValue()`, `getValue()` (normalized RGBA), `getHex()`, `getAlpha()`, `setAlpha()`, `open()`, `close()`, `toggle()`, `isOpen()`, `refresh()`, `destroy()`.

```ts
import { devinuxColorChooser } from './dist/controls/devinuxColorChooser.js';
const color = new devinuxColorChooser({ size: 'medium', value: 'rgba(13, 110, 253, .82)' });
const studio = new devinuxColorChooser({ value: '#198754', nativePicker: false });
document.body.appendChild(color.render().get(0)!);
document.body.appendChild(studio.render().get(0)!);
```

### DatePicker — `devinuxDatePicker`

- Options: `value` (`Date | string | { start, end } | null`), `calendar` (`'persian'` default, or `'gregorian'`), `format` (`'YYYY/MM/DD'`), `usePersianDigits`, `min`/`max` (and aliases `minDate`/`maxDate`), `clearable`, `showToday`, `closeOnSelect`, `closeOnRangeComplete`, `openOnFocus`, `disabled`, `readonly`, `range`, `rangeSeparator`, `showTime`, `placeholder`, `todayText`, `clearText`, `monthLabel`, `rtl` (default `true`), `dir`, callbacks (`onSelect`, `onChange`, `onRangeSelect`, `onRangeChange`, `onOpen`, `onClose`).
- Factories: `.persian()`, `.gregorian()`, `.rtl()`, `.create()`.
- Methods: `open()`, `close()`, `toggle()`, `clear()`, `today()`, `isOpen()`, `setValue()`, `getValue()`, `getValueText()`, `setRange()`, `getRange()`, `setTime(hour, minute, second?)` (with `showTime`), `getJalali()`, `focus()`, `destroy()`.
- Exported helpers: `toJalaliDate()`, `jalaliToDate()`, `isLeapJalali()`, `jalaliMonthLength()`, `isValidJalaliDate()`, `persianDigits()`, `toLatinDigits()`, `JALALI_MONTHS`, `JALALI_WEEKDAYS`, `GREGORIAN_WEEKDAYS`.

```ts
const birth = devinuxDatePicker.persian({
  value: '1368/04/15',
  clearable: true,
  onSelect: (value, text) => console.log(value, text)
});
document.body.appendChild(birth.render().get(0)!);
console.log(birth.getJalali()); // { jy, jm, jd }

const range = new devinuxDatePicker({
  range: true,
  value: { start: '1403/04/10', end: '1403/04/20' }
});
```

### Page — `devinuxPage`

- Two modes: `portal` (inline content container, default) and `modal` (dialog with header, window controls and footer).
- Options: `title`, `icon`, `content` (`string | HTMLElement | d | null`), `mode`, `target`, `width`, `height`, `minWidth`, `maxWidth`, `minHeight`, `maxHeight`, `radius`, `closeable`, `minimizable`, `maximizable`, `fullscreenable`, `draggable`, `closeOnBackdrop`, `closeOnEscape`, `lockScroll`, `footer`, `footerAlign`, `buttons` (`devinuxButton | Partial<devinuxButtonOption>`), `rtl`, `dir`, `onOpen`, `onClose`, `onBeforeClose`, `onMinimize`, `onMaximize`, `onRestore`, `onFullscreen`, `onBackdrop`.
- Factories: `.modal()`, `.portal()`.
- Mount/control: `portalTo(target?)`, `modalTo(target?)`, `open()`, `close()`, `minimize()`, `maximize()`, `restore()`, `fullscreen()`, `exitFullscreen()`, `isOpen()`, `addButton(button)`, `clearButtons()`, `destroy()`.

```ts
// Inline portal
const settings = new devinuxPage({ width: '100%', height: 300, content: '<div id="account-form"></div>' });
settings.portalTo('#content');

// Modal dialog
const profile = devinuxPage.modal({
  title: 'Edit profile',
  icon: 'user',
  width: 520,
  height: 320,
  buttons: [
    { label: 'Cancel', variant: 'ghost', onClick: () => profile.close() },
    { label: 'Save', icon: 'check', onClick: () => profile.close() }
  ]
});
profile.modalTo();
```

### Panel — `devinuxPanel`

- A div-like scroll container with custom scrollbars.
- Options: `content` (`string | HTMLElement | d | array | null`), `isVertical` (default `true`), `isHorizontal` (default `false`), `auto` (default `true`: show bar only when overflow), `autoHide`, `hideDelay`, `smooth`, `duration`, `appearance` (`'inline' | 'outline'`), `size`, `gap`, `thumbRadius`, `minThumbSize`, `thumbColor`, `thumbHoverColor`, `trackColor`, `width`, `height`, `maxHeight`, `cornerRadius`, `rtl`, `dir`, `ariaLabel`, `className`, `style`.
- Factories: `.vertical()`, `.horizontal()`, `.both()`, `.auto()`, `.create()`.
- Methods: `setContent(content)`, `getContent()`, `append(content)`, `scrollTo(top, left?, smooth?)`, `scrollBy(top, left?, smooth?)`, `scrollToTop()`, `scrollToBottom()`, `scrollToStart()`, `scrollToEnd()`, `getScrollInfo()`, `update()`, `refresh()`, `getContentElement()`, `getViewportElement()`, `destroy()`. Axis/appearance/color/size options have matching `setX/getX` methods.
- Events: callbacks `onScroll(info)`, `onReachStart(axis)`, `onReachEnd(axis)`, `onResize(info)`; also DOM events `devinux:scroll`, `devinux:reachStart`, `devinux:reachEnd`, `devinux:resize`.

```ts
const panel = new devinuxPanel({
  height: 260,
  isVertical: true,
  isHorizontal: false,
  appearance: 'outline',
  autoHide: true,
  content: '<div style="padding: 1rem;">Long content...</div>'
});
document.body.appendChild(panel.render().get(0)!);
panel.scrollToBottom();

// Upgrade existing markup and keep id, classes, inline styles and children
const upgraded = devinuxPanel.from('#sidebar', { height: 260, appearance: 'outline' });
const info = upgraded.getScrollInfo(); // { scrollTop, scrollLeft, progressX, progressY, atStartY, atEndY, ... }
```

### PropertyInfo — `devinuxPropertyInfo`

- Object property editor (not a display card): pass `object`, `enums`, `editors`, `mapper`, `onChange`.
- Options: `object` (`Record<string, unknown>`), `enums` (`Record<string, string[]>`), `editors` (`Record<string, 'text' | 'number' | 'boolean' | 'enum' | 'color'>`), `mapper(path, value, object, defaultEditor) => PropertyInfoEditor`, `onChange(path, value, object)`, `groupNested` (default `true`), `expandable` (default `true`), `nestedPadding` (default `'8px'`), `resizable` (default `true`), `minKeyWidth` (20), `maxKeyWidth` (70), `size` (`sm|md|lg`), `title`, `ariaLabel`, `rtl`, `dir`, `className`, `style`.
- Auto editors: string → text input, number → number input, boolean → checkbox, color-looking strings (HEX/RGB/HSL) → native `<input type="color">`, paths present in `enums` → `<select>`. `editors` overrides a path directly; `mapper` runs last and can return any editor type.
- Structure: one `<table>`. Root properties live in one `<tbody>`; each nested object is an independent `<tbody>` group in the same table (never nested tables), with a colspan heading cell using `devinux-propertyinfo__colspan-cell`. Headings toggle collapse/expand by click, Enter or Space; the Key/Value divider is resizable by pointer drag (RTL-aware).
- Methods: `setObject(object)`, `getObject()`, `setValue(path, value)`, `getValue(path)`, `refresh()`. Edits mutate the object in place and fire `onChange` / `devinux:change`.

```ts
import { devinuxPropertyInfo } from './dist/controls/devinuxPropertyInfo.js';
const property = new devinuxPropertyInfo({
  title: 'Application settings',
  object: {
    appName: 'Devinux Dashboard',
    port: 5500,
    debug: false,
    theme: 'dark',
    accentColor: '#0d6efd',
    layout: { rtl: true, density: 'compact' }
  },
  enums: { theme: ['light', 'dark', 'system'], 'layout.density': ['compact', 'comfortable'] },
  mapper: (path, value, object, defaultEditor) => defaultEditor,
  onChange: (path, value, object) => console.log(path, value)
});
document.body.appendChild(property.render().get(0)!);
```

### GridView — `devinuxGridView`

- Options: `columns` (`GridViewColumnDef[]`), `rows`, `rowKey` (`'id'`), `parentKey` (`'parentId'`), `valueFormatterAll`, `position`, `isHeader`, `isFooter`, `showCheckbox`, `showRowNumbers`, `striped`, `hover`, `compact`, `radius`, `isSortable`, `isFilterable`, `isPaginational`, `isColumnGrouping`, `isColumnReordering`, `isMultiSelect`, `allowTree`, `groupKey`, `pageSize`, `pageSizeOptions`, AJAX (`ajax`, `url`, `method`, `fetcher`, `headers`, `params`, `credentials`, `responseMapper`, `debounce`), text options, and row/sort/filter/page/load callbacks.
- Column definition (`GridViewColumnDef`): `key`, `header` (string or function), `footer` (string or function receiving rows), `group`, `type` (`string|number|boolean|date|icon|badge|link|image|avatar|progress|rating|html`), `value(row)`, `formatter(value,row,col)`, `parent(row)`, `href(row)`, `badges`, `sortable`, `filterable`, `treeview`, `fixed`, `fill`, `width`, `minWidth`, `maxWidth`, `align`, `icon`, `max`, `className`, `style`, `visible`.
- Factories: `.tree()`, `.ajax(url, option?)`, `.create()`.
- Methods: `addRow()`, `removeRow()`, `clearFilters()`, `setFilter()`, `setColumnFilter()`, `setSort()`, `setPage()`, `setAjax()`, `reload()`, `refresh()`, `selectRow()`, `clearSelection()`, `expandAll()`, `collapseAll()`, `toggleRow()`, `isLoading()`, `getColumns()`, `setColumns()`, `destroy()`.

```ts
const grid = new devinuxGridView({
  columns: [
    { key: 'name', header: 'Name', sortable: true, filterable: true, fill: true },
    { key: 'price', header: 'Price', type: 'number', align: 'right', sortable: true },
    { key: 'status', header: 'Status', type: 'badge', badges: { active: 'success', inactive: 'muted' } }
  ],
  rows: data,
  pageSize: 10,
  isSortable: true,
  isFilterable: true,
  isPaginational: true,
  onRowClick: row => console.log(row)
});
document.body.appendChild(grid.render().get(0)!);
grid.setSort('price', 'asc');
```

Use `new devinuxGridView({ ajax: true, url, fetcher })` or `devinuxGridView.ajax(url, {...})` for remote data; `fetcher(context)` gets `{ page, pageSize, query, columnFilters, sortKey, sortDir, groupKey, signal }`.

### TreeView — `devinuxTreeView`

- Node shape: `{ id, text, value?, icon?, badge?, expanded?, checked?, disabled?, lazy?, hasChildren?, url?, params?, fetcher?, data?, children? }`.
- Options: `items`, `selectedId`, `expandedIds`, `checkedIds`, `showIcons`, `showCheckboxes`, `cascadeCheck`, `disabled`, `ajax`, `url`, `method` (`GET|POST`), `fetcher`, `headers`, `params`, `credentials`, `nodeParam` (`parentId`), `responseMapper`, text options, logger, and `onSelect`, `onExpand`, `onCollapse`, `onCheck`, `onNodeClick`, `onLoad`, `onError`.
- Factories: `.remote(url, option?)`, `.checkable()`, `.rtl()`, `.create()`.
- Methods: `expand(id)`, `collapse(id)`, `toggle(id)`, `expandAll()`, `collapseAll()`, `isExpanded()`, `isChecked()`, `getSelected()`, `setSelected()`, `getCheckedIds()`, `setCheckedIds()`, `getExpandedIds()`, `setExpandedIds()`, `addNode()`, `updateNode()`, `removeNode()`, `reload()`, `reloadNode(id)`, `refresh()`, `focus()`, `blur()`, `destroy()`.

```ts
const tree = new devinuxTreeView({
  showCheckboxes: true,
  items: [
    { id: 'root', text: 'Root', expanded: true, children: [
      { id: 'a', text: 'Child A' },
      { id: 'b', text: 'Child B', children: [{ id: 'b1', text: 'Grandchild' }] }
    ]}
  ],
  onSelect: node => console.log(node.id)
});
document.body.appendChild(tree.render().get(0)!);

const lazyTree = new devinuxTreeView({
  ajax: true,
  fetcher: async ({ node, parentId, signal }) => {
    const res = await fetch(`api/tree?parentId=${parentId ?? ''}`, { signal });
    return res.json(); // TreeViewNode[] or { nodes/children/items/data }
  }
});
```

### MenuBar — `devinuxMenuBar`

- Item shape: `{ key?, title?, icon?, description?, shortcut?, disabled?, checked?, checkable?, visible?, line?, type?: 'item'|'separator', items?, onClick? }` (nested `items` for submenus).
- Options: `items`, `disabled`, `openOnHover`, `shortcuts`, `globalShortcuts`, `rtl`, `dir`, `ariaLabel`, callbacks `onOpen`, `onClose`, `onSelect(item, path)`, `onItemClick`, `onShortcut`.
- Factories: `.rtl()`, `.disabled()`, `.create()`.
- Methods: `addItem()`, `removeItem()`, `findItem()`, `enableItem()`, `disableItem()`, `isItemDisabled()`, `open(key?)`, `close()`, `toggle()`, `isOpen()`, `focus()`, `refresh()`, `destroy()`.

```ts
const menu = new devinuxMenuBar({
  items: [
    { key: 'file', title: 'File', icon: 'fa-file', items: [
      { key: 'new', title: 'New', icon: 'fa-file-circle-plus', shortcut: 'Ctrl+N', onClick: () => console.log('new') },
      { line: true },
      { key: 'exit', title: 'Exit', shortcut: 'Alt+F4' }
    ]},
    { title: 'View', items: [{ title: 'Word wrap', checkable: true, checked: true }] }
  ],
  onSelect: (item, path) => console.log(item.title, path)
});
document.body.appendChild(menu.render().get(0)!);
```

### ContextMenu — `devinuxContextMenu`

- Item shape: same pattern as MenuBar (`key?`, `title?`, `icon?`, `description?`, `shortcut?`, `disabled?`, `checked?`, `checkable?`, `hidden?`, `visible?`, `line?`, `type?: 'item'|'separator'`, `items?`, `onClick?`).
- Options: `items`, `target` (`HTMLElement | string | null`), `disabled`, `rtl`, `dir`, `ariaLabel`, `className`, `style`, `onOpen(meta)`, `onClose()`, `onSelect(item, path)`.
- Methods: `attachTo(target)`, `detach()`, `openAt(x, y, target?)`, `open(target?)`, `close()`, `isOpen()`, `setItems()`, `enableItem(key, enabled)`, `removeItem(key)`, `refresh()`, `destroy()`.
- `render()` appends the hidden menu root to `document.body`; call it once, then right-click the target or open programmatically.

```ts
const menu = new devinuxContextMenu({
  target: '#content',
  items: [
    { key: 'open', title: 'Open', icon: 'folder-open', shortcut: 'Enter' },
    { line: true },
    { title: 'Share', items: [{ title: 'Copy link' }, { title: 'Email' }] }
  ],
  onSelect: (item, path) => console.log(item.title, path)
});
menu.render();               // attaches to document.body and target
// menu.openAt(100, 100);
// menu.destroy();           // removes global listeners and menu root
```

### NotifyCenter — `devinuxNotifyCenter`

- Message input: `{ id?, type?, source?, text?, title?, icon?, color?, timeout?, interval?, progress?, isClosable?, onClick?, onClose? }`; `type` is `info|success|warning|danger|error|alert|system`, `source` is `system|user`.
- Options: `vertical`/`horizontal` anchors (`near|center|far`), `type`, `source`, `icon`, `color`, `timeout` (5000), `interval`, `progress`, `pauseOnHover`, `isClosable`, `maxVisible` (5), `target`, callbacks `onShow`, `onClose`.
- Instance methods: `notify(input)`, `success()`, `info()`, `warning()`, `error()`, `danger()`, `alert()`, `system()`, `user()`, `close(id, reason?)`, `closeAll(reason?)`, `count()`, `mount(target?)`, `setPosition(vertical, horizontal)`, `refresh()`, `destroy()`.
- Static helpers: `devinuxNotifyCenter.success('Saved')`, `.info()`, `.warning()`, `.error()`, `.danger()`, `.alert()`, `.system()`, `.user()`, `.notify()`, `.close(id)`, `.closeAll()`; they use a shared hub mounted as needed. `shared(option?)` returns that hub.

```ts
devinuxNotifyCenter.success('Changes saved.', { title: 'Saved' });
devinuxNotifyCenter.error('Upload failed.', { timeout: 0 });

const center = new devinuxNotifyCenter({ vertical: 'near', horizontal: 'far', maxVisible: 4 });
const id = center.info('Background sync started.');
center.close(id);
```

### Slider — `devinuxSlider`

- Item shape: `{ id?, image?, alt?, title?, caption?, content? (string | HTMLElement | d), href?, target?, rel? }`.
- Options: `items`, `activeIndex`, `direction` (`left|right|up|down`), `position` (`relative|absolute`), `loop`, `duration`, `height`, `imageFit` (`cover|contain`), `arrows`, `bullets`, `bulletPosition`, `bulletShape` (`dot|bar|number`), `bulletClickable`, `autoplay`, `interval`, `timeout`, `pauseOnHover`, `progress`, `progressPosition`, `radius`, callbacks (`onChange`, `onNext`, `onPrev`, `onPlay`, `onPause`, `onItemClick`).
- Methods: `next()`, `prev()`, `goTo(index)`, `play()`, `pause()`, `isPlaying()`, `addItem()`, `removeItem()`, `refresh()`, `destroy()`.

```ts
const slider = new devinuxSlider({
  bullets: true,
  progress: true,
  items: [
    { image: '/one.jpg', alt: 'One', title: 'One', caption: 'First slide' },
    { content: '<h3>Any content works</h3>', title: 'Two' }
  ],
  onChange: (item, index) => console.log(index)
});
document.body.appendChild(slider.render().get(0)!);
```

### FileBrowser — `devinuxFileBrowser`

- Entry shape: `{ id, name, folder, parentId, size?, modified?, ext?, icon?, data?, lazy?, hasChildren?, children? }`.
- Options: `items`, `url`, `method` (`GET|POST`), `provider` (`list/createFolder/createFile/rename/remove/move/copy` async methods), `params`, `uploader`, `maxFileSize`, `accept`, `showTree`, `showToolbar`, `showStatusBar`, `showUploads`, `view` (`grid|list`), `selection` (`single|multi`), `showCheckboxes`, `picker`, `pickFolders`, `allowDropUpload`, `allowDragMove`, `allowCreate`, `allowOperations`, `showHidden`, `fileTypes`, `currentId`, `height`, `debug`, `logger`, and `onNavigate`, `onSelect`, `onChange`, `onOpen`, `onCreateFolder`, `onCreateFile`, `onRename`, `onDelete`, `onMove`, `onCopy`, `onUploadProgress`, `onUploaded`, `onUploadError`, `onPick`.
- Methods: `isPicker()`, `clearSelection()`, `selectAll()`, `navigate(id, record?)`, `goBack()`, `goForward()`, `goUp()`, `refresh()`, `createFolder(parentId, name)`, `createFile(parentId, name)`, `rename(id, name)`, `remove(ids)`, `move(ids, targetId)`, `copy(ids, targetId)`, `open(entry)`, `upload(files)` (`FileList | File[]`), `cancelUpload(id)`, `retryUpload(id)`, `clearFinishedUploads()`, `acceptPick()`, `destroy()`.

```ts
const browser = new devinuxFileBrowser({
  height: '26rem',
  items: [
    { id: 'docs', name: 'Documents', folder: true, parentId: null, hasChildren: true, children: [
      { id: 'spec', name: 'spec.docx', folder: false, parentId: 'docs', size: 28400 }
    ]},
    { id: 'report', name: 'report.pdf', folder: false, parentId: null, size: 84213 }
  ],
  fileTypes: [{ extensions: ['pdf'], icon: 'file-pdf', color: '#d9480f', label: 'PDF' }],
  onOpen: entry => console.log('opened', entry.name),
  onSelect: entries => console.log(entries.map(e => e.name))
});
document.body.appendChild(browser.render().get(0)!);
```

For server-backed use, pass `provider` for full CRUD or `url` for REST-like requests; use `pickFolders: true`/`picker: true` and `acceptPick()` for picker flows.

### DockManager — `devinuxDockManager`

- Panel config (`devinuxDockPanelConfig`): `{ id, page: devinuxPage, content?, title?, icon?, tooltip?, kind?: 'tool'|'document', position?: 'top'|'left'|'right'|'bottom'|'center', floating?, active?, pinned?, closable?, floatable?, autoHideable?, allowedPositions?, size?, minWidth?, minHeight?, dirty? }`.
- Options: `panels`, `theme` (`light|dark|auto`), `direction`, `rtl`, `height`, `className`, `style`, limit flags (`allowFloating`, `allowAutoHide`, `allowNestedDocking`, `allowDocumentSplitting`), hover/timing options, `animations`, `animationDuration`, `flyoutSize`, `flyoutHeight`, `closeOnEscape`, callbacks (`onBeforeClose`, `onPanelActivated`, `onDocumentActivated`, `onLayoutChanged`, `onError`).
- Methods: `addPanel()`, `addPanels()`, `openDocument()`, `closePanel()`, `showPanel()`, `hidePanel()`, `activatePanel()`, `dockPanel()`, `floatPanel()`, `pinPanel()`, `unpinPanel()`, `expandPanel()`, `collapsePanel()`, `splitDocument()`, `saveLayout()`, `restoreLayout(layout)`, `resetLayout()`, `refresh()`, `on()`, `once()`, `off()`, `destroy()`.
- Events via `.on('panelActivated', payload)` / `.on('layoutChanged', ...)` etc.

```ts
const explorer = devinuxPage.portal({ title: 'Explorer', icon: 'folder', content: '<div id="tree"></div>' });
const readme = devinuxPage.portal({ title: 'README.md', icon: 'file-code', content: 'Docs' });

const dock = new devinuxDockManager({
  height: '30rem',
  panels: [
    { id: 'explorer', page: explorer, position: 'left' },
    { id: 'readme', page: readme, kind: 'document' }
  ]
});
document.body.appendChild(dock.render().get(0)!);
dock.saveLayout();
dock.on('layoutChanged', () => console.log('layout changed'));
```

### TabControl — `devinuxTabControl`

- Item shape: `{ id?, label, icon?, content? (string | HTMLElement | d | devinuxPage), disabled?, page?: Partial<devinuxPageOption> }`.
- Options: `items`, `activeId`, `activeIndex`, `lazy`, `keepAlive`, `page` (forwarded to every panel Page), `size` (`sm|md|lg`), `fill`, `rtl`, `dir`, `ariaLabel`, `scrollPrevContent`, `scrollNextContent`, `scrollPrevLabel`, `scrollNextLabel`, `onChange`, `onTabClick`, `onPageReady`. The horizontal tab strip uses scroll-left/scroll-right buttons shown only when the tabs overflow (no visible scrollbar).
- Factories: `.rtl()`, `.create()`.
- Methods: `addItem()`, `removeItem(target)`, `select(target, emit?)`, `getPage(target?)`, `getPages()`, `refresh()`, `destroy()`.

```ts
const tabs = new devinuxTabControl({
  items: [
    { id: 'overview', label: 'Overview', icon: 'circle-info', content: '<p>Overview</p>' },
    { id: 'settings', label: 'Settings', icon: 'gear', content: '<p>Settings</p>' },
    { id: 'advanced', label: 'Advanced', content: '<p>Advanced</p>', disabled: true }
  ],
  page: { minHeight: 120 },
  onChange: (item, index) => console.log(index, item.label)
});
document.body.appendChild(tabs.render().get(0)!);
const activePage = tabs.getPage();
```

---

## 5. Common integration patterns

### Mount and interact

```ts
const combo = new devinuxComboBox({
  items: [{ label: 'One', value: '1' }, { label: 'Two', value: '2' }]
});
const host = document.querySelector('#form')!;
host.appendChild(combo.render().get(0)!);
```

### Remote data with `fetcher` (recommended for testability)

```ts
const grid = new devinuxGridView({
  columns: [{ key: 'name', header: 'Name' }],
  ajax: true,
  fetcher: async ({ page, pageSize, query, sortKey, sortDir, signal }) => {
    const res = await fetch(`api/items?page=${page}&pageSize=${pageSize}&q=${encodeURIComponent(query)}`, { signal });
    return res.json(); // { rows, total? } or rows[]
  }
});
```

### RTL and theme

```ts
const list = new devinuxListBox({ rtl: true, dir: 'rtl', items: [...] });
```

The toolkit uses CSS variables from the active theme/design tokens. Dark mode is handled by
the host page's theme classes/attributes (see repository pages for theme switcher conventions).

### Upgrade existing markup with `from()`

```ts
import { devinuxPanel } from './dist/controls/devinuxPanel.js';

// <div id="sidebar" style="width: 280px"><p>Existing content</p></div>
const panel = devinuxPanel.from('#sidebar', { height: 320, appearance: 'outline' });
// The panel replaced #sidebar in place, kept id/classes/inline styles/children.
const root = panel.getElement()!;
```

---

## 6. Agent checklist before finishing generated code

- [ ] Correct `.js` import paths under `dist/controls/` and `dist/base/`.
- [ ] Component instantiated with `new` or a valid static factory.
- [ ] Normal components mounted via `appendChild(component.render().get(0)!)`; Page uses `modalTo`/`portalTo`; ContextMenu calls `render()`; NotifyCenter static/notify auto-mounts.
- [ ] After `from()`, use `getElement()` instead of calling `render()` again.
- [ ] Prefer `_d()` (not `$` or direct DOM query chains) for DOM traversal/manipulation; read nodes with `.get(0)` and use `text()` for untrusted data.
- [ ] Option names match the component's exported `devinux<Name>Option` class in `dist/**/*.d.ts`.
- [ ] Event handling uses `onX` callbacks (or documented `on()`/`devinux:x` events).
- [ ] RTL requested through `rtl: true`/`dir` where supported.
- [ ] Components with overlays/global listeners are destroyed when no longer needed.
- [ ] Untrusted values are not injected through HTML string options without escaping.
- [ ] Verify TypeScript compilation (`npm run build`) and run the page in a browser with zero console errors after changes.

For full per-option tables, live previews and more examples, see `site/docs.html` and `site/demo.html`.

## 7. Change history

Each release keeps a Markdown change record in `Agents/<version>.md` (for example
`docs/Agents/1.20.1.md`) alongside `docs/log.json`. Read the relevant version files to understand
what changed between toolkit releases.
