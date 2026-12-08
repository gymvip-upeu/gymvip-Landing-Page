import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizedTrackingCode, companyRequestState, COMPANY_REQUEST_STATES } from './CompanyOnboarding.ts';

test('conserva códigos actuales e históricos y normaliza entrada sin aceptar texto arbitrario', () => {
  assert.equal(normalizedTrackingCode(' gym-a1b2c3d4 '), 'GYM-A1B2C3D4');
  assert.equal(normalizedTrackingCode('GYM-' + 'A'.repeat(28)), 'GYM-' + 'A'.repeat(28));
  for (const value of [null, {}, 'GYM-' + 'A'.repeat(9), 'GYM-' + 'A'.repeat(27), 'GYM-' + 'A'.repeat(29), 'GYM-123', 'GYM-<script>', 'GYM-ABCDEFGH']) assert.equal(normalizedTrackingCode(value), null);
});

test('solo estados reconocidos permiten presentar seguimiento confirmado', () => {
  for (const value of COMPANY_REQUEST_STATES) assert.equal(companyRequestState(value), value);
  for (const value of [null, {}, 'active', 'ACTIVADA<script>']) assert.equal(companyRequestState(value), null);
});
