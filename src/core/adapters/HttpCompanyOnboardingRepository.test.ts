import test from 'node:test';
import assert from 'node:assert/strict';
import { createCompanyOnboardingRepository } from './HttpCompanyOnboardingRepository.ts';
import { companyRequestFromForm } from '../models/CompanyRequest.ts';
import { createServer } from 'node:http';
const payload = companyRequestFromForm(new FormData());
const code = 'GYM-' + 'A'.repeat(28);
const signal = new AbortController().signal;

test('confirma únicamente recibo válido, con POST único sin credenciales ni caché', async () => {
  let calls = 0;
  const repo = createCompanyOnboardingRepository('https://api.example.test/prefix', false, async (url, init) => {
    calls++; assert.equal(url, 'https://api.example.test/prefix/api/v1/public/company-requests');
    assert.equal(init?.method, 'POST'); assert.equal(init?.credentials, 'omit'); assert.equal(init?.cache, 'no-store'); assert.equal(init?.signal, signal);
    assert.equal(new Headers(init?.headers).has('authorization'), false); assert.deepEqual(JSON.parse(String(init?.body)), payload);
    return Response.json({ id: 'no-exponer', trackingCode: code, status: 'RECIBIDA' });
  });
  assert.deepEqual(await repo.submit(payload, signal), { outcome: 'RECEIVED', trackingCode: code, status: 'RECIBIDA' });
  assert.equal(calls, 1);
});

test('respuestas exitosas incompletas, 5xx y pérdida de transporte quedan inciertas sin reenvío', async () => {
  for (const response of [Response.json({}), Response.json({ trackingCode: code, status: 'ACTIVADA' }), Response.json({ trackingCode: 'undefined', status: 'RECIBIDA' }), new Response('no-json'), Response.json({ message: 'SQL password internal.example' }, { status: 500 })]) {
    let calls = 0;
    const repo = createCompanyOnboardingRepository('https://api.example.test', false, async () => { calls++; return response; });
    assert.deepEqual(await repo.submit(payload, signal), { outcome: 'UNKNOWN' }); assert.equal(calls, 1);
  }
  let calls = 0;
  const repo = createCompanyOnboardingRepository('https://api.example.test', false, async () => { calls++; throw new Error('https://internal.example/token'); });
  assert.deepEqual(await repo.submit(payload, signal), { outcome: 'UNKNOWN' }); assert.equal(calls, 1);
});

test('rechazos explícitos no reutilizan mensajes arbitrarios del servidor', async () => {
  for (const [status, reason] of [[400, 'INVALID_REQUEST'], [422, 'INVALID_REQUEST'], [429, 'RATE_LIMITED']] as const) {
    const repo = createCompanyOnboardingRepository('https://api.example.test', false, async () => Response.json({ message: 'private trace' }, { status }));
    assert.deepEqual(await repo.submit(payload, signal), { outcome: 'REJECTED', reason });
  }
});

test('un recibo nuevo exige los 28 dígitos hexadecimales completos', async () => {
  for (const length of [8, 9, 27, 29]) {
    const repo = createCompanyOnboardingRepository('https://api.example.test', false, async () => Response.json({ trackingCode: 'GYM-' + 'A'.repeat(length), status: 'RECIBIDA' }));
    assert.deepEqual(await repo.submit(payload, signal), { outcome: 'UNKNOWN' });
  }
});

test('307 y 308 reales no reenvían el alta ni el código de seguimiento a otro destino', { timeout: 15000 }, async () => {
  for (const status of [307, 308]) {
    let destinationRequests = 0;
    const destination = createServer((_req, res) => { destinationRequests++; res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({ trackingCode: code, status: 'RECIBIDA' })); });
    await new Promise<void>(resolve => destination.listen(0, '127.0.0.1', resolve));
    const address = destination.address(); assert.ok(address && typeof address !== 'string');
    const source = createServer((_req, res) => { res.writeHead(status, { location: `http://127.0.0.1:${address.port}/sink` }); res.end(); });
    await new Promise<void>(resolve => source.listen(0, '127.0.0.1', resolve));
    const sourceAddress = source.address(); assert.ok(sourceAddress && typeof sourceAddress !== 'string');
    try {
      const repo = createCompanyOnboardingRepository(`http://127.0.0.1:${sourceAddress.port}`, true);
      assert.deepEqual(await repo.submit(payload, signal), { outcome: 'UNKNOWN' });
      assert.deepEqual(await repo.track(code, signal), { outcome: 'UNAVAILABLE' });
      assert.equal(destinationRequests, 0);
    } finally { source.closeAllConnections(); destination.closeAllConnections(); await Promise.all([new Promise<void>(resolve => source.close(() => resolve())), new Promise<void>(resolve => destination.close(() => resolve()))]); }
  }
});

test('seguimiento omite credenciales y datos privados, valida estado y no consulta códigos inválidos', async () => {
  let calls = 0;
  const repo = createCompanyOnboardingRepository('https://api.example.test', false, async (url, init) => {
    calls++; assert.equal(url, 'https://api.example.test/api/v1/public/company-requests/' + code);
    assert.equal(init?.credentials, 'omit'); assert.equal(init?.cache, 'no-store'); assert.equal(init?.signal, signal);
    return Response.json({ status: 'ACTIVADA', contactEmail: 'private@example.test', invitationToken: 'secret' });
  });
  assert.deepEqual(await repo.track(code.toLowerCase(), signal), { outcome: 'FOUND', status: 'ACTIVADA' });
  assert.deepEqual(await repo.track('<script>', signal), { outcome: 'INVALID_CODE' }); assert.equal(calls, 1);
});

test('404, estados desconocidos y error de seguimiento no exponen respuesta bruta', async () => {
  for (const [response, outcome] of [[Response.json({ private: true }, { status: 404 }), 'NOT_FOUND'], [Response.json({ status: '<script>' }), 'UNAVAILABLE'], [Response.json({ message: 'SQL internal' }, { status: 503 }), 'UNAVAILABLE']] as const) {
    const repo = createCompanyOnboardingRepository('https://api.example.test', false, async () => response);
    assert.deepEqual(await repo.track(code, signal), { outcome });
  }
});
