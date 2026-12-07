import test from 'node:test';
import assert from 'node:assert/strict';
import { readActiveSaasPlans, requestedSaasPlan, formatPlanMoney, formatPlanCommission } from './SaasPlan.ts';

export const plan = {
  code: 'STARTER', name: 'Sede única', description: 'Gestión de una sede',
  monthlyFeePen: 149, annualFeePen: 1490, maxBranches: 1, maxUsers: 8,
  transactionCommissionPct: 0.035, includedModulesJson: '["MEMBERS","APP_QR"]', isActive: true,
};

test('lee solo planes activos, ordenados por mensualidad y sin identificadores internos', () => {
  const plans = readActiveSaasPlans([
    { ...plan, code: 'PRO', monthlyFeePen: 349, maxBranches: 5 },
    { ...plan, id: 'interno' }, { ...plan, code: 'HIDDEN', isActive: false },
  ]);
  assert.deepEqual(plans.map(p => p.code), ['STARTER', 'PRO']);
  assert.deepEqual(plans[0].modules, ['MEMBERS', 'APP_QR']);
  assert.equal('id' in plans[0], false);
  assert.equal(plans[0].maxUsers, 8);
});

test('cero es un importe válido, nunca se convierte en tarifa inventada', () => {
  assert.equal(readActiveSaasPlans([{ ...plan, monthlyFeePen: 0 }])[0].monthlyFeePen, 0);
});

test('respeta códigos VARCHAR40 y rechaza el carácter 41', () => {
  const code = 'B'.repeat(40);
  const plans = readActiveSaasPlans([{ ...plan, code }]);
  assert.equal(plans.length, 1); assert.equal(plans[0].code, code);
  assert.equal(requestedSaasPlan(code, plans)?.code, code);
  assert.throws(() => readActiveSaasPlans([{ ...plan, code: 'B'.repeat(41) }]), /SAAS_PLANS_INVALID/);
});

test('respeta el máximo de dinero NUMERIC12_2 sin inventar un límite inferior', () => {
  const plans = readActiveSaasPlans([{ ...plan, monthlyFeePen: 1_000_000_000.01, annualFeePen: 9_999_999_999.99 }]);
  assert.equal(plans[0].annualFeePen, 9_999_999_999.99);
  assert.throws(() => readActiveSaasPlans([{ ...plan, monthlyFeePen: 10_000_000_000 }]), /SAAS_PLANS_INVALID/);
});

test('un historial de 100 planes inactivos no bloquea un plan activo', () => {
  const plans = readActiveSaasPlans([...Array.from({ length: 100 }, () => ({ isActive: false })), plan]);
  assert.equal(plans.length, 1);
});

test('contratos inválidos no publican un catálogo parcial ni interpretan ilimitados', () => {
  const invalid = [
    { monthlyFeePen: -1 }, { annualFeePen: Infinity }, { monthlyFeePen: '149' },
    { monthlyFeePen: 149.001 }, { maxBranches: 0 }, { maxUsers: 1.5 },
    { maxUsers: null }, { transactionCommissionPct: 1.1 }, { transactionCommissionPct: -0.1 },
    { includedModulesJson: '{bad' }, { includedModulesJson: '[1]' }, { name: '' },
    { code: 'PRO?admin=true' }, { isActive: 'true' },
  ];
  for (const patch of invalid) assert.throws(() => readActiveSaasPlans([plan, { ...plan, code: 'PRO', ...patch }]), /SAAS_PLANS_INVALID/);
  assert.throws(() => readActiveSaasPlans([plan, plan]), /SAAS_PLANS_INVALID/);
  for (const body of [null, {}, { plans: [plan] }]) assert.throws(() => readActiveSaasPlans(body), /SAAS_PLANS_INVALID/);
});

test('acepta módulos como array y catálogo vacío sin inventar ofertas', () => {
  assert.deepEqual(readActiveSaasPlans([{ ...plan, includedModulesJson: ['MEMBERS'] }])[0].modules, ['MEMBERS']);
  assert.deepEqual(readActiveSaasPlans([]), []);
  assert.deepEqual(readActiveSaasPlans([{ isActive: false }]), []);
});

test('la elección solo se conserva si coincide con un plan activo', () => {
  const plans = readActiveSaasPlans([plan]);
  assert.equal(requestedSaasPlan('STARTER', plans)?.code, 'STARTER');
  for (const code of [null, '', 'PRO', 'starter', '<script>', 'STARTER&x=1']) assert.equal(requestedSaasPlan(code, plans), null);
});

test('presenta PEN y comisión fraccional sin confundirla con soles ni pasarela', () => {
  assert.match(formatPlanMoney(149.5), /149[,.]50/);
  assert.match(formatPlanCommission(0.035), /3[,.]5\s?%/);
  assert.match(formatPlanCommission(0), /0\s?%/);
});
