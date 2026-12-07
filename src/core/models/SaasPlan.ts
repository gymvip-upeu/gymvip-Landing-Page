export interface SaasPlan {
  code: string;
  name: string;
  description: string;
  monthlyFeePen: number;
  annualFeePen: number;
  maxBranches: number;
  maxUsers: number;
  transactionCommissionPct: number;
  modules: string[];
}

function invalid(): never { throw new Error('SAAS_PLANS_INVALID'); }

function text(value: unknown, max: number, required = true): string {
  if (typeof value !== 'string' || value.length > max || (required && !value.trim())) return invalid();
  return value.trim();
}

function money(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 9_999_999_999.99
      || Number(value.toFixed(2)) !== value) return invalid();
  return value;
}

function limit(value: unknown): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 1) return invalid();
  return value;
}

export function isSaasPlanCode(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Z][A-Z0-9_-]{0,39}$/.test(value);
}

export function readActiveSaasPlans(body: unknown): SaasPlan[] {
  if (!Array.isArray(body)) return invalid();
  const codes = new Set<string>();
  const plans: SaasPlan[] = [];
  for (const row of body) {
    if (!row || typeof row !== 'object' || typeof row.isActive !== 'boolean') return invalid();
    if (!row.isActive) continue;
    const code = text(row.code, 40);
    if (!isSaasPlanCode(code) || codes.has(code)) return invalid();
    codes.add(code);
    let modules: unknown = row.includedModulesJson;
    if (typeof modules === 'string') {
      if (modules.length > 10000) return invalid();
      try { modules = JSON.parse(modules); } catch { return invalid(); }
    }
    if (!Array.isArray(modules) || modules.length > 100 || modules.some(item => typeof item !== 'string' || !/^[A-Z][A-Z0-9_]{0,63}$/.test(item))) return invalid();
    const commission = row.transactionCommissionPct;
    if (typeof commission !== 'number' || !Number.isFinite(commission) || commission < 0 || commission > 1) return invalid();
    plans.push({ code, name: text(row.name, 160), description: text(row.description ?? '', 2000, false),
      monthlyFeePen: money(row.monthlyFeePen), annualFeePen: money(row.annualFeePen),
      maxBranches: limit(row.maxBranches), maxUsers: limit(row.maxUsers),
      transactionCommissionPct: commission, modules: [...new Set(modules as string[])],
    });
  }
  return plans.sort((a, b) => a.monthlyFeePen - b.monthlyFeePen || a.code.localeCompare(b.code));
}

export function requestedSaasPlan(code: string | null, plans: readonly SaasPlan[]): SaasPlan | null {
  return plans.find(plan => plan.code === code) ?? null;
}

export function formatPlanMoney(value: number): string {
  return new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(value);
}

export function formatPlanCommission(value: number): string {
  return new Intl.NumberFormat('es-PE', { style: 'percent', maximumFractionDigits: 4 }).format(value);
}
