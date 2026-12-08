import test from 'node:test';
import assert from 'node:assert/strict';
import { createSaasPlanRepository } from './HttpSaasPlanRepository.ts';

const plan = { code: 'PRO', name: 'Multisede', description: '', monthlyFeePen: 349, annualFeePen: 3490,
  maxBranches: 5, maxUsers: 35, transactionCommissionPct: 0.03, includedModulesJson: '[]', isActive: true };

test('consulta pública sin auth, sin caché y con señal de cancelación', async () => {
  const signal = new AbortController().signal;
  const repository = createSaasPlanRepository('https://api.example.test/prefix/api/v1', false, async (url, init) => {
    assert.equal(url, 'https://api.example.test/prefix/api/v1/public/saas-plans');
    assert.equal(init?.method, 'GET'); assert.equal(init?.credentials, 'omit'); assert.equal(init?.cache, 'no-store');
    assert.equal(init?.signal, signal); assert.equal(new Headers(init?.headers).has('authorization'), false);
    return Response.json([plan]);
  });
  assert.equal((await repository.listActive(signal))[0].code, 'PRO');
});

test('errores externos y cuerpos privados no llegan al consumidor', async () => {
  for (const response of [new Response('secret SQL trace', { status: 500 }), new Response('bad json'), Response.json({ private: true })]) {
    const repository = createSaasPlanRepository('https://api.example.test', false, async () => response);
    await assert.rejects(repository.listActive(new AbortController().signal), error => error instanceof Error && error.message === 'SAAS_PLANS_UNAVAILABLE');
  }
  const repository = createSaasPlanRepository('https://api.example.test', false, async () => { throw new Error('https://private.example/token'); });
  await assert.rejects(repository.listActive(new AbortController().signal), /SAAS_PLANS_UNAVAILABLE/);
});
