import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
  COMPONENT_REGISTRY,
  DEFAULT_DARK_TOKENS,
  DEFAULT_LIGHT_TOKENS,
  DjongCombobox,
  DjongCommand,
  DjongDialog,
  DjongDrawer,
  DjongForm,
  DjongTable,
  DjongTabs,
  DjongToast,
  createFocusTrap,
  createThemeCss,
  filterRows,
  fuzzyFilter,
  fuzzyScore,
  paginateRows,
  registerAll,
  sortRows,
  theme,
  toCsv,
  toast,
  validateField,
  validateFields
} from '../src/index.js';

describe('SSR-safe module imports and registration', () => {
  it('exports all 8 component classes and registry entries in Node.js', () => {
    const expectedTags = [
      'djong-dialog',
      'djong-drawer',
      'djong-tabs',
      'djong-toast',
      'djong-command',
      'djong-table',
      'djong-combobox',
      'djong-form'
    ];

    assert.deepEqual(Object.keys(COMPONENT_REGISTRY), expectedTags);
    assert.equal(DjongDialog.tagName, 'djong-dialog');
    assert.equal(DjongDrawer.tagName, 'djong-drawer');
    assert.equal(DjongTabs.tagName, 'djong-tabs');
    assert.equal(DjongToast.tagName, 'djong-toast');
    assert.equal(DjongCommand.tagName, 'djong-command');
    assert.equal(DjongTable.tagName, 'djong-table');
    assert.equal(DjongCombobox.tagName, 'djong-combobox');
    assert.equal(DjongForm.tagName, 'djong-form');
  });

  it('registerAll() and toast() are safe no-ops in Node.js', () => {
    const registered = registerAll();
    assert.equal(registered.length, 8);
    assert.ok(registered.includes('djong-dialog'));

    const customPrefix = registerAll({ prefix: 'app' });
    assert.ok(customPrefix.includes('app-dialog'));
    assert.ok(customPrefix.includes('app-form'));

    const handle = toast.success('Saved');
    assert.equal(typeof handle.id, 'string');
    assert.equal(typeof handle.dismiss, 'function');
    assert.doesNotThrow(() => handle.dismiss());
  });
});

describe('fuzzyScore and fuzzyFilter', () => {
  it('scores exact and prefix matches higher than loose subsequences', () => {
    const exact = fuzzyScore('table', 'table');
    const prefix = fuzzyScore('tab', 'table');
    const subseq = fuzzyScore('tab', 't_a_b_l_e');
    const miss = fuzzyScore('xyz', 'table');

    assert.ok(exact > prefix);
    assert.ok(prefix > subseq);
    assert.equal(miss, -1);
  });

  it('filters and ranks string arrays and object arrays', () => {
    const commands = [
      { label: 'Export Table CSV', group: 'Data' },
      { label: 'Toggle Theme', group: 'Appearance' },
      { label: 'Open Dialog', group: 'Components' },
      { label: 'Open Drawer', group: 'Components' }
    ];

    const matches = fuzzyFilter(commands, 'opdr', { keys: ['label', 'group'] });
    assert.equal(matches.length, 1);
    assert.equal(matches[0].label, 'Open Drawer');

    const limited = fuzzyFilter(commands, '', { limit: 2 });
    assert.equal(limited.length, 2);

    const strings = fuzzyFilter(['combobox', 'command', 'dialog'], 'com');
    assert.deepEqual(strings, ['command', 'combobox']);
  });
});

describe('table primitives (sortRows, filterRows, paginateRows, toCsv)', () => {
  const rows = [
    { id: 3, name: 'Charlie', score: 85, notes: 'Line 1\nLine 2' },
    { id: 1, name: 'Alice', score: 92, notes: 'Uses "quotes", commas' },
    { id: 2, name: 'Bob', score: 78, notes: null },
    { id: 4, name: 'Diana', score: 92, notes: 'Clean' }
  ];

  it('sorts numerically and alphabetically with nulls placed last', () => {
    const byIdAsc = sortRows(rows, 'id', 'asc');
    assert.deepEqual(byIdAsc.map((r) => r.id), [1, 2, 3, 4]);

    const byScoreDesc = sortRows(rows, 'score', 'desc');
    assert.deepEqual(byScoreDesc.map((r) => r.name), ['Alice', 'Diana', 'Charlie', 'Bob']);

    const byNotesAsc = sortRows(rows, 'notes', 'asc');
    assert.equal(byNotesAsc[byNotesAsc.length - 1].name, 'Bob');
  });

  it('filters rows across all or specified columns', () => {
    const filtered = filterRows(rows, 'ali', ['name']);
    assert.equal(filtered.length, 1);
    assert.equal(filtered[0].name, 'Alice');

    const emptyQuery = filterRows(rows, '   ');
    assert.equal(emptyQuery.length, 4);
  });

  it('paginates rows and clamps out-of-range page numbers', () => {
    const page1 = paginateRows(rows, 1, 2);
    assert.equal(page1.items.length, 2);
    assert.equal(page1.totalPages, 2);
    assert.equal(page1.startIndex, 0);
    assert.equal(page1.endIndex, 2);

    const pageOverflow = paginateRows(rows, 99, 2);
    assert.equal(pageOverflow.page, 2);
    assert.equal(pageOverflow.items.length, 2);
  });

  it('exports RFC 4180 CSV with proper escaping', () => {
    const csv = toCsv(rows.slice(0, 3), [
      { key: 'id', label: 'ID' },
      { key: 'name', label: 'Name' },
      { key: 'notes', label: 'Notes' }
    ]);

    const lines = csv.split('\r\n');
    assert.equal(lines[0], 'ID,Name,Notes');
    assert.ok(csv.includes('"Line 1\nLine 2"'));
    assert.ok(csv.includes('"Uses ""quotes"", commas"'));
    assert.ok(csv.endsWith('2,Bob,'));
  });
});

describe('form validation primitives', () => {
  it('validates individual fields with built-in and custom rules', () => {
    assert.equal(validateField('', { required: true }).length, 1);
    assert.equal(validateField('ab', { minLength: 3 }).length, 1);
    assert.equal(validateField('abcdef', { maxLength: 4 }).length, 1);
    assert.equal(validateField(5, { min: 10 }).length, 1);
    assert.equal(validateField(20, { max: 10 }).length, 1);
    assert.equal(validateField('bad-email', { email: true }).length, 1);
    assert.equal(validateField('dev@djong.dev', { email: true }).length, 0);
    assert.equal(validateField('ftp://example.com', { url: true }).length, 1);
    assert.equal(validateField('https://djong.dev', { url: true }).length, 0);
    assert.equal(validateField('abc', { pattern: /^[0-9]+$/ }).length, 1);
    assert.deepEqual(
      validateField('secret', { custom: (v) => (v === 'secret' ? 'Cannot use default secret.' : true) }),
      ['Cannot use default secret.']
    );
  });

  it('validates a full object schema with validateFields()', () => {
    const schema = {
      username: { required: true, minLength: 3 },
      email: { required: true, email: true },
      age: { min: 18 }
    };

    const invalid = validateFields({ username: 'jo', email: 'invalid', age: 15 }, schema);
    assert.equal(invalid.valid, false);
    assert.ok(invalid.errors.username);
    assert.ok(invalid.errors.email);
    assert.ok(invalid.errors.age);

    const valid = validateFields({ username: 'djong', email: 'dev@djong.dev', age: 25 }, schema);
    assert.equal(valid.valid, true);
    assert.deepEqual(valid.errors, {});
  });
});

describe('theme CSS generation and focus trap SSR safety', () => {
  it('generates CSS custom properties for light, dark, and system themes', () => {
    const lightCss = theme('light');
    assert.ok(lightCss.includes(`--djong-bg: ${DEFAULT_LIGHT_TOKENS.bg};`));

    const darkCss = theme('dark');
    assert.ok(darkCss.includes(`--djong-bg: ${DEFAULT_DARK_TOKENS.bg};`));

    const systemCss = theme('system');
    assert.ok(systemCss.includes('@media (prefers-color-scheme: dark)'));

    const customCss = createThemeCss({ accent: '#1d4ed8' }, { selector: '.custom', prefix: 'ui' });
    assert.equal(customCss, '.custom {\n  --ui-accent: #1d4ed8;\n}');
  });

  it('createFocusTrap() operates safely with null or mock containers', () => {
    const trap = createFocusTrap(null);
    assert.equal(trap.isActive(), false);
    trap.activate();
    assert.equal(trap.isActive(), true);
    assert.deepEqual(trap.getFocusable(), []);
    trap.deactivate();
    assert.equal(trap.isActive(), false);
  });

  it('sanitizes CSS token keys/values against style breakout injection', () => {
    const css = createThemeCss({
      accent: 'red; } </style><script>alert(1)</script>',
      'bad;key': '#fff',
    });
    assert.ok(!css.includes('</style>'));
    assert.ok(!css.includes('<script>'));
    assert.ok(!css.includes('bad;key'));
  });
});
