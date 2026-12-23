import { BaseElement, validateFields } from '../primitives.js';

const STYLES = `
:host {
  display: block;
  font-family: var(--djong-font-sans, system-ui, -apple-system, sans-serif);
  color: var(--djong-fg, #0f172a);
}

.status {
  margin-top: 10px;
  font-size: 0.8125rem;
}

.status[data-state="error"] {
  color: var(--djong-danger, #dc2626);
}

.status[data-state="success"] {
  color: var(--djong-success, #15803d);
}
`;

export class DjongForm extends BaseElement {
  static tagName = 'djong-form';
  static observedAttributes = ['rpc', 'method'];

  constructor() {
    super();
    if (typeof HTMLElement === 'undefined') return;
    this._schema = null;
    this._submitting = false;

    this._root = this.attachShadow({ mode: 'open' });
    this._root.innerHTML = `
      <style>${STYLES}</style>
      <div class="container" part="container">
        <slot></slot>
        <div class="status" part="status" role="status" aria-live="polite" hidden></div>
      </div>
    `;
    this._statusEl = this._root.querySelector('.status');
    this._onSubmit = (event) => this._handleFormSubmit(event);
  }

  connectedCallback() {
    const form = this._getInnerForm();
    if (form) {
      form.setAttribute('novalidate', '');
      form.addEventListener('submit', this._onSubmit);
    }
  }

  disconnectedCallback() {
    const form = this._getInnerForm();
    if (form) {
      form.removeEventListener('submit', this._onSubmit);
    }
  }

  get schema() {
    return this._schema;
  }

  set schema(value) {
    this._schema = value && typeof value === 'object' ? value : null;
  }

  getValues() {
    const values = {};
    const fields = this._getFieldElements();
    for (const el of fields) {
      const name = el.getAttribute('name');
      if (!name) continue;
      if (el.type === 'checkbox') {
        values[name] = Boolean(el.checked);
      } else if (el.type === 'radio') {
        if (el.checked) values[name] = el.value;
        else if (!(name in values)) values[name] = '';
      } else {
        values[name] = el.value ?? '';
      }
    }
    return values;
  }

  inferSchema() {
    const inferred = {};
    const fields = this._getFieldElements();
    for (const el of fields) {
      const name = el.getAttribute('name');
      if (!name) continue;
      const rules = {};
      if (el.hasAttribute('required')) rules.required = el.dataset.requiredMessage || true;
      if (el.hasAttribute('minlength')) rules.minLength = Number(el.getAttribute('minlength'));
      if (el.hasAttribute('maxlength')) rules.maxLength = Number(el.getAttribute('maxlength'));
      if (el.hasAttribute('min')) rules.min = Number(el.getAttribute('min'));
      if (el.hasAttribute('max')) rules.max = Number(el.getAttribute('max'));
      if (el.hasAttribute('pattern')) rules.pattern = el.getAttribute('pattern');
      if (el.getAttribute('type') === 'email') rules.email = true;
      if (el.getAttribute('type') === 'url') rules.url = true;
      inferred[name] = { ...rules, ...(this._schema?.[name] || {}) };
    }
    if (this._schema) {
      for (const [key, rules] of Object.entries(this._schema)) {
        if (!inferred[key]) inferred[key] = rules;
      }
    }
    return inferred;
  }

  validate() {
    const values = this.getValues();
    const schema = this.inferSchema();
    const result = validateFields(values, schema);
    this._renderFieldErrors(result.errors);
    return { ...result, values };
  }

  reset() {
    const form = this._getInnerForm();
    if (form && typeof form.reset === 'function') {
      form.reset();
    }
    this._renderFieldErrors({});
    this._setStatus('', '');
  }

  async submit() {
    const result = this.validate();
    if (!result.valid) {
      this._setStatus('Please fix the highlighted validation errors.', 'error');
      this.dispatchEvent(
        new CustomEvent('djong-invalid', {
          bubbles: true,
          composed: true,
          detail: { errors: result.errors, values: result.values }
        })
      );
      return { ok: false, errors: result.errors };
    }

    this._setStatus('', '');
    const submitEvent = new CustomEvent('djong-submit', {
      bubbles: true,
      composed: true,
      cancelable: true,
      detail: { values: result.values }
    });
    const proceed = this.dispatchEvent(submitEvent);
    if (!proceed) return { ok: true, values: result.values };

    const rpcAttr = this.getAttribute('rpc');
    if (!rpcAttr || typeof fetch !== 'function') {
      return { ok: true, values: result.values };
    }

    const endpoint = rpcAttr.startsWith('/') ? rpcAttr : `/__djong/rpc/${rpcAttr}`;
    this._submitting = true;
    this.setAttribute('aria-busy', 'true');

    try {
      const response = await fetch(endpoint, {
        method: (this.getAttribute('method') || 'POST').toUpperCase(),
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(result.values)
      });

      const contentType = response.headers.get('content-type') || '';
      const payload = contentType.includes('application/json') ? await response.json() : await response.text();

      if (!response.ok) {
        const message = (payload && typeof payload === 'object' && payload.error) || `Request failed (${response.status})`;
        this._setStatus(String(message), 'error');
        this.dispatchEvent(
          new CustomEvent('djong-rpc-error', {
            bubbles: true,
            composed: true,
            detail: { status: response.status, error: message, payload }
          })
        );
        return { ok: false, status: response.status, error: message };
      }

      this._setStatus('Submitted successfully.', 'success');
      this.dispatchEvent(
        new CustomEvent('djong-rpc-success', {
          bubbles: true,
          composed: true,
          detail: { status: response.status, data: payload }
        })
      );
      return { ok: true, status: response.status, data: payload };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this._setStatus(message, 'error');
      this.dispatchEvent(
        new CustomEvent('djong-rpc-error', {
          bubbles: true,
          composed: true,
          detail: { status: 0, error: message }
        })
      );
      return { ok: false, error: message };
    } finally {
      this._submitting = false;
      this.removeAttribute('aria-busy');
    }
  }

  _handleFormSubmit(event) {
    event.preventDefault();
    if (!this._submitting) {
      this.submit();
    }
  }

  _getInnerForm() {
    return this.querySelector('form');
  }

  _getFieldElements() {
    return Array.from(this.querySelectorAll('input[name], select[name], textarea[name], djong-combobox[name]'));
  }

  _renderFieldErrors(errors) {
    const fields = this._getFieldElements();
    for (const el of fields) {
      const name = el.getAttribute('name');
      const messages = errors?.[name] || [];
      if (messages.length > 0) {
        el.setAttribute('aria-invalid', 'true');
      } else {
        el.removeAttribute('aria-invalid');
      }

      const errorSlot = this.querySelector(`[data-error-for="${name}"]`);
      if (errorSlot) {
        errorSlot.textContent = messages[0] || '';
        errorSlot.hidden = messages.length === 0;
      }
    }
  }

  _setStatus(message, state) {
    if (!this._statusEl) return;
    if (!message) {
      this._statusEl.textContent = '';
      this._statusEl.hidden = true;
      this._statusEl.removeAttribute('data-state');
      return;
    }
    this._statusEl.textContent = message;
    this._statusEl.setAttribute('data-state', state || 'info');
    this._statusEl.hidden = false;
  }

  static define(tag = DjongForm.tagName) {
    if (typeof customElements !== 'undefined' && !customElements.get(tag)) {
      customElements.define(tag, DjongForm);
    }
  }
}
