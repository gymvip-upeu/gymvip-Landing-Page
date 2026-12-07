import test from 'node:test';
import assert from 'node:assert/strict';
import { createSaasTrialPolicyRepository } from './HttpSaasTrialPolicyRepository.ts';

const policy = { defaultDurationDays: 14, startsAt: 'LICENSE_CREATION', approvalRequired: true,
  contactActivationRequired: true, automaticRenewal: false };

test('consulta de política sin credenciales ni efectos y conserva prefijo y cancelación', async () => {
  const signal = new AbortController().signal;
  let calls = 0;
  const repository = createSaasTrialPolicyRepository('https://api.example.test/prefix/api/v1', false, async (url, init) => {
    calls++;
    assert.equal(url, 'https://api.example.test/prefix/api/v1/public/saas-trial-policy');
    assert.equal(init?.method, 'GET'); assert.equal(init?.credentials, 'omit'); assert.equal(init?.cache, 'no-store');
    assert.equal(init?.redirect, 'error'); assert.equal(init?.signal, signal);
    assert.equal(new Headers(init?.headers).has('authorization'), false);
    return Response.json(policy);
  });
  assert.deepEqual(await repository.read(signal), policy);
  assert.equal(calls, 1);
});

test('un endpoint ausente, contrato inválido o fallo privado no inventa condiciones ni expone detalles', async () => {
  for (const response of [new Response('private SQL token', { status: 404 }), new Response('bad json'), Response.json({ private: true })]) {
    const repository = createSaasTrialPolicyRepository('https://api.example.test', false, async () => response);
    await assert.rejects(repository.read(), /^Error: SAAS_TRIAL_POLICY_UNAVAILABLE$/);
  }
  const repository = createSaasTrialPolicyRepository('https://api.example.test', false, async () => { throw new Error('https://private.example/token'); });
  await assert.rejects(repository.read(), /^Error: SAAS_TRIAL_POLICY_UNAVAILABLE$/);
});
