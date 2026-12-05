import test from 'node:test';
import assert from 'node:assert/strict';
import { isValidCompanyRuc, type CompanyRucLookup, type CompanyRucLookupResult } from '../models/CompanyRequest.ts';
import { CompanyRucForm, type CompanyRucFormState } from './CompanyRucForm.ts';

const rucA = '20601234565';
const rucB = '20601234573';
const found = (ruc: string): CompanyRucLookupResult => ({
  code: 'FOUND', ruc, businessName: `Empresa ${ruc}`, address: 'Av. de prueba 123',
  fiscalStatus: 'ACTIVO', fiscalCondition: 'HABIDO', source: 'APIPERUDEV',
});

function setup() {
  const requests: Array<{ ruc: string; signal: AbortSignal; resolve: (result: CompanyRucLookupResult) => void }> = [];
  const lookup: CompanyRucLookup = (ruc, signal) => new Promise(resolve => requests.push({ ruc, signal, resolve }));
  const fields = { businessName: '', address: '', city: 'Lima', district: 'Surco', contact: 'Contacto de prueba' };
  const states: CompanyRucFormState[] = [];
  const controller = new CompanyRucForm(lookup, {
    read: field => fields[field],
    write: (field, value) => { fields[field] = value; },
    show: state => { states.push(state); },
  });
  return { requests, fields, states, controller };
}

test('comprueba checksum peruano incluyendo ambos residuos especiales y exige once dígitos ASCII', () => {
  for (const ruc of [rucA, rucB, '20000000010', '20000000061']) assert.equal(isValidCompanyRuc(ruc), true);
  for (const ruc of ['', '2060123456', '20601234567', '２０６０１２３４５６５', '20601234565\n']) {
    assert.equal(isValidCompanyRuc(ruc), false);
  }
});

test('solo el undécimo dígito con checksum válido dispara una consulta automática', async () => {
  const { requests, controller, states } = setup();
  controller.setRuc(rucA);
  controller.setRuc('2060123456');
  await controller.consult('20601234567', 'input');
  assert.equal(requests.length, 0);
  await controller.consult('2060123456', 'blur');
  await controller.consult('20601234567', 'button');
  assert.equal(requests.length, 0);
  assert.deepEqual(states.at(-1), { kind: 'invalid' });
  const pending = controller.consult(rucA, 'input');
  assert.equal(requests.length, 1);
  requests[0]!.resolve(found(rucA));
  await pending;
});

test('deduplica blur y clic durante una consulta y después de un resultado resuelto', async () => {
  const { requests, controller } = setup();
  const pending = controller.consult(rucA, 'blur');
  await controller.consult(rucA, 'button');
  requests[0]!.resolve(found(rucA));
  await pending;
  await controller.consult(rucA, 'blur');
  await controller.consult(rucA, 'button');
  assert.equal(requests.length, 1);
});

test('al cambiar a B aborta A y su respuesta tardía no aplica ni cambia el estado visible', async () => {
  const { requests, fields, controller, states } = setup();
  const first = controller.consult(rucA, 'blur');
  controller.setRuc(rucB);
  const second = controller.consult(rucB, 'button');
  assert.equal(requests[0]?.signal.aborted, true);
  requests[1]!.resolve(found(rucB));
  await second;
  requests[0]!.resolve(found(rucA));
  await first;
  assert.equal(fields.businessName, `Empresa ${rucB}`);
  assert.deepEqual(states.at(-1), { kind: 'result', result: found(rucB) });
});

test('preserva edición manual durante la espera y al cambiar de RUC limpia solo el autocompletado previo', async () => {
  const { requests, fields, controller } = setup();
  const pending = controller.consult(rucA, 'blur');
  fields.businessName = 'Nombre declarado';
  controller.editField('businessName');
  requests[0]!.resolve(found(rucA));
  await pending;
  assert.deepEqual(fields, {
    businessName: 'Nombre declarado', address: 'Av. de prueba 123',
    city: 'Lima', district: 'Surco', contact: 'Contacto de prueba',
  });
  controller.setRuc(rucB);
  assert.equal(fields.businessName, 'Nombre declarado');
  assert.equal(fields.address, '');
});

test('un fallo conserva los datos y permite solo el reintento explícito si es recuperable', async () => {
  const { requests, fields, controller, states } = setup();
  fields.businessName = 'Nombre declarado';
  fields.address = 'Dirección declarada';
  const pending = controller.consult(rucA, 'blur');
  const result = { code: 'PROVIDER_UNAVAILABLE', retryable: true } as const;
  requests[0]!.resolve(result);
  await pending;
  assert.deepEqual(states.at(-1), { kind: 'result', result });
  assert.equal(fields.businessName, 'Nombre declarado');
  assert.equal(fields.address, 'Dirección declarada');
  await controller.consult(rucA, 'blur');
  assert.equal(requests.length, 1);
  const retry = controller.consult(rucA, 'button');
  assert.equal(requests.length, 2);
  requests[1]!.resolve(found(rucA));
  await retry;
  assert.equal(fields.businessName, 'Nombre declarado');
  assert.equal(fields.address, 'Dirección declarada');
});

test('el envío puede cerrar una consulta pendiente y mantener la declaración lista aunque responda después', async () => {
  const { requests, fields, controller, states } = setup();
  fields.businessName = 'Nombre declarado';
  fields.address = 'Dirección declarada';
  const pending = controller.consult(rucA, 'blur');
  controller.cancelPending();
  assert.equal(requests[0]?.signal.aborted, true);
  requests[0]!.resolve(found(rucA));
  await pending;
  assert.deepEqual(states.at(-1), { kind: 'idle' });
  assert.equal(fields.businessName, 'Nombre declarado');
  assert.equal(fields.address, 'Dirección declarada');
});
