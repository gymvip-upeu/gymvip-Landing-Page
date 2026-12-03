import test from 'node:test';
import assert from 'node:assert/strict';
import { createCompanyRucLookup } from './HttpCompanyRucLookup.ts';

const ruc = '20601234565';
const found = {
  success: true, code: 'FOUND', ruc, businessName: 'Consultada SAC',
  address: null, fiscalStatus: 'ACTIVO', fiscalCondition: 'HABIDO', source: 'APIPERUDEV',
};

test('la consulta fiscal usa la base pública configurada y envía solo el RUC sin credenciales', async () => {
  const signal = new AbortController().signal;
  const lookup = createCompanyRucLookup('https://api.example.test/proxy/api/v1', false, async (url, init) => {
    assert.equal(url, 'https://api.example.test/proxy/api/v1/public/company-ruc/lookup');
    assert.equal(init?.method, 'POST');
    assert.equal(init?.credentials, 'omit');
    assert.equal(init?.signal, signal);
    const headers = new Headers(init?.headers);
    assert.equal(headers.get('content-type'), 'application/json');
    assert.equal(headers.has('authorization'), false);
    assert.deepEqual(JSON.parse(String(init?.body)), { ruc });
    return Response.json({ ...found, city: 'No deducir', contactName: 'No autocompletar' });
  });

  assert.deepEqual(await lookup(ruc, signal), {
    code: 'FOUND', ruc, businessName: 'Consultada SAC', address: null,
    fiscalStatus: 'ACTIVO', fiscalCondition: 'HABIDO', source: 'APIPERUDEV',
  });
});

test('errores HTTP reconocidos usan el código y omiten el texto y datos arbitrarios del cuerpo', async () => {
  const signal = new AbortController().signal;
  for (const [status, code, retryable] of [
    [400, 'INVALID_RUC', false],
    [404, 'DOCUMENT_NOT_FOUND', false],
    [429, 'RATE_LIMITED', true],
    [429, 'PROVIDER_QUOTA_EXCEEDED', false],
    [502, 'PROVIDER_INVALID_RESPONSE', false],
    [503, 'PROVIDER_UNAVAILABLE', true],
    [503, 'PROVIDER_NOT_CONFIGURED', false],
  ] as const) {
    const lookup = createCompanyRucLookup('https://api.example.test', false, async () => Response.json({
      success: false, code, retryable, message: 'detalle interno simulado', trace: 'no exponer',
    }, { status }));
    assert.deepEqual(await lookup(ruc, signal), { code, retryable });
  }
});

test('una respuesta HTTP de error desconocida o cuerpo ilegible usa una salida pública genérica', async () => {
  const signal = new AbortController().signal;
  const unknown = createCompanyRucLookup('https://api.example.test', false, async () =>
    Response.json({ success: false, code: 'INTERNO', message: 'detalle interno simulado' }, { status: 500 }));
  assert.deepEqual(await unknown(ruc, signal), { code: 'PROVIDER_UNAVAILABLE', retryable: true });

  const limited = createCompanyRucLookup('https://api.example.test', false, async () =>
    new Response('proxy rate limit', { status: 429 }));
  assert.deepEqual(await limited(ruc, signal), { code: 'RATE_LIMITED', retryable: true });

  const malformed = createCompanyRucLookup('https://api.example.test', false, async () => new Response('invalid JSON'));
  assert.deepEqual(await malformed(ruc, signal), { code: 'PROVIDER_INVALID_RESPONSE', retryable: true });
});

test('un FOUND que corresponde a otro RUC se rechaza como respuesta inválida', async () => {
  const lookup = createCompanyRucLookup('https://api.example.test', false, async () =>
    Response.json({ ...found, ruc: '20601234573' }));
  assert.deepEqual(await lookup(ruc, new AbortController().signal), { code: 'PROVIDER_INVALID_RESPONSE', retryable: true });
});
