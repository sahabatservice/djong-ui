import { BaseElement, filterRows, paginateRows, sortRows, toCsv } from '../primitives.js';

const STYLES = `
:host {
  display: block;
  font-family: var(--djong-font-sans, system-ui, -apple-system, sans-serif);
  color: var(--djong-fg, #0f172a);
}

.toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 10px;
}

.search {
  border: 1px solid var(--djong-border, #cbd5e1);
  border-radius: var(--djong-radius-sm, 5px);
  background: var(--djong-bg, #ffffff);
  color: var(--djong-fg, #0f172a);
  padding: 7px 10px;
  font: inherit;
  font-size: 0.875rem;
  min-width: 220px;
}

.search:focus-visible,
.btn:focus-visible,
.sort-btn:focus-visible {
  outline: 2px solid var(--djong-focus-ring, #2563eb);
  outline-offset: 2px;
}

.btn {
  appearance: none;
  border: 1px solid var(--djong-border, #cbd5e1);
  border-radius: var(--djong-radius-sm, 5px);
  background: var(--djong-bg-subtle, #f8fafc);
  color: var(--djong-fg, #0f172a);
  padding: 6px 12px;
  font: inherit;
  font-size: 0.8125rem;
  cursor: pointer;
}

.btn:hover:not(:disabled) {
  background: var(--djong-bg-muted, #f1f5f9);
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.table-wrap {
  width: 100%;
  overflow-x: auto;
  border: 1px solid var(--djong-border, #cbd5e1);
  border-radius: var(--djong-radius, 8px);
  background: var(--djong-bg, #ffffff);
}

table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.875rem;
}

th, td {
  padding: 10px 12px;
  text-align: left;
  border-bottom: 1px solid var(--djong-border, #cbd5e1);
}

th {
  background: var(--djong-bg-subtle, #f8fafc);
  font-weight: 600;
  white-space: nowrap;
}

tbody tr:last-child td {
  border-bottom: none;
}

tbody tr:hover {
  background: var(--djong-bg-subtle, #f8fafc);
}

.sort-btn {
  appearance: none;
  border: none;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
  padding: 0;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.sort-indicator {
  font-size: 0.72rem;
  color: var(--djong-fg-muted, #475569);
}

.empty {
  text-align: center;
  color: var(--djong-fg-muted, #475569);
  padding: 20px;
}

.pagination {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-top: 10px;
  font-size: 0.8125rem;
  color: var(--djong-fg-muted, #475569);
}

.page-controls {
  display: flex;
  align-items: center;
  gap: 6px;
}
`;

export class DjongTable extends BaseElement {
  static tagName = 'djong-table';
  static observedAttributes = ['page-size', 'searchable', 'exportable', 'caption'];

  constructor() {
    super();
    if (typeof HTMLElement === 'undefined') return;
    this._columns = [];
    this._rows = [];
    this._query = '';
    this._sortKey = '';
    this._sortDir = 'asc';
    this._page = 1;

    this._root = this.attachShadow({ mode: 'open' });
    this._root.innerHTML = `
      <style>${STYLES}</style>
      <div class="toolbar" part="toolbar">
        <input type="search" class="search" part="search" placeholder="Filter rows..." aria-label="Filter table rows" />
        <button type="button" class="btn export-btn" part="export-button">Export CSV</button>
      </div>
      <div class="table-wrap" part="wrapper">
        <table part="table">
          <caption part="caption" hidden></caption>
          <thead><tr></tr></thead>
          <tbody></tbody>
        </table>
      </div>
      <div class="pagination" part="pagination">
        <span class="summary"></span>
        <div class="page-controls">
          <button type="button" class="btn prev-btn">Previous</button>
          <span class="page-label"></span>
          <button type="button" class="btn next-btn">Next</button>
        </div>
      </div>
    `;

    this._searchInput = this._root.querySelector('.search');
    this._exportBtn = this._root.querySelector('.export-btn');
    this._captionEl = this._root.querySelector('caption');
    this._theadRow = this._root.querySelector('thead tr');
    this._tbody = this._root.querySelector('tbody');
    this._summaryEl = this._root.querySelector('.summary');
    this._pageLabelEl = this._root.querySelector('.page-label');
    this._prevBtn = this._root.querySelector('.prev-btn');
    this._nextBtn = this._root.querySelector('.next-btn');

    this._searchInput.addEventListener('input', () => {
      this._query = this._searchInput.value;
      this._page = 1;
      this.render();
    });

    this._exportBtn.addEventListener('click', () => this.exportCsv());

    this._prevBtn.addEventListener('click', () => {
      if (this._page > 1) {
        this._page -= 1;
        this.render();
        this._emitPage();
      }
    });

    this._nextBtn.addEventListener('click', () => {
      const processed = this._getProcessedRows();
      const paged = paginateRows(processed, this._page, this.pageSize);
      if (this._page < paged.totalPages) {
        this._page += 1;
        this.render();
        this._emitPage();
      }
    });
  }

  connectedCallback() {
    this._syncToolbar();
    this.render();
  }

  attributeChangedCallback() {
    if (!this._root) return;
    this._syncToolbar();
    this.render();
  }

  get columns() {
    return this._columns || [];
  }

  set columns(cols) {
    this._columns = Array.isArray(cols)
      ? cols.map((c) => (typeof c === 'string' ? { key: c, label: c, sortable: true } : { sortable: true, ...c }))
      : [];
    this.render();
  }

  get rows() {
    return this._rows || [];
  }

  set rows(data) {
    this._rows = Array.isArray(data) ? data.slice() : [];
    this._page = 1;
    this.render();
  }

  get pageSize() {
    const val = Number(this.getAttribute('page-size'));
    return Number.isFinite(val) && val > 0 ? Math.floor(val) : 10;
  }

  set pageSize(val) {
    this.setAttribute('page-size', String(val));
  }

  getCsv() {
    return toCsv(this._getProcessedRows(), this._resolveColumns());
  }

  exportCsv(filename = 'table-export.csv') {
    const csv = this.getCsv();
    this.dispatchEvent(
      new CustomEvent('djong-export', {
        bubbles: true,
        composed: true,
        detail: { csv, filename }
      })
    );

    if (typeof document !== 'undefined' && typeof Blob !== 'undefined' && typeof URL !== 'undefined') {
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.click();
      URL.revokeObjectURL(url);
    }

    return csv;
  }

  _syncToolbar() {
    if (!this._searchInput || !this._exportBtn) return;
    const searchable = this.getAttribute('searchable') !== 'false';
    const exportable = this.getAttribute('exportable') !== 'false';
    this._searchInput.hidden = !searchable;
    this._exportBtn.hidden = !exportable;

    const caption = this.getAttribute('caption');
    if (caption) {
      this._captionEl.textContent = caption;
      this._captionEl.hidden = false;
    } else {
      this._captionEl.hidden = true;
    }
  }

  _resolveColumns() {
    if (this._columns.length > 0) return this._columns;
    if (this._rows.length > 0 && this._rows[0] && typeof this._rows[0] === 'object') {
      return Object.keys(this._rows[0]).map((key) => ({ key, label: key, sortable: true }));
    }
    return [];
  }

  _getProcessedRows() {
    const cols = this._resolveColumns();
    const keys = cols.map((c) => c.key);
    let result = filterRows(this._rows, this._query, keys);
    if (this._sortKey) {
      result = sortRows(result, this._sortKey, this._sortDir);
    }
    return result;
  }

  _toggleSort(key) {
    if (this._sortKey === key) {
      this._sortDir = this._sortDir === 'asc' ? 'desc' : 'asc';
    } else {
      this._sortKey = key;
      this._sortDir = 'asc';
    }
    this._page = 1;
    this.render();
    this.dispatchEvent(
      new CustomEvent('djong-sort', {
        bubbles: true,
        composed: true,
        detail: { key: this._sortKey, direction: this._sortDir }
      })
    );
  }

  _emitPage() {
    this.dispatchEvent(
      new CustomEvent('djong-page', {
        bubbles: true,
        composed: true,
        detail: { page: this._page, pageSize: this.pageSize }
      })
    );
  }

  render() {
    if (!this._theadRow || !this._tbody || typeof document === 'undefined') return;
    const cols = this._resolveColumns();
    const processed = this._getProcessedRows();
    const paged = paginateRows(processed, this._page, this.pageSize);
    this._page = paged.page;

    this._theadRow.innerHTML = '';
    for (const col of cols) {
      const th = document.createElement('th');
      th.setAttribute('scope', 'col');
      const isSorted = this._sortKey === col.key;
      if (col.sortable !== false) {
        th.setAttribute('aria-sort', isSorted ? (this._sortDir === 'asc' ? 'ascending' : 'descending') : 'none');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'sort-btn';
        btn.textContent = String(col.label ?? col.key);

        const indicator = document.createElement('span');
        indicator.className = 'sort-indicator';
        indicator.textContent = isSorted ? (this._sortDir === 'asc' ? 'ASC' : 'DESC') : '';
        btn.appendChild(indicator);
        btn.addEventListener('click', () => this._toggleSort(col.key));
        th.appendChild(btn);
      } else {
        th.textContent = String(col.label ?? col.key);
      }
      this._theadRow.appendChild(th);
    }

    this._tbody.innerHTML = '';
    if (paged.items.length === 0) {
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = Math.max(1, cols.length);
      td.className = 'empty';
      td.textContent = 'No rows to display.';
      tr.appendChild(td);
      this._tbody.appendChild(tr);
    } else {
      for (const row of paged.items) {
        const tr = document.createElement('tr');
        tr.addEventListener('click', () => {
          this.dispatchEvent(
            new CustomEvent('djong-row-click', {
              bubbles: true,
              composed: true,
              detail: { row }
            })
          );
        });

        for (const col of cols) {
          const td = document.createElement('td');
          const val = row?.[col.key];
          td.textContent = val === null || val === undefined ? '' : String(val);
          tr.appendChild(td);
        }
        this._tbody.appendChild(tr);
      }
    }

    const from = paged.totalItems === 0 ? 0 : paged.startIndex + 1;
    this._summaryEl.textContent = `Showing ${from}-${paged.endIndex} of ${paged.totalItems}`;
    this._pageLabelEl.textContent = `Page ${paged.page} / ${paged.totalPages}`;
    this._prevBtn.disabled = paged.page <= 1;
    this._nextBtn.disabled = paged.page >= paged.totalPages;
  }

  static define(tag = DjongTable.tagName) {
    if (typeof customElements !== 'undefined' && !customElements.get(tag)) {
      customElements.define(tag, DjongTable);
    }
  }
}
