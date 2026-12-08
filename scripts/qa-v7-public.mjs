import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, stat, mkdir, writeFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { createRequire } from 'node:module';

// Synthetic QA against an already-built dist. No dotenv, builds, or live API requests.
const require = createRequire(new URL('../package.json', import.meta.url));
let chromium;
try { ({ chromium } = require('playwright')); }
catch { ({ chromium } = createRequire(new URL('../../gymvip-frontend/package.json', import.meta.url))('playwright')); }
const dist = resolve('dist');
const startedAt = new Date().toISOString();
const demoTopOnly = process.argv.includes('--demo-top-only');
const demoRowsOnly = process.argv.includes('--demo-rows-only');
const widths = process.argv.includes('--all-widths') ? [320, 390, 768, 1024, 1440, 1920] : [390, 1440];
const out = resolve('node_modules/.cache/qa-v7-public', startedAt.replace(/[:.]/g, '-'));
await mkdir(out, { recursive: true });
const report = { startedAt, mode: demoRowsOnly ? 'demo-dynamic-rows-only' : demoTopOnly ? 'demo-initial-viewport-only' : 'full', syntheticOnly: true, serviceWorkersBlocked: true, externalRequestsAllowed: 0,
  widths, serverMutations: 0, results: [], findings: [], screenshots: [] };
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json' };
const server = createServer(async (request, response) => {
  if (!['GET', 'HEAD'].includes(request.method)) { report.serverMutations++; response.writeHead(405).end(); return; }
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname);
    let file = resolve(dist, '.' + pathname);
    if (file !== dist && !file.startsWith(dist + sep)) { response.writeHead(403).end(); return; }
    if ((await stat(file)).isDirectory()) file = resolve(file, 'index.html');
    const content = await readFile(file);
    response.writeHead(200, { 'Content-Type': mime[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    response.end(request.method === 'HEAD' ? undefined : content);
  } catch { response.writeHead(404).end(); }
});
await new Promise((resolveListen, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolveListen); });
const base = `http://127.0.0.1:${server.address().port}`;
const trackingCode = 'GYM-' + 'A'.repeat(28);
const rucA = '20601234565', rucB = '20777777778';
const starter = { code: 'STARTER', name: 'Plan QA una sede', description: 'Condiciones sintéticas', monthlyFeePen: 149.5,
  annualFeePen: 1490, maxBranches: 1, maxUsers: 8, transactionCommissionPct: .035, includedModulesJson: '["MEMBERS"]', isActive: true };
const plans = [starter, { ...starter, code: 'PRO', name: 'Plan QA multisede', maxBranches: 5 },
  { ...starter, code: 'BUSINESS', name: 'Plan QA configurable', maxBranches: 25 }, { ...starter, code: 'INACTIVE', name: 'No publicar QA', isActive: false }];
let browser;

async function fixture(width) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce',
    serviceWorkers: 'block', acceptDownloads: false });
  const state = { plans: 'normal', trial: 'normal', ruc: 'normal', submission: 'normal',
    submissions: [], rucRequests: [], apiRequests: [], blockedExternal: [], unknownApi: [], errors: [], releaseRuc: null };
  await context.route('**/*', async route => {
    const request = route.request(), url = new URL(request.url());
    const method = request.method();
    if (url.pathname.startsWith('/api/')) {
      state.apiRequests.push({ path: url.pathname, method });
      if (url.pathname === '/api/v1/public/saas-plans' && method === 'GET') {
        const data = state.plans === 'empty' ? [] : state.plans === 'invalid' ? [{ ...starter, maxUsers: null }]
          : state.plans === 'text' ? [{ ...starter, name: '<img src=x onerror=alert(1)> Plan QA', description: '<script>alert(1)</script> Texto sintético' }] : plans;
        return route.fulfill({ status: state.plans === 'error' ? 503 : 200, json: data });
      }
      if (url.pathname === '/api/v1/public/saas-trial-policy' && method === 'GET') return route.fulfill({
        status: state.trial === 'error' ? 503 : 200, json: state.trial === 'error' ? { message: 'synthetic-private-detail' }
          : { defaultDurationDays: 14, startsAt: 'LICENSE_CREATION', approvalRequired: true, contactActivationRequired: true, automaticRenewal: false } });
      if (url.pathname === '/api/v1/public/company-ruc/lookup' && method === 'POST') {
        const ruc = request.postDataJSON().ruc; state.rucRequests.push(ruc);
        if (state.ruc === 'delayed-first' && ruc === rucA) await new Promise(release => { state.releaseRuc = release; });
        if (state.ruc === 'error') return route.fulfill({ status: 503, json: { message: 'synthetic-private-detail' } });
        const result = { success: true, code: 'FOUND', ruc, businessName: ruc === rucA ? 'Empresa QA A SAC' : 'Empresa QA B SAC',
          address: ruc === rucA ? 'Dirección sintética A' : 'Dirección sintética B', fiscalStatus: 'ACTIVO', fiscalCondition: 'HABIDO', source: 'APIPERUDEV' };
        try { return await route.fulfill({ json: result }); } catch { return; } // A cancelled stale lookup must stay cancelled.
      }
      if (url.pathname === '/api/v1/public/company-requests' && method === 'POST') {
        state.submissions.push(request.postDataJSON());
        return route.fulfill({ status: state.submission === 'error' ? 503 : 200,
          json: state.submission === 'unknown' ? {} : state.submission === 'error' ? { message: 'synthetic-private-detail' }
            : { trackingCode, status: 'RECIBIDA' } });
      }
      if (url.pathname === '/api/v1/public/gyms' && method === 'GET') return route.fulfill({ json: [] });
      state.unknownApi.push({ path: url.pathname, method }); return route.abort('blockedbyclient');
    }
    if (url.origin === base && ['GET', 'HEAD'].includes(method)) return route.continue();
    state.blockedExternal.push({ origin: url.origin, method }); return route.abort('blockedbyclient');
  });
  const page = await context.newPage(); page.setDefaultTimeout(8000); page.setDefaultNavigationTimeout(20000);
  page.on('pageerror', error => state.errors.push(error.name));
  return { context, page, state };
}
async function rejectOptional(page) {
  const reject = page.getByRole('button', { name: 'Rechazar opcionales', exact: true });
  if (await reject.isVisible()) await reject.click();
}
async function shot(page, name, target) {
  if (target) await page.locator(target).scrollIntoViewIfNeeded();
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  const file = resolve(out, name + '.png');
  await page.screenshot({ path: file }); report.screenshots.push(file); return file;
}
async function geometry(page, selector, width, label) {
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${label}: horizontal overflow`);
  const action = page.locator(selector).first(); await action.focus(); await action.scrollIntoViewIfNeeded();
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
  const visible = await action.evaluate(element => {
    const r = element.getBoundingClientRect();
    return element === document.activeElement && r.width > 0 && r.height > 0 && r.top >= 0 && r.bottom <= innerHeight &&
      element.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
  });
  assert.ok(visible, `${label}: critical action covered or focus outside viewport at ${width}`);
}
async function runCase(width, name, body) {
  const fixtureData = await fixture(width); const { context, page, state } = fixtureData;
  const result = { width, name, passed: false };
  report.results.push(result); console.log(`QA ${width} ${name}`);
  try {
    await body(fixtureData);
    assert.deepEqual(state.errors, [], 'Unexpected page error');
    assert.deepEqual(state.unknownApi, [], 'Unmocked API attempted');
    result.passed = true;
  } catch (error) {
    result.error = error.message.split('\n').slice(0, 3).join(' ');
    result.screenshot = await shot(page, `failure-${name}-${width}`).catch(() => null);
    report.findings.push({ severity: 'UNTRIAGED', width, scenario: name, message: result.error, screenshot: result.screenshot });
  } finally {
    if (state.releaseRuc) state.releaseRuc();
    result.syntheticSubmissions = state.submissions.length;
    result.apiRequests = state.apiRequests;
    result.blockedExternalRequests = state.blockedExternal.length;
    await context.close();
  }
}
async function selectStarter(page) {
  await page.waitForFunction(() => document.querySelector('[name="requestedPlanCode"]')?.value === 'STARTER');
}
async function fillContact(page) {
  for (const [name, value] of Object.entries({ city: 'Lima', contactName: 'Contacto sintético QA', contactEmail: 'qa@example.test', contactPhone: '999999999' }))
    await page.locator(`input[name="${name}"]`).fill(value);
  await page.locator('#company-department').selectOption('manual');
  await page.locator('input[name="district"]').fill('Distrito sintético');
  await page.locator('[name="legalAccepted"]').check();
  const consentSize = await page.locator('[name="legalAccepted"]').boundingBox();
  assert.ok(consentSize.width >= 16 && consentSize.height >= 16, 'Consent checkbox must stay visible at every width');
}
try {
  browser = await chromium.launch({ headless: true, ...(process.platform === 'win32' ? { channel: 'msedge' } : {}) });
  report.browserVersion = browser.version();
  if (demoRowsOnly) {
    for (const width of widths) await runCase(width, 'demo-dynamic-row-layout', async ({ page, state }) => {
      await page.goto(base + '/demo'); await rejectOptional(page);
      await page.locator('[data-demo-member-list] li').first().waitFor();
      await page.locator('#demo-participant').selectOption('sample-3'); await page.locator('[data-demo-reserve]').click();
      const rows = await page.evaluate(() => {
        const member = document.querySelector('[data-demo-member-list] li');
        const reservation = document.querySelector('[data-demo-reservations] li');
        const label = reservation.querySelector('span').getBoundingClientRect();
        const button = reservation.querySelector('button').getBoundingClientRect();
        const rules = [...document.styleSheets].flatMap(sheet => {
          try { return [...sheet.cssRules].filter(rule => rule.selectorText?.includes('.demo-reservations') && rule.selectorText.includes('li'))
            .map(rule => ({ selector: rule.selectorText, matchesReservationRow: reservation.matches(rule.selectorText) })); }
          catch { return []; }
        });
        return { memberDisplay: getComputedStyle(member).display, reservationDisplay: getComputedStyle(reservation).display,
          reservationGap: getComputedStyle(reservation).gap, labelButtonGapPx: button.left - label.right,
          reservationGapPx: Number.parseFloat(getComputedStyle(reservation).columnGap),
          reservationPaddingTopPx: Number.parseFloat(getComputedStyle(reservation).paddingTop),
          memberHasAstroScope: member.getAttributeNames().some(name => name.startsWith('data-astro-cid')),
          reservationHasAstroScope: reservation.getAttributeNames().some(name => name.startsWith('data-astro-cid')), rules };
      });
      report.results.at(-1).dynamicRows = rows;
      await shot(page, `demo-dynamic-members-${width}`, '#demo-members');
      await shot(page, `demo-dynamic-reservations-${width}`, '#demo-classes');
      assert.deepEqual(state.apiRequests, []);
      assert.ok(Number.isFinite(rows.reservationGapPx) && rows.reservationGapPx >= 8 && rows.reservationPaddingTopPx >= 8,
        'Dynamic reservation actions lack the authored gap/padding; labels and controls crowd together');
      assert.equal(rows.reservationDisplay, 'flex', 'Dynamic reservation row lacks the authored flex layout');
      assert.equal(rows.memberDisplay, 'grid', 'Dynamic member row lacks the authored grid layout');
    });
  } else if (demoTopOnly) {
    for (const width of widths) await runCase(width, 'demo-initial-viewport', async ({ page, state }) => {
      await page.goto(base + '/demo'); await rejectOptional(page);
      await page.locator('[data-demo-member-list] li').first().waitFor();
      await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
      const initial = await page.evaluate(() => ({ scrollY, titleTop: document.querySelector('h1').getBoundingClientRect().top,
        headerBottom: document.querySelector('header').getBoundingClientRect().bottom }));
      report.results.at(-1).initialViewport = initial;
      await shot(page, `demo-top-${width}`);
      assert.ok(initial.scrollY === 0 && initial.titleTop >= initial.headerBottom, 'Initial demo title covered by global header');
      assert.deepEqual(state.apiRequests, []);
    });
  } else for (const width of widths) {
    await runCase(width, 'demo-memory-only', async ({ page, state }) => {
      await page.goto(base + '/demo'); await rejectOptional(page);
      await page.locator('[data-demo-member-list] li').first().waitFor();
      assert.equal(await page.locator('[data-demo-member-list] li').count(), 4);
      assert.match(await page.locator('.demo-disclosure').innerText(), /No crea cuentas.*no reserva clases reales.*no procesa pagos/);
      await shot(page, `demo-intro-${width}`, '[data-demo-workspace]');
      await page.locator('#demo-search').fill('inexistente QA'); assert.equal(await page.locator('[data-demo-no-members]').isVisible(), true);
      await page.locator('#demo-search').fill('');
      await page.locator('#demo-participant').selectOption('sample-2'); await page.locator('[data-demo-reserve]').click();
      assert.match(await page.locator('[data-demo-notice]').innerText(), /debe renovar/);
      assert.equal((await page.locator('[data-demo-count]').innerText()).trim(), '1 / 2');
      await page.locator('#demo-participant').selectOption('sample-3'); await page.locator('[data-demo-reserve]').click();
      await page.locator('#demo-participant').selectOption('sample-4'); await page.locator('[data-demo-reserve]').click();
      assert.match(await page.locator('[data-demo-capacity]').innerText(), /2 de 2.*1 en espera/);
      await page.locator('[data-demo-reserve]').click(); assert.match(await page.locator('[data-demo-notice]').innerText(), /ya está/);
      await page.getByRole('button', { name: 'Quitar a Socio de ejemplo 1', exact: true }).click();
      assert.match(await page.locator('[data-demo-capacity]').innerText(), /2 de 2.*0 en espera/);
      assert.match(await page.locator('[data-demo-reservations]').innerText(), /Socio de ejemplo 4 · Con reserva/);
      await shot(page, `demo-reservations-${width}`, '#demo-classes');
      await page.locator('[data-demo-order="PENDING"]').click(); await page.locator('[data-demo-order="READY"]').click();
      await geometry(page, '[data-demo-order="COLLECTED"]', width, 'demo pickup');
      await page.locator('[data-demo-order="COLLECTED"]').click();
      assert.match(await page.locator('[data-demo-order-state]').innerText(), /Retirado de ejemplo/);
      assert.match(await page.locator('[data-demo-pickup]').innerText(), /No es un comprobante ni un ticket canjeable/);
      await shot(page, `demo-order-${width}`, '#demo-orders');
      await page.locator('#demo-business').selectOption('PILATES');
      assert.match(await page.locator('[data-demo-activity]').innerText(), /Pilates/);
      assert.equal((await page.locator('[data-demo-order-state]').innerText()).trim(), 'Sin iniciar');
      await page.locator('[data-demo-order="PENDING"]').click(); await page.locator('[data-demo-order="CANCELLED"]').click();
      await page.locator('[data-demo-reset]').click();
      assert.equal((await page.locator('[data-demo-count]').innerText()).trim(), '1 / 2');
      await page.reload(); await page.locator('[data-demo-member-list] li').first().waitFor();
      assert.equal(await page.locator('#demo-business').inputValue(), 'GYM');
      assert.equal((await page.locator('[data-demo-order-state]').innerText()).trim(), 'Sin iniciar');
      assert.equal(state.apiRequests.filter(request => !['GET', 'HEAD'].includes(request.method)).length, 0, 'Demo attempted a mutation');
      assert.equal(state.submissions.length, 0);
    });
    await runCase(width, 'plans-to-received-affiliation', async ({ page, state }) => {
      await page.goto(base + '/#planes'); await rejectOptional(page);
      await page.waitForFunction(() => document.querySelectorAll('[data-plan-list] > li').length === 3);
      assert.equal(await page.locator('[data-plan-list]').getByText('No publicar QA', { exact: true }).count(), 0);
      await geometry(page, '[data-plan-request]', width, 'plan action');
      await shot(page, `plans-${width}`, '[data-saas-plans]');
      await page.getByRole('link', { name: 'Solicitar este plan: Plan QA una sede', exact: true }).click();
      await selectStarter(page); await page.locator('[name="ruc"]').fill(rucA);
      await page.waitForFunction(() => document.querySelector('[name="businessName"]').value === 'Empresa QA A SAC');
      await fillContact(page); await geometry(page, '#submit-b2b-btn', width, 'affiliation submit');
      await shot(page, `affiliation-ready-${width}`, '#submit-b2b-btn');
      await page.locator('#submit-b2b-btn').click(); await page.getByText(new RegExp(trackingCode)).waitFor();
      assert.equal(state.submissions.length, 1); assert.equal(state.submissions[0].requestedPlanCode, 'STARTER');
      assert.equal(await page.locator('[name="ruc"]').inputValue(), '');
      await shot(page, `affiliation-received-${width}`, '#b2b-feedback');
    });
    await runCase(width, 'plans-errors-empty-invalid-recover', async ({ page, state }) => {
      for (const mode of ['error', 'empty', 'invalid']) {
        state.plans = mode; await page.goto(base + '/#planes'); await rejectOptional(page);
        await page.locator('[data-plans-retry]:not([hidden])').waitFor();
        assert.equal(await page.locator('[data-plan-list] > li').count(), 0);
        await geometry(page, '[data-plans-retry]', width, 'plans recovery');
        await shot(page, `plans-${mode}-${width}`, '[data-saas-plans]');
        state.plans = 'normal'; await page.locator('[data-plans-retry]').click();
        await page.waitForFunction(() => document.querySelectorAll('[data-plan-list] > li').length === 3);
        state.plans = mode; await page.goto(base + '/unete?plan=STARTER');
        await page.locator('[data-plan-selection-retry]:not([hidden])').waitFor();
        assert.equal(await page.locator('[name="requestedPlanCode"]').inputValue(), '');
        assert.equal(await page.locator('[name="requestedPlanCode"]').evaluate(element => element.checkValidity()), false);
        state.plans = 'normal'; await page.locator('[data-plan-selection-retry]').click(); await selectStarter(page);
      }
      await page.goto(base + '/unete?plan=UNKNOWN_QA');
      await page.getByText('El plan del enlace no está disponible. Elige otro del catálogo.', { exact: true }).waitFor();
      assert.equal(await page.locator('[name="requestedPlanCode"]').inputValue(), '');
      assert.equal(state.submissions.length, 0);
    });
    await runCase(width, 'ruc-late-and-changed-isolation', async ({ page, state }) => {
      state.ruc = 'delayed-first'; await page.goto(base + '/unete?plan=STARTER'); await rejectOptional(page); await selectStarter(page);
      await page.locator('[name="ruc"]').fill(rucA); await page.getByText('Consultando RUC…', { exact: true }).waitFor();
      await page.locator('[name="ruc"]').fill(rucB);
      await page.waitForFunction(() => document.querySelector('[name="businessName"]').value === 'Empresa QA B SAC');
      assert.ok(state.releaseRuc, 'Delayed first lookup was not observed'); state.releaseRuc();
      await page.waitForTimeout(200); // Let the deliberately released stale response attempt completion.
      assert.equal(await page.locator('[name="businessName"]').inputValue(), 'Empresa QA B SAC');
      assert.equal(await page.locator('[name="address"]').inputValue(), 'Dirección sintética B');
      await page.locator('[name="ruc"]').fill('20');
      assert.equal(await page.locator('[name="businessName"]').inputValue(), '');
      assert.equal(await page.locator('[name="address"]').inputValue(), '');
      assert.doesNotMatch(await page.locator('#ruc-feedback').innerText(), /completada/);
      state.ruc = 'error'; await page.locator('[name="ruc"]').fill(rucB);
      await page.getByRole('button', { name: 'Reintentar consulta', exact: true }).waitFor();
      assert.equal(await page.locator('[name="businessName"]').inputValue(), '');
      assert.equal(await page.locator('[name="address"]').inputValue(), '');
      await page.locator('[name="businessName"]').fill('Empresa declarada QA');
      await page.locator('[name="address"]').fill('Dirección declarada QA');
      await fillContact(page); await page.locator('#submit-b2b-btn').click();
      await page.getByText(new RegExp(trackingCode)).waitFor();
      assert.equal(state.submissions.length, 1); assert.equal(state.submissions[0].ruc, rucB);
      await shot(page, `ruc-manual-received-${width}`, '#b2b-feedback');
    });
    await runCase(width, 'trial-failure-unknown-submission', async ({ page, state }) => {
      state.trial = 'error'; state.submission = 'unknown';
      await page.goto(base + '/unete?plan=STARTER'); await rejectOptional(page); await selectStarter(page);
      await page.locator('[data-trial-retry]:not([hidden])').waitFor();
      assert.equal(await page.locator('[data-trial-details]').isVisible(), false);
      await page.locator('[name="ruc"]').fill(rucA);
      await page.waitForFunction(() => document.querySelector('[name="businessName"]').value === 'Empresa QA A SAC');
      await fillContact(page); await page.locator('#submit-b2b-btn').click();
      await page.getByText(/No pudimos confirmar el registro/).waitFor();
      assert.equal(await page.locator('[name="ruc"]').inputValue(), rucA);
      assert.equal(await page.locator('[name="businessName"]').inputValue(), 'Empresa QA A SAC');
      assert.equal(await page.locator('[name="requestedPlanCode"]').inputValue(), 'STARTER');
      assert.equal(await page.locator('#submit-b2b-btn').isEnabled(), true);
      assert.doesNotMatch(await page.locator('#b2b-feedback').innerText(), /synthetic-private-detail|undefined/);
      await page.waitForTimeout(200); assert.equal(state.submissions.length, 1, 'No automatic resubmission permitted');
      await geometry(page, '#submit-b2b-btn', width, 'uncertain affiliation action');
      await shot(page, `affiliation-unknown-${width}`, '#b2b-feedback');
    });
  }
} catch (error) { report.blocked = { name: error.name, message: error.message.split('\n')[0] }; }
finally {
  if (browser) await browser.close();
  await new Promise(done => server.close(done));
  report.finishedAt = new Date().toISOString();
  report.passed = !report.blocked && report.results.length === widths.length * (demoTopOnly || demoRowsOnly ? 1 : 5) && report.results.every(result => result.passed) && report.serverMutations === 0;
  await writeFile(resolve(out, 'results.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ out, passed: report.passed, results: report.results, findings: report.findings,
    screenshots: report.screenshots.length, blocked: report.blocked, serverMutations: report.serverMutations }, null, 2));
  process.exitCode = report.passed ? 0 : 1;
}
