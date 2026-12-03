import test from 'node:test';
import assert from 'node:assert/strict';
import { createCompanyActivationApi, readActivationToken } from './HttpCompanyActivation.ts';

const token = 'c'.repeat(64);

test('la activación reconoce enlaces canónicos y legados sin aceptar tokens ambiguos', () => {
  assert.equal(readActivationToken(`#token=${token}`), token);
  assert.equal(readActivationToken(`#${token}`), token);
  for (const bad of ['', '#', '#token=oops', `#token=${token}&token=${token}`, `#token=${token}\n`]) {
    assert.equal(readActivationToken(bad), null);
  }
});

test('carga términos y privacidad vigentes por el endpoint público sin enviar token ni credenciales', async () => {
  const result = createCompanyActivationApi('https://api.example.test/via/api/v1', false, async (url, init) => {
    assert.equal(url, 'https://api.example.test/via/api/v1/public/legal/documents');
    assert.equal(init?.credentials, 'omit');
    assert.equal(init?.body, undefined);
    return Response.json([
      { documentCode: 'TERMS_OF_SERVICE', version: 'fixture-v2', title: 'Términos', contentMarkdown: '<img onerror="alert(1)">' },
      { documentCode: 'PRIVACY_POLICY', version: 'fixture-v1', title: 'Privacidad', contentMarkdown: 'Política actual' },
      { documentCode: 'OTHER', title: 'No mostrar', contentMarkdown: 'Sin alcance' },
    ]);
  });
  assert.deepEqual(await result.loadLegal(), {
    version: 'fixture-v2',
    terms: { title: 'Términos', text: '<img onerror="alert(1)">' },
    privacy: { title: 'Privacidad', text: 'Política actual' },
  });
});

test('la aceptación se declara solamente con la versión leída y el backend conserva el enlace legado', async () => {
  const bodies: unknown[] = [];
  const api = createCompanyActivationApi('https://api.example.test', false, async (url, init) => {
    assert.equal(url, 'https://api.example.test/api/v1/public/company-activation');
    assert.equal(init?.method, 'POST');
    assert.equal(init?.credentials, 'omit');
    assert.equal(new Headers(init?.headers).has('authorization'), false);
    bodies.push(JSON.parse(String(init?.body)));
    return new Response(null, { status: 204 });
  });
  assert.equal(await api.activate(token, 'contraseña-test', null), 'activated');
  assert.equal(await api.activate(token, 'contraseña-test', 'fixture-v2'), 'activated');
  assert.deepEqual(bodies, [
    { token, password: 'contraseña-test' },
    { token, password: 'contraseña-test', legalAccepted: true, legalVersion: 'fixture-v2' },
  ]);
});

test('clasifica errores conocidos y deja fuera cualquier mensaje del servidor', async () => {
  for (const [status, code, expected] of [
    [400, 'LEGAL_ACCEPTANCE_REQUIRED', 'legal-required'],
    [409, 'LEGAL_VERSION_OUTDATED', 'legal-outdated'],
    [409, 'INVITATION_INVALID_OR_EXPIRED', 'invalid-link'],
    [404, 'RESOURCE_NOT_FOUND', 'invalid-link'],
    [400, 'VALIDATION_ERROR', 'invalid-password'],
    [503, 'UNKNOWN', 'unavailable'],
  ] as const) {
    const api = createCompanyActivationApi('https://api.example.test', false, async () =>
      Response.json({ code, message: 'detalle interno de prueba' }, { status }));
    assert.equal(await api.activate(token, 'contraseña-test', null), expected);
  }
});
