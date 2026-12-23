/**
 * TypeScript declarations for @djong/ui
 */

export type ThemeMode = 'light' | 'dark' | 'system';

export interface ThemeTokens {
  bg?: string;
  'bg-subtle'?: string;
  'bg-muted'?: string;
  fg?: string;
  'fg-muted'?: string;
  border?: string;
  'border-strong'?: string;
  accent?: string;
  'accent-fg'?: string;
  danger?: string;
  'danger-fg'?: string;
  success?: string;
  warning?: string;
  info?: string;
  overlay?: string;
  shadow?: string;
  radius?: string;
  'radius-sm'?: string;
  'font-sans'?: string;
  'font-mono'?: string;
  'focus-ring'?: string;
  [token: string]: string | undefined;
}

export interface ThemeOptions {
  tokens?: ThemeTokens;
  target?: HTMLElement;
}

export interface CreateThemeCssOptions {
  selector?: string;
  prefix?: string;
}

export interface FuzzyFilterOptions<T> {
  keys?: string[];
  getText?: (item: T) => string;
  limit?: number;
}

export type SortDirection = 'asc' | 'desc';

export interface PaginateResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  startIndex: number;
  endIndex: number;
}

export interface TableColumn {
  key: string;
  label?: string;
  sortable?: boolean;
}

export interface FieldValidationRule {
  required?: boolean | string;
  minLength?: number;
  minLengthMessage?: string;
  maxLength?: number;
  maxLengthMessage?: string;
  min?: number;
  minMessage?: string;
  max?: number;
  maxMessage?: string;
  email?: boolean | string;
  url?: boolean | string;
  pattern?: RegExp | string;
  patternMessage?: string;
  custom?: (value: unknown, allValues: Record<string, unknown>) => boolean | string | void;
  customMessage?: string;
}

export type ValidationSchema = Record<string, FieldValidationRule>;

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string[]>;
}

export interface FocusTrapOptions {
  initialFocus?: HTMLElement | string | null;
  returnFocus?: boolean;
}

export interface FocusTrap {
  activate(): void;
  deactivate(): void;
  isActive(): boolean;
  getFocusable(): HTMLElement[];
}

export type ToastVariant = 'info' | 'success' | 'warning' | 'error';

export type ToastPosition =
  | 'top-right'
  | 'top-left'
  | 'bottom-right'
  | 'bottom-left'
  | 'top-center'
  | 'bottom-center';

export interface ToastOptions {
  title?: string;
  message?: string;
  variant?: ToastVariant;
  duration?: number;
  dismissible?: boolean;
  position?: ToastPosition;
}

export interface ToastHandle {
  id: string;
  dismiss(): void;
}

export interface CommandItem {
  id?: string;
  label: string;
  group?: string;
  description?: string;
  shortcut?: string;
  keywords?: string[] | string;
  action?: (item: CommandItem) => void;
  [key: string]: unknown;
}

export interface ComboboxOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface RegisterAllOptions {
  prefix?: string;
}

export declare const BaseElement: typeof HTMLElement;
export declare const DEFAULT_LIGHT_TOKENS: Readonly<Required<Omit<ThemeTokens, never>>>;
export declare const DEFAULT_DARK_TOKENS: Readonly<Required<Omit<ThemeTokens, never>>>;

export declare function fuzzyScore(query: string, target: string): number;
export declare function fuzzyFilter<T>(items: T[], query: string, options?: FuzzyFilterOptions<T>): T[];
export declare function sortRows<T extends Record<string, unknown>>(rows: T[], key: string, direction?: SortDirection): T[];
export declare function filterRows<T extends Record<string, unknown>>(rows: T[], query: string, keys?: string[]): T[];
export declare function paginateRows<T>(rows: T[], page?: number, pageSize?: number): PaginateResult<T>;
export declare function toCsv(rows: Record<string, unknown>[], columns?: Array<string | TableColumn>): string;
export declare function validateField(value: unknown, rules?: FieldValidationRule, allValues?: Record<string, unknown>): string[];
export declare function validateFields(values: Record<string, unknown>, schema: ValidationSchema): ValidationResult;
export declare function createThemeCss(tokens?: ThemeTokens, options?: CreateThemeCssOptions): string;
export declare function theme(modeOrTokens?: ThemeMode | ThemeTokens, options?: ThemeOptions): string;
export declare function createFocusTrap(container: HTMLElement | ShadowRoot | null, options?: FocusTrapOptions): FocusTrap;

export declare class DjongDialog extends HTMLElement {
  static tagName: 'djong-dialog';
  static observedAttributes: string[];
  static define(tag?: string): void;
  open: boolean;
  show(): void;
  showModal(): void;
  close(returnValue?: string): void;
}

export declare class DjongDrawer extends HTMLElement {
  static tagName: 'djong-drawer';
  static observedAttributes: string[];
  static define(tag?: string): void;
  open: boolean;
  placement: 'left' | 'right' | 'bottom';
  show(): void;
  close(): void;
  toggle(): void;
}

export declare class DjongTabs extends HTMLElement {
  static tagName: 'djong-tabs';
  static observedAttributes: string[];
  static define(tag?: string): void;
  value: string;
  getTabs(): Element[];
  getPanels(): Element[];
  select(valueOrIndex: string | number): void;
}

export declare class DjongToast extends HTMLElement {
  static tagName: 'djong-toast';
  static observedAttributes: string[];
  static define(tag?: string): void;
  readonly max: number;
  push(options?: string | ToastOptions): ToastHandle;
  dismiss(id: string): void;
  clear(): void;
}

export interface ToastFunction {
  (messageOrOptions: string | ToastOptions, options?: ToastOptions): ToastHandle;
  info(message: string, options?: ToastOptions): ToastHandle;
  success(message: string, options?: ToastOptions): ToastHandle;
  warning(message: string, options?: ToastOptions): ToastHandle;
  error(message: string, options?: ToastOptions): ToastHandle;
}

export declare const toast: ToastFunction;

export declare class DjongCommand extends HTMLElement {
  static tagName: 'djong-command';
  static observedAttributes: string[];
  static define(tag?: string): void;
  open: boolean;
  items: CommandItem[];
  setItems(list: CommandItem[]): void;
  show(): void;
  close(): void;
  toggle(): void;
}

export declare class DjongTable extends HTMLElement {
  static tagName: 'djong-table';
  static observedAttributes: string[];
  static define(tag?: string): void;
  columns: Array<string | TableColumn>;
  rows: Record<string, unknown>[];
  pageSize: number;
  getCsv(): string;
  exportCsv(filename?: string): string;
  render(): void;
}

export declare class DjongCombobox extends HTMLElement {
  static tagName: 'djong-combobox';
  static observedAttributes: string[];
  static define(tag?: string): void;
  options: Array<string | ComboboxOption>;
  value: string;
  disabled: boolean;
  open(): void;
  close(): void;
}

export declare class DjongForm extends HTMLElement {
  static tagName: 'djong-form';
  static observedAttributes: string[];
  static define(tag?: string): void;
  schema: ValidationSchema | null;
  getValues(): Record<string, unknown>;
  inferSchema(): ValidationSchema;
  validate(): ValidationResult & { values: Record<string, unknown> };
  reset(): void;
  submit(): Promise<{ ok: boolean; status?: number; data?: unknown; error?: string; errors?: Record<string, string[]>; values?: Record<string, unknown> }>;
}

export declare const COMPONENT_REGISTRY: Readonly<{
  'djong-dialog': typeof DjongDialog;
  'djong-drawer': typeof DjongDrawer;
  'djong-tabs': typeof DjongTabs;
  'djong-toast': typeof DjongToast;
  'djong-command': typeof DjongCommand;
  'djong-table': typeof DjongTable;
  'djong-combobox': typeof DjongCombobox;
  'djong-form': typeof DjongForm;
}>;

export declare function registerAll(options?: RegisterAllOptions): string[];

declare global {
  interface HTMLElementTagNameMap {
    'djong-dialog': DjongDialog;
    'djong-drawer': DjongDrawer;
    'djong-tabs': DjongTabs;
    'djong-toast': DjongToast;
    'djong-command': DjongCommand;
    'djong-table': DjongTable;
    'djong-combobox': DjongCombobox;
    'djong-form': DjongForm;
  }
}
