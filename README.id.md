# @djong/ui

[![npm](https://img.shields.io/npm/v/%40djong%2Fui?style=flat-square&color=CB3837)](https://www.npmjs.com/package/@djong/ui)

Pustaka Web Components dan primitif UI headless tanpa dependensi eksternal, ramah aksesibilitas, dan aman untuk SSR dengan standar ES modules.

Baca dokumentasi ini dalam [Bahasa Inggris](./README.md).

## Fitur Utama

- **Tanpa dependensi**: Tidak memiliki dependensi runtime maupun development (`"dependencies": {}`).
- **Aman untuk SSR**: Seluruh modul komponen menjaga referensi `HTMLElement` dan `customElements` sehingga dapat diimpor langsung di Node.js dan alur server-side rendering.
- **Aksesibel secara bawaan**: Menggunakan `<dialog>` bawaan browser, peran ARIA (`tablist`, `tab`, `tabpanel`, `combobox`, `listbox`, `status`, `alert`), navigasi keyboard, roving `tabindex`, dan focus trap.
- **Primitif headless**: Utilitas JavaScript murni (`fuzzyFilter`, `sortRows`, `filterRows`, `paginateRows`, `toCsv`, `validateFields`, `createThemeCss`, `createFocusTrap`) yang dapat digunakan tanpa DOM.
- **Design tokens**: Tema terang, gelap, dan sistem melalui variabel CSS `--djong-*`.
- **Deklarasi TypeScript**: Definisi tipe lengkap tersedia pada `types/index.d.ts`.

## Instalasi

Instal dari [npm](https://www.npmjs.com/package/@djong/ui):

```bash
npm install @djong/ui
```

Atau impor langsung di browser melalui ES modules tanpa langkah build:

```html
<script type="module">
  import { registerAll, theme, toast } from './node_modules/@djong/ui/src/index.js';
  registerAll();
  theme('light');
  toast.success('Komponen berhasil didaftarkan.');
</script>
```

## Daftar Komponen

| Tag | Kelas | Deskripsi |
| --- | --- | --- |
| `<djong-dialog>` | `DjongDialog` | Dialog modal/non-modal berbasis `<dialog>` bawaan dengan penutupan via ESC dan backdrop. |
| `<djong-drawer>` | `DjongDrawer` | Panel geser dengan posisi `left`, `right`, dan `bottom` dilengkapi focus trap. |
| `<djong-tabs>` | `DjongTabs` | Tab aksesibel dengan ARIA `tablist`/`tab`/`tabpanel` serta roving `tabindex` tombol panah. |
| `<djong-toast>` | `DjongToast` | Notifikasi ARIA live region beserta fungsi programatik `toast()`. |
| `<djong-command>` | `DjongCommand` | Command palette `Ctrl+K` / `Cmd+K` dengan pengelompokan dan pencarian fuzzy. |
| `<djong-table>` | `DjongTable` | Tabel data dengan pengurutan, penyaringan, paginasi, dan ekspor CSV RFC 4180. |
| `<djong-combobox>` | `DjongCombobox` | Select dengan pencarian aksesibel yang mendukung elemen `<option>` atau array JS. |
| `<djong-form>` | `DjongForm` | Validasi formulir deklaratif dengan dukungan pengiriman JSON ke `/__djong/rpc/*`. |

## Contoh Penggunaan

### Registrasi Komponen dan Pengaturan Tema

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

### Notifikasi Toast Programatik

```js
import { toast } from '@djong/ui';

toast.info('Menyinkronkan data...');
toast.success('Proses selesai.', { title: 'Rilis v0.1.0', duration: 5000 });
toast.error('Permintaan gagal.', { duration: 0 });
```

### Primitif Headless di Node.js

```js
import { fuzzyFilter, sortRows, paginateRows, toCsv, validateFields } from '@djong/ui/primitives';

const matches = fuzzyFilter(['Dialog', 'Drawer', 'Table'], 'dr');
const sorted = sortRows([{ name: 'B', score: 10 }, { name: 'A', score: 20 }], 'score', 'desc');
const page = paginateRows(sorted, 1, 10);
const csv = toCsv(page.items, [{ key: 'name', label: 'Nama' }, { key: 'score', label: 'Skor' }]);

const check = validateFields(
  { email: 'dev@djong.dev', name: 'Djong' },
  { email: { required: true, email: true }, name: { required: true, minLength: 3 } }
);
```

## Demo

Buka `examples/demo.html` melalui server HTTP statis untuk mencoba seluruh 8 komponen serta pergantian tema terang/gelap:

```bash
npx serve .
```

## Pengujian

```bash
npm test
```

Menjalankan suite pengujian bawaan `node --test` pada `tests/ui.test.js` tanpa dependensi test runner eksternal.

## Lisensi

MIT
