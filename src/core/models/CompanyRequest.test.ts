import test from 'node:test';
import assert from 'node:assert/strict';
import { companyRequestFromForm, validateCompanyRequest } from './CompanyRequest.ts';

test('conserva el código del catálogo sin sustituir otros planes por PRO', () => {
  const data = new FormData();
  data.set('requestedPlanCode', 'BUSINESS');
  assert.equal(companyRequestFromForm(data).requestedPlanCode, 'BUSINESS');
  data.delete('requestedPlanCode');
  assert.equal(companyRequestFromForm(data).requestedPlanCode, '');
});

test('la validación de formato admite códigos configurables y rechaza códigos malformados', () => {
  assert.equal(validateCompanyRequest({ requestedPlanCode: 'BUSINESS' }).some(e => e.includes('plan SaaS')), false);
  const data = new FormData(); data.set('requestedPlanCode', 'B'.repeat(40));
  assert.equal(companyRequestFromForm(data).requestedPlanCode, 'B'.repeat(40));
  assert.equal(validateCompanyRequest({ requestedPlanCode: 'B'.repeat(40) }).some(e => e.includes('plan SaaS')), false);
  for (const code of ['', 'PRO&admin=true', 'A'.repeat(41)]) {
    assert.equal(validateCompanyRequest({ requestedPlanCode: code }).some(e => e.includes('plan SaaS')), true);
  }
});

test('validateCompanyRequest exige RUC de 11 dígitos y consentimiento legal explícito', () => {
  const errors = validateCompanyRequest({
    businessName: 'Gym Demo',
    ruc: '12345',
    city: 'Lima',
    district: 'Surco',
    contactName: 'Luis',
    contactEmail: 'luis@gymdemo.pe',
    contactPhone: '987654321',
    requestedPlanCode: 'PRO',
    legalAccepted: false,
  });
  assert.ok(errors.some((e) => e.includes('11 dígitos')));
  assert.ok(errors.some((e) => e.includes('Política de Privacidad')));
});

test('validateCompanyRequest aprueba solicitud empresarial B2B completa', () => {
  const errors = validateCompanyRequest({
    businessName: 'Fit Club Perú SAC',
    ruc: '20601234565',
    city: 'Juliaca',
    district: 'San Román',
    contactName: 'María Torres',
    contactEmail: 'gerencia@fitclub.pe',
    contactPhone: '+51 951 222 333',
    branchesCount: 2,
    estimatedMembers: 240,
    requestedPlanCode: 'PRO',
    legalAccepted: true,
    legalVersion: 'v2.0-2026',
  });
  assert.deepEqual(errors, []);
});

test('validateCompanyRequest rechaza un RUC de once dígitos con checksum incorrecto', () => {
  assert.ok(validateCompanyRequest({ ruc: '20601234567' }).some(error => error.includes('dígito verificador')));
});

test('la solicitud conserva dirección, ubicación, contacto y consentimiento declarado sin evidencia fiscal', () => {
  const data = new FormData();
  for (const [name, value] of Object.entries({
    ruc: '20601234565',
    businessName: ' Gimnasio de prueba SAC ',
    commercialName: ' Gimnasio de prueba ',
    address: ' Av. de prueba 123 ',
    city: ' Lima ',
    district: ' Surco ',
    contactName: ' Contacto de prueba ',
    contactEmail: 'prueba@example.test',
    contactPhone: '+51 951 222 333',
    requestedPlanCode: 'STARTER',
    branchesCount: '2',
    estimatedMembers: '75',
    message: ' Consulta de prueba ',
    legalAccepted: 'on',
    fiscalStatus: 'ACTIVO',
    fiscalCondition: 'HABIDO',
  })) data.set(name, value);

  assert.deepEqual(companyRequestFromForm(data), {
    ruc: '20601234565',
    businessName: 'Gimnasio de prueba SAC',
    commercialName: 'Gimnasio de prueba',
    address: 'Av. de prueba 123',
    city: 'Lima',
    district: 'Surco',
    contactName: 'Contacto de prueba',
    contactEmail: 'prueba@example.test',
    contactPhone: '+51 951 222 333',
    requestedPlanCode: 'STARTER',
    branchesCount: 2,
    estimatedMembers: 75,
    message: 'Consulta de prueba',
    legalAccepted: true,
    legalVersion: 'v2.1-2026-11-29',
  });
});
