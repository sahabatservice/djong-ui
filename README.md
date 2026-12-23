# @djong/ui

[![npm](https://img.shields.io/npm/v/%40djong%2Fui?style=flat-square&color=CB3837)](https://www.npmjs.com/package/@djong/ui)

Zero-dependency, accessible, SSR-safe Web Components library and headless UI primitives built with standard ES modules.

Read this documentation in [Bahasa Indonesia](./README.id.md).

## Features

- **Zero dependencies**: No runtime or development dependencies (`"dependencies": {}`).
- **SSR-safe**: All component modules guard `HTMLElement` and `customElements`, allowing direct imports in Node.js and server-side rendering pipelines.
- **Accessible by default**: Native `<dialog>`, ARIA roles (`tablist`, `tab`, `tabpanel`, `combobox`, `listbox`, `status`, `alert`), keyboard navigation, roving `tabindex`, and focus trapping.
- **Headless primitives**: Pure JavaScript utilities (`fuzzyFilter`, `sortRows`, `filterRows`, `paginateRows`, `toCsv`, `validateFields`, `createThemeCss`, `createFocusTrap`) usable independently of the DOM.
- **Design tokens**: Light, dark, and system themes controlled via `--djong-*` CSS custom properties.
- **TypeScript declarations**: Full `.d.ts` definitions included in `types/index.d.ts`.

## Installation

Install from [npm](https://www.npmjs.com/package/@djong/ui):

```bash
npm install @djong/ui
```

Or import directly via ES modules in the browser with no build step:

```html
<script type="module">
  import { registerAll, theme, toast } from './node_modules/@djong/ui/src/index.js';
  registerAll();
  theme('light');
  toast.success('Components registered.');
</script>
```

## Components

| Tag | Class | Description |
| --- | --- | --- |
| `<djong-dialog>` | `DjongDialog` | Modal/non-modal dialog backed by native `<dialog>` with ESC and backdrop dismissal. |
| `<djong-drawer>` | `DjongDrawer` | Slide-over panel supporting `left`, `right`, and `bottom` placements with focus trap. |
| `<djong-tabs>` | `DjongTabs` | Accessible tabs with ARIA `tablist`/`tab`/`tabpanel` and arrow-key roving `tabindex`. |
| `<djong-toast>` | `DjongToast` | ARIA live region notification stack with programmatic `toast()` helper. |
| `<djong-command>` | `DjongCommand` | `Ctrl+K` / `Cmd+K` command palette with grouped items and fuzzy filtering. |
| `<djong-table>` | `DjongTable` | Sortable, filterable, paginated data table with RFC 4180 CSV export. |
| `<djong-combobox>` | `DjongCombobox` | Searchable accessible select supporting `<option>` children or JS arrays. |
| `<djong-form>` | `DjongForm` | Declarative form validation with optional `/__djong/rpc/*` JSON submission. |

## Usage Examples

### Registering Components and Theming

```js
import { registerAll, theme } from '@djong/ui';

registerAll();
theme('dark', {
  tokens: {
    accent: '#38bdf8',
    'accent-fg': '#0f172a'
  }
});
```

### Programmatic Toast Notifications

```js
import { toast } from '@djong/ui';

toast.info('Syncing records...');
toast.success('Deployment finished.', { title: 'Release v0.1.0', duration: 5000 });
toast.error('Request failed.', { duration: 0 });
```

### Headless Primitives in Node.js

```js
import { fuzzyFilter, sortRows, paginateRows, toCsv, validateFields } from '@djong/ui/primitives';

const matches = fuzzyFilter(['Dialog', 'Drawer', 'Table'], 'dr');
const sorted = sortRows([{ name: 'B', score: 10 }, { name: 'A', score: 20 }], 'score', 'desc');
const page = paginateRows(sorted, 1, 10);
const csv = toCsv(page.items, [{ key: 'name', label: 'Name' }, { key: 'score', label: 'Score' }]);

const check = validateFields(
  { email: 'dev@djong.dev', name: 'Djong' },
  { email: { required: true, email: true }, name: { required: true, minLength: 3 } }
);
```

### Declarative Form with RPC Submission

```html
<djong-form rpc="users.create">
  <form>
    <input name="email" type="email" required />
    <span data-error-for="email" hidden></span>
    <button type="submit">Create User</button>
  </form>
</djong-form>
```

When `rpc="users.create"` is set, `<djong-form>` sends a `POST` request with JSON body to `/__djong/rpc/users.create` after validation passes, emitting `djong-rpc-success` or `djong-rpc-error`.

## Demo

Open `examples/demo.html` through any static HTTP server to inspect all 8 components and toggle light/dark themes:

```bash
npx serve .
```

## Testing

```bash
npm test
```

Runs the native `node --test` suite in `tests/ui.test.js` with zero external test runners.

## License

MIT
