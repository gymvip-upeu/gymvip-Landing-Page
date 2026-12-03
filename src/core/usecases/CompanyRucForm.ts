import { isValidCompanyRuc, type CompanyRucLookup, type CompanyRucLookupResult } from '../models/CompanyRequest.ts';

const FISCAL_FIELDS = ['businessName', 'address'] as const;
type FiscalField = typeof FISCAL_FIELDS[number];

export type CompanyRucFormState =
  | { kind: 'idle' | 'invalid' | 'loading' }
  | { kind: 'result'; result: CompanyRucLookupResult };

interface CompanyRucFormView {
  read(field: FiscalField): string;
  write(field: FiscalField, value: string): void;
  show(state: CompanyRucFormState): void;
}

export class CompanyRucForm {
  private ruc = '';
  private pending: AbortController | null = null;
  private result: CompanyRucLookupResult | null = null;
  private readonly edits = { businessName: 0, address: 0 };
  private readonly autofilled: Partial<Record<FiscalField, string>> = {};
  private readonly lookup: CompanyRucLookup;
  private readonly view: CompanyRucFormView;

  constructor(lookup: CompanyRucLookup, view: CompanyRucFormView) {
    this.lookup = lookup;
    this.view = view;
  }

  setRuc(value: string): void {
    const ruc = value.trim();
    if (this.ruc === ruc) return;

    this.ruc = ruc;
    this.abortPending();
    this.result = null;
    for (const field of FISCAL_FIELDS) {
      const previous = this.autofilled[field];
      if (previous !== undefined && this.view.read(field) === previous) this.view.write(field, '');
      delete this.autofilled[field];
    }
    this.view.show({ kind: 'idle' });
  }

  editField(field: FiscalField): void {
    this.edits[field]++;
    delete this.autofilled[field];
  }

  cancelPending(): void {
    if (!this.pending) return;
    this.abortPending();
    this.view.show({ kind: 'idle' });
  }

  async consult(value: string, trigger: 'input' | 'blur' | 'button'): Promise<void> {
    this.setRuc(value);
    const ruc = this.ruc;
    if (!isValidCompanyRuc(ruc)) {
      if (trigger === 'button' || (trigger === 'blur' && ruc)) this.view.show({ kind: 'invalid' });
      return;
    }
    if (this.pending || (this.result && (
      trigger !== 'button' || this.result.code === 'FOUND' || !this.result.retryable
    ))) return;

    const attempt = new AbortController();
    this.pending = attempt;
    this.result = null;
    const edits = { ...this.edits };
    const before = {
      businessName: this.view.read('businessName'),
      address: this.view.read('address'),
    };
    this.view.show({ kind: 'loading' });

    const result = await this.lookup(ruc, attempt.signal).catch((): CompanyRucLookupResult => ({
      code: 'PROVIDER_UNAVAILABLE', retryable: true,
    }));
    if (this.pending !== attempt) return;

    this.pending = null;
    this.result = result.code === 'FOUND' && result.ruc !== ruc
      ? { code: 'PROVIDER_INVALID_RESPONSE', retryable: true }
      : result;
    if (this.result.code === 'FOUND') {
      for (const field of FISCAL_FIELDS) {
        const value = this.result[field];
        if (value && !before[field].trim() && edits[field] === this.edits[field] && before[field] === this.view.read(field)) {
          this.view.write(field, value);
          this.autofilled[field] = value;
        }
      }
    }
    this.view.show({ kind: 'result', result: this.result });
  }

  private abortPending(): void {
    const attempt = this.pending;
    this.pending = null;
    attempt?.abort();
  }
}
