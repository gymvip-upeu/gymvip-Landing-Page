import test from 'node:test';
import assert from 'node:assert/strict';
import { readSaasTrialPolicy } from './SaasTrialPolicy.ts';

const policy = Object.freeze({ defaultDurationDays: 14, startsAt: 'LICENSE_CREATION', approvalRequired: true,
  contactActivationRequired: true, automaticRenewal: false });

test('política publicada conserva duración y no promete inicio después de activar', () => {
  assert.deepEqual(readSaasTrialPolicy(policy), policy);
  assert.equal(readSaasTrialPolicy({ ...policy, defaultDurationDays: 21 }).defaultDurationDays, 21);
});

test('contratos incompletos, renovables o con otro comienzo no publican una prueba', () => {
  for (const value of [null, [], {}, { ...policy, defaultDurationDays: 0 }, { ...policy, defaultDurationDays: 1.5 },
    { ...policy, defaultDurationDays: Number.NaN }, { ...policy, defaultDurationDays: '14' },
    { ...policy, approvalRequired: false }, { ...policy, contactActivationRequired: false },
    { ...policy, automaticRenewal: true }, { ...policy, startsAt: 'CONTACT_ACTIVATION' }]) {
    assert.throws(() => readSaasTrialPolicy(value), /^Error: SAAS_TRIAL_POLICY_UNAVAILABLE$/);
  }
});
