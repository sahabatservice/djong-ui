import { BaseElement, createFocusTrap } from '../primitives.js';

const STYLES = `
:host {
  display: contents;
  font-family: var(--djong-font-sans, system-ui, -apple-system, sans-serif);
}

.backdrop {
  position: fixed;
  inset: 0;
  background: var(--djong-overlay, rgba(15, 23, 42, 0.45));
  opacity: 0;
  pointer-events: none;
  transition: opacity 180ms ease;
  z-index: 900;
}

.backdrop[data-open="true"] {
  opacity: 1;
  pointer-events: auto;
}

.panel {
  position: fixed;
  background: var(--djong-bg, #ffffff);
  color: var(--djong-fg, #0f172a);
  box-shadow: var(--djong-shadow, 0 10px 25px rgba(15, 23, 42, 0.16));
  display: flex;
  flex-direction: column;
  z-index: 901;
  transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
  pointer-events: none;
  visibility: hidden;
}

.panel[data-open="true"] {
  pointer-events: auto;
  visibility: visible;
}

.panel[data-placement="right"] {
  top: 0;
  right: 0;
  bottom: 0;
  width: min(92vw, 400px);
  border-left: 1px solid var(--djong-border, #cbd5e1);
  transform: translateX(100%);
}

.panel[data-placement="right"][data-open="true"] {
  transform: translateX(0);
}

.panel[data-placement="left"] {
  top: 0;
  left: 0;
  bottom: 0;
  width: min(92vw, 400px);
  border-right: 1px solid var(--djong-border, #cbd5e1);
  transform: translateX(-100%);
}

.panel[data-placement="left"][data-open="true"] {
  transform: translateX(0);
}

.panel[data-placement="bottom"] {
  left: 0;
  right: 0;
  bottom: 0;
  max-height: min(85vh, 480px);
  border-top: 1px solid var(--djong-border, #cbd5e1);
  border-radius: var(--djong-radius, 8px) var(--djong-radius, 8px) 0 0;
  transform: translateY(100%);
}

.panel[data-placement="bottom"][data-open="true"] {
  transform: translateY(0);
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 20px;
  border-bottom: 1px solid var(--djong-border, #cbd5e1);
}

.title {
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
}

.close-btn {
  appearance: none;
  border: 1px solid transparent;
  background: transparent;
  color: var(--djong-fg-muted, #475569);
  border-radius: var(--djong-radius-sm, 5px);
  width: 28px;
  height: 28px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  font-size: 1rem;
}

.close-btn:hover {
  background: var(--djong-bg-muted, #f1f5f9);
  color: var(--djong-fg, #0f172a);
}

.close-btn:focus-visible {
  outline: 2px solid var(--djong-focus-ring, #2563eb);
  outline-offset: 2px;
}

.body {
  padding: 20px;
  overflow: auto;
  flex: 1 1 auto;
}

.footer {
  padding: 12px 20px;
  border-top: 1px solid var(--djong-border, #cbd5e1);
  background: var(--djong-bg-subtle, #f8fafc);
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
`;

const VALID_PLACEMENTS = new Set(['left', 'right', 'bottom']);

export class DjongDrawer extends BaseElement {
  static tagName = 'djong-drawer';
  static observedAttributes = ['open', 'placement', 'label', 'close-on-backdrop', 'close-on-esc'];

  constructor() {
    super();
    if (typeof HTMLElement === 'undefined') return;
    this._root = this.attachShadow({ mode: 'open' });
    this._root.innerHTML = `
      <style>${STYLES}</style>
      <div class="backdrop" part="backdrop" data-open="false"></div>
      <aside class="panel" part="panel" role="dialog" aria-modal="true" aria-labelledby="djong-drawer-title" data-placement="right" data-open="false" tabindex="-1">
        <div class="header" part="header">
          <h2 class="title" id="djong-drawer-title" part="title"><slot name="header"></slot></h2>
          <button type="button" class="close-btn" part="close-button" aria-label="Close drawer">&times;</button>
        </div>
        <div class="body" part="body"><slot></slot></div>
        <div class="footer" part="footer"><slot name="footer"></slot></div>
      </aside>
    `;

    this._backdrop = this._root.querySelector('.backdrop');
    this._panel = this._root.querySelector('.panel');
    this._titleSlot = this._root.querySelector('slot[name="header"]');
    this._footerSlot = this._root.querySelector('slot[name="footer"]');
    this._footerEl = this._root.querySelector('.footer');
    this._closeBtn = this._root.querySelector('.close-btn');
    this._trap = createFocusTrap(this._panel);

    this._onKeyDown = (event) => {
      if (event.key === 'Escape' && this.open && this.getAttribute('close-on-esc') !== 'false') {
        event.preventDefault();
        this.close();
      }
    };

    this._closeBtn.addEventListener('click', () => this.close());
    this._backdrop.addEventListener('click', () => {
      if (this.getAttribute('close-on-backdrop') !== 'false') {
        this.close();
      }
    });
    this._footerSlot.addEventListener('slotchange', () => this._syncFooter());
  }

  connectedCallback() {
    this._syncPlacement();
    this._syncLabel();
    this._syncFooter();
    this._syncOpenState(this.hasAttribute('open'), false);
    if (typeof document !== 'undefined') {
      document.addEventListener('keydown', this._onKeyDown);
    }
  }

  disconnectedCallback() {
    if (typeof document !== 'undefined') {
      document.removeEventListener('keydown', this._onKeyDown);
    }
    this._trap?.deactivate();
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue || !this._panel) return;
    if (name === 'open') {
      this._syncOpenState(newValue !== null, true);
    } else if (name === 'placement') {
      this._syncPlacement();
    } else if (name === 'label') {
      this._syncLabel();
    }
  }

  get open() {
    return this.hasAttribute('open');
  }

  set open(val) {
    if (val) {
      this.setAttribute('open', '');
    } else {
      this.removeAttribute('open');
    }
  }

  get placement() {
    const raw = this.getAttribute('placement');
    return VALID_PLACEMENTS.has(raw) ? raw : 'right';
  }

  set placement(val) {
    this.setAttribute('placement', VALID_PLACEMENTS.has(val) ? val : 'right');
  }

  show() {
    this.open = true;
  }

  close() {
    this.open = false;
  }

  toggle() {
    this.open = !this.open;
  }

  _syncPlacement() {
    if (this._panel) {
      this._panel.setAttribute('data-placement', this.placement);
    }
  }

  _syncLabel() {
    if (!this._titleSlot) return;
    const label = this.getAttribute('label');
    if (label && this._titleSlot.assignedNodes().length === 0) {
      this._titleSlot.textContent = label;
    }
  }

  _syncFooter() {
    if (!this._footerEl || !this._footerSlot) return;
    const hasNodes = this._footerSlot.assignedNodes({ flatten: true }).length > 0;
    this._footerEl.style.display = hasNodes ? 'flex' : 'none';
  }

  _syncOpenState(isOpen, emit) {
    if (!this._panel || !this._backdrop) return;
    const val = isOpen ? 'true' : 'false';
    this._panel.setAttribute('data-open', val);
    this._backdrop.setAttribute('data-open', val);
    this._panel.setAttribute('aria-hidden', isOpen ? 'false' : 'true');

    if (isOpen) {
      this._trap.activate();
      if (emit) {
        this.dispatchEvent(new CustomEvent('djong-open', { bubbles: true, composed: true }));
      }
    } else {
      this._trap.deactivate();
      if (emit) {
        this.dispatchEvent(new CustomEvent('djong-close', { bubbles: true, composed: true }));
      }
    }
  }

  static define(tag = DjongDrawer.tagName) {
    if (typeof customElements !== 'undefined' && !customElements.get(tag)) {
      customElements.define(tag, DjongDrawer);
    }
  }
}
