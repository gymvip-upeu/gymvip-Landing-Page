import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeApiBase, publicApiUrl, resolvePublicUrls } from '../../config/publicUrls.mjs';

test('API admite origen o raíz versionada y conserva el prefijo del proxy', () => {
  for (const base of ['https://api.example.test/gateway', 'https://api.example.test/gateway/', 'https://api.example.test/gateway/api/v1/']) {
    assert.equal(publicApiUrl(base, '/public/gyms'), 'https://api.example.test/gateway/api/v1/public/gyms');
    assert.equal(publicApiUrl(base, '/api/v1/public/gyms'), 'https://api.example.test/gateway/api/v1/public/gyms');
  }
});
test('configuración pública preserva aliases y utiliza una única dirección del portal', () => {
  const urls = resolvePublicUrls({PUBLIC_ADMIN_PORTAL_URL:'https://admin.example.test/portal/', PUBLIC_SITE_URL:'https://www.example.test/'});
  assert.equal(urls.adminHome, 'https://admin.example.test/portal/inicio');
  assert.equal(urls.downloadPage, 'https://www.example.test/descargar');
  assert.equal(resolvePublicUrls({PUBLIC_ADMIN_URL:'https://legacy.example.test/inicio'}).adminPortal,'https://legacy.example.test');
  assert.throws(() => resolvePublicUrls({PUBLIC_ADMIN_URL:'https://other.example.test/inicio', PUBLIC_ADMIN_PORTAL_URL:'https://admin.example.test'}));
});
test('solo se admite HTTP para loopback en desarrollo explícito', () => {
  assert.equal(resolvePublicUrls({DEV:true, PUBLIC_API_BASE_URL:'http://localhost:8081/api/v1/'}).apiBase,'http://localhost:8081');
  for(const value of ['http://api.example.test', 'http://localhost:8081', 'https://user:password@api.example.test', 'javascript:alert(1)', 'https://api.example.test?token=fake', 'https://api.example.test/#fragment']) {
    assert.throws(() => normalizeApiBase(value));
  }
});
test('la construcción de endpoints rechaza URLs externas y rutas administrativas', () => {
  for(const path of ['//external.example.test/public/x', 'https://external.example.test', '/clients', '/public/../clients', '/public/\\clients']) {
    assert.throws(() => publicApiUrl('https://api.example.test',path));
  }
});
test('rutas públicas rechazan segmentos codificados que alteran su jerarquía', () => {
  for(const path of ['/public/%2e%2e/clients', '/public/gyms/a%2fb', '/public/gyms/a%5cb']) {
    assert.throws(() => publicApiUrl('https://api.example.test', path));
  }
});
