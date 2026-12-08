import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
const require = createRequire(new URL('../package.json', import.meta.url));
let chromium;
try { ({ chromium } = require('playwright')); }
catch { ({ chromium } = createRequire(new URL('../../gymvip-frontend/package.json', import.meta.url))('playwright')); }
const base = process.env.QA_BASE_URL || 'http://127.0.0.1:4324';
assert.ok(['127.0.0.1', 'localhost'].includes(new URL(base).hostname), 'Solo QA local.');
const out = resolve(process.env.QA_EVIDENCE_DIR || 'node_modules/.cache/qa-plans');
await mkdir(out, { recursive: true });
const starter = { code: 'STARTER', name: 'Una sede', description: 'Plan de prueba sintético', monthlyFeePen: 149.5,
  annualFeePen: 1490, maxBranches: 1, maxUsers: 8, transactionCommissionPct: .035, includedModulesJson: '["MEMBERS"]', isActive: true };
const plans = [starter, { ...starter, code: 'PRO', name: 'Multisede', maxBranches: 5, maxUsers: 35, monthlyFeePen: 349 },
  { ...starter, code: 'BUSINESS', name: 'Plan configurable', maxBranches: 25, maxUsers: 150, monthlyFeePen: 749 },
  { ...starter, code: 'INACTIVE', name: 'No publicar', isActive: false }];
const configuredCode = 'B'.repeat(40);
const trackingCode = 'GYM-' + 'A'.repeat(28);
plans[2].code = configuredCode;
const browser = await chromium.launch({ headless: true, ...(process.platform === 'win32' ? { channel: 'msedge' } : {}) });
const results = [];
async function fixture(width, initial = 'normal') {
  const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
  const state = { scenario: initial, trial: 'normal', submission: 'normal', tracking: 'normal', submissions: [], errors: [] };
  await context.route('**/*', async route => {
    const req = route.request(), url = new URL(req.url());
    if (url.pathname === '/api/v1/public/saas-trial-policy') return route.fulfill({ status: state.trial === 'error' ? 503 : 200,
      json: state.trial === 'error' ? { message: 'SQL password https://private.example/token' } : {
        defaultDurationDays: 14, startsAt: 'LICENSE_CREATION', approvalRequired: true,
        contactActivationRequired: true, automaticRenewal: state.trial === 'invalid' } });
    if (url.pathname === '/api/v1/public/saas-plans') {
      const data = state.scenario === 'label' ? [starter] : state.scenario === 'empty' ? [] : state.scenario === 'invalid' ? [{ ...starter, maxUsers: null }]
        : state.scenario === 'text' ? [{ ...starter, name: '<img src=x onerror=alert(1)> ' + 'Nombre extenso '.repeat(7), description: '<script>alert(1)</script>' }] : plans;
      return route.fulfill({ status: state.scenario === 'error' ? 503 : 200, contentType: 'application/json', body: JSON.stringify(data) });
    }
    if (url.pathname === '/api/v1/public/company-ruc/lookup') return route.fulfill({ json: { success: true, code: 'FOUND', ruc: '20601234565', businessName: 'QA Sintética SAC', address: 'Dirección sintética', fiscalStatus: 'ACTIVO', fiscalCondition: 'HABIDO', source: 'APIPERUDEV' } });
    if (url.pathname === '/api/v1/public/company-requests' && req.method() === 'POST') {
      state.submissions.push(req.postDataJSON());
      if (state.submission === 'incomplete') return route.fulfill({ json: { status: 'RECIBIDA' } });
      if (state.submission === 'truncated') return route.fulfill({ json: { trackingCode: trackingCode.slice(0, -1), status: 'RECIBIDA' } });
      if (state.submission === 'private-error') return route.fulfill({ status: 503, json: { message: 'SQL password https://internal.example/token' } });
      return route.fulfill({ json: { trackingCode, status: 'RECIBIDA' } });
    }
    if (url.pathname.startsWith('/api/v1/public/company-requests/')) return route.fulfill(state.tracking === 'private-error'
      ? { status: 503, json: { message: 'SQL password https://internal.example/token' } }
      : { json: { status: state.tracking === 'unknown' ? 'ACTIVADA<script>' : 'ACTIVADA' } });
    if (url.pathname.startsWith('/api/')) return route.fulfill({ json: [] });
    if (url.origin !== new URL(base).origin || !['GET', 'HEAD'].includes(req.method())) return route.abort();
    return route.continue();
  });
  const page = await context.newPage(); page.on('pageerror', e => state.errors.push(e.message));
  return { context, page, state };
}
try {
  {
    const { context, page } = await fixture(390, 'label');
    await page.goto(base + '/#planes');
    const link = page.locator('[data-plan-list] [data-plan-request]').first();
    await link.waitFor({ timeout: 7000 });
    assert.ok((await link.getAttribute('aria-label')).includes((await link.innerText()).trim()), 'El nombre accesible debe contener la etiqueta visible.');
    results.push({ width: 390, scenario: 'label-in-accessible-name', passed: true }); await context.close();
  }
  for (const width of [390, 1440]) {
    const { context, page, state } = await fixture(width);
    await page.goto(base + '/#planes');
    const section = page.locator('[data-saas-plans]');
    await section.waitFor({ timeout: 4000 });
    await page.waitForFunction(() => document.querySelectorAll('[data-plan-list] > li').length === 3);
    await page.locator('[data-trial-details]:not([hidden])').waitFor({ timeout: 4000 });
    assert.match(await page.locator('[data-trial-policy]').innerText(), /14 días desde el alta de la licencia/);
    assert.match(await page.locator('[data-trial-policy]').innerText(), /Sin renovación automática/);
    const reject = page.getByRole('button', { name: 'Rechazar opcionales', exact: true });
    if (await reject.isVisible()) await reject.click();
    assert.match(await section.innerText(), /149[,.]50/); assert.match(await section.innerText(), /3[,.]5\s?%/);
    assert.equal(await section.getByText('No publicar', { exact: true }).count(), 0);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await section.evaluate(e => e.scrollIntoView({ block: 'start', behavior: 'instant' }));
    await page.screenshot({ path: `${out}/planes-${width}.png` });
    await page.locator('[data-trial-policy]').scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${out}/prueba-${width}.png` });
    const request = section.getByRole('link', { name: 'Solicitar este plan: Una sede', exact: true });
    await request.waitFor({ timeout: 4000 });
    await request.focus(); assert.equal(await request.evaluate(e => e === document.activeElement), true);
    await request.scrollIntoViewIfNeeded();
    assert.equal(await request.evaluate(e => {
      const r = e.getBoundingClientRect(); return e.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
    }), true, 'La acción del plan debe quedar visible y sin elementos que la tapen.');
    await request.click();
    await page.waitForFunction(() => document.querySelector('[name="requestedPlanCode"]')?.value === 'STARTER');
    await page.locator('[data-trial-details]:not([hidden])').waitFor({ timeout: 4000 });
    assert.match(await page.locator('#selected-plan-details').innerText(), /8 cuentas de personal/);
    assert.equal(await page.locator('option[value="INACTIVE"]').count(), 0);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.locator('[data-plan-selection]').scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${out}/solicitud-${width}.png` });
    if (width === 1440) {
      await page.locator('[name="requestedPlanCode"]').selectOption(configuredCode);
      await page.locator('[name="ruc"]').fill('20601234565');
      await page.getByText(/Consulta fiscal completada/).waitFor();
      for (const [name, value] of Object.entries({ city: 'Lima', contactName: 'Contacto QA', contactEmail: 'qa@example.test', contactPhone: '999999999' })) await page.locator(`input[name="${name}"]`).fill(value);
      await page.locator('#company-department').selectOption('manual');
      await page.locator('input[name="district"]').fill('Distrito sintético');
      await page.locator('[name="legalAccepted"]').check();
      await page.getByRole('button', { name: 'Enviar Solicitud de Afiliación', exact: true }).click();
      await page.getByText(new RegExp(trackingCode)).waitFor();
      assert.equal(state.submissions.length, 1); assert.equal(state.submissions[0].requestedPlanCode, configuredCode);
      assert.equal(await page.locator('[name="requestedPlanCode"]').inputValue(), '');
      assert.equal(await page.locator('#selected-plan-details').isVisible(), false);
    }
    assert.deepEqual(state.errors, []); results.push({ width, scenario: 'comparison-selection', passed: true }); await context.close();
  }
  for (const mode of ['error', 'invalid']) {
    const { context, page, state } = await fixture(390); state.trial = mode;
    await page.goto(base + '/#planes');
    await page.locator('[data-trial-retry]:not([hidden])').waitFor({ timeout: 5000 });
    await page.waitForFunction(() => document.querySelectorAll('[data-plan-list] > li').length === 3);
    assert.equal(await page.locator('[data-plan-list] > li').count(), 3);
    assert.equal(await page.locator('[data-trial-details]').isVisible(), false);
    assert.doesNotMatch(await page.locator('[data-trial-policy]').innerText(), /14 días|SQL|private\.example|password/);
    state.trial = 'normal'; await page.locator('[data-trial-retry]').click();
    await page.locator('[data-trial-details]:not([hidden])').waitFor({ timeout: 4000 });
    assert.match(await page.locator('[data-trial-policy]').innerText(), /14 días desde el alta de la licencia/);
    assert.equal(state.submissions.length, 0); assert.deepEqual(state.errors, []);
    results.push({ width: 390, scenario: 'trial-policy-' + mode, passed: true }); await context.close();
  }
  for (const scenario of ['empty', 'error', 'invalid']) {
    const { context, page, state } = await fixture(390, scenario);
    await page.goto(base + '/#planes'); const retry = page.locator('[data-plans-retry]'); await retry.waitFor();
    assert.equal(await page.locator('[data-plan-list] > li').count(), 0);
    state.scenario = 'normal'; await retry.click(); await page.locator('[data-plan-list] > li').first().waitFor();
    state.scenario = scenario; await page.goto(base + '/unete?plan=STARTER');
    const formRetry = page.locator('[data-plan-selection-retry]'); await formRetry.waitFor();
    assert.equal(await page.locator('[name="requestedPlanCode"]').inputValue(), '');
    assert.equal(await page.locator('[name="requestedPlanCode"]').evaluate(e => e.checkValidity()), false);
    state.scenario = 'normal'; await formRetry.click();
    await page.waitForFunction(() => document.querySelector('[name="requestedPlanCode"]')?.value === 'STARTER');
    assert.equal(state.submissions.length, 0); assert.deepEqual(state.errors, []);
    results.push({ width: 390, scenario, passed: true }); await context.close();
  }
  {
    const { context, page, state } = await fixture(390); state.trial = 'error';
    await page.goto(base + '/unete?plan=STARTER');
    await page.locator('[data-trial-retry]:not([hidden])').waitFor({ timeout: 5000 });
    await page.waitForFunction(() => document.querySelector('[name="requestedPlanCode"]')?.value === 'STARTER');
    const reject = page.getByRole('button', { name: 'Rechazar opcionales', exact: true });
    if (await reject.isVisible()) await reject.click();
    await page.locator('[name="ruc"]').fill('20601234565');
    await page.getByText(/Consulta fiscal completada/).waitFor();
    for (const [name, value] of Object.entries({ city: 'Lima', contactName: 'Contacto QA', contactEmail: 'qa@example.test', contactPhone: '999999999' })) await page.locator(`input[name="${name}"]`).fill(value);
    await page.locator('#company-department').selectOption('manual');
    await page.locator('input[name="district"]').fill('Distrito sintético');
    await page.locator('[name="legalAccepted"]').check();
    await page.getByRole('button', { name: 'Enviar Solicitud de Afiliación', exact: true }).click();
    await page.getByText(new RegExp(trackingCode)).waitFor();
    assert.equal(state.submissions.length, 1); assert.equal(state.submissions[0].requestedPlanCode, 'STARTER');
    assert.equal(await page.locator('[data-trial-details]').isVisible(), false);
    assert.deepEqual(state.errors, []); results.push({ width: 390, scenario: 'trial-failure-does-not-block-affiliation', passed: true }); await context.close();
  }
  {
    const { context, page, state } = await fixture(390, 'text');
    await page.goto(base + '/#planes');
    const section = page.locator('[data-saas-plans]');
    await page.locator('[data-plan-list] > li').waitFor();
    assert.match(await section.innerText(), /<img src=x/);
    assert.equal(await section.locator('[data-plan-list]').locator('img, script').count(), 0);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(state.errors, []); results.push({ width: 390, scenario: 'untrusted-long-text', passed: true }); await context.close();
  }
  for (const mode of ['truncated', 'incomplete', 'private-error']) {
    const { context, page, state } = await fixture(390); state.submission = mode;
    await page.goto(base + '/unete?plan=STARTER');
    await page.waitForFunction(() => document.querySelector('[name="requestedPlanCode"]')?.value === 'STARTER');
    const reject = page.getByRole('button', { name: 'Rechazar opcionales', exact: true }); if (await reject.isVisible()) await reject.click();
    await page.locator('[name="ruc"]').fill('20601234565'); await page.getByText(/Consulta fiscal completada/).waitFor();
    for (const [name, value] of Object.entries({ city: 'Lima', contactName: 'Contacto QA', contactEmail: 'qa@example.test', contactPhone: '999999999' })) await page.locator(`input[name="${name}"]`).fill(value);
    await page.locator('#company-department').selectOption('manual'); await page.locator('input[name="district"]').fill('Distrito sintético'); await page.locator('[name="legalAccepted"]').check();
    await page.getByRole('button', { name: 'Enviar Solicitud de Afiliación', exact: true }).click();
    const feedback = page.locator('#b2b-feedback'); await feedback.waitFor();
    assert.match(await feedback.innerText(), /No pudimos confirmar/);
    assert.doesNotMatch(await feedback.innerText(), /undefined|SQL|internal\.example|password/);
    assert.equal(await page.locator('[name="ruc"]').inputValue(), '20601234565');
    assert.equal(state.submissions.length, 1);
    await feedback.scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${out}/recepcion-${mode}-390.png` });
    state.tracking = 'normal';
    await page.locator('#tracking-input').fill(trackingCode);
    await page.getByRole('button', { name: 'Consultar Estado', exact: true }).click();
    await page.locator('#track-result').waitFor();
    assert.match(await page.locator('#track-result').innerText(), /Tu cuenta está activa/);
    assert.equal(await page.locator('#active-company-portal').isVisible(), true);
    state.tracking = mode === 'incomplete' ? 'unknown' : 'private-error';
    await page.getByRole('button', { name: 'Consultar Estado', exact: true }).click();
    await page.getByText('No pudimos confirmar el estado de la solicitud. Vuelve a consultarlo en unos momentos.', { exact: true }).waitFor();
    assert.doesNotMatch(await page.locator('#track-result').innerText(), /SQL|internal\.example|password/);
    assert.equal(await page.locator('#active-company-portal').isVisible(), false);
    assert.deepEqual(state.errors, []); results.push({ width: 390, scenario: 'submission-' + mode, passed: true }); await context.close();
  }
  const { context, page, state } = await fixture(390);
  await page.goto(base + '/unete?plan=%3Cscript%3E');
  await page.getByText('El plan del enlace no está disponible. Elige otro del catálogo.', { exact: true }).waitFor();
  assert.equal(await page.locator('[name="requestedPlanCode"]').inputValue(), ''); assert.equal(state.submissions.length, 0);
  assert.deepEqual(state.errors, []); results.push({ width: 390, scenario: 'unknown-link', passed: true }); await context.close();
  await writeFile(`${out}/results.json`, JSON.stringify({ status: 'APROBADO', syntheticOnly: true, externalWrites: 0, results }, null, 2));
  console.log(JSON.stringify({ status: 'APROBADO', scenarios: results.length, externalWrites: 0 }));
} finally { await browser.close(); }
