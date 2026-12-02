// Run from gymvip-publico with its existing tsx runner and the five official checkouts.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { OFFICIAL_RELEASE_METADATA as release } from '../src/core/models/ReleaseInfo.ts';

const require = createRequire(new URL('../../gymvip-frontend/package.json', import.meta.url));
const { chromium } = require('playwright');
const base = process.env.QA_BASE_URL || 'http://127.0.0.1:4323';
assert.ok(['127.0.0.1', 'localhost'].includes(new URL(base).hostname), 'Use only the local preview.');
const evidence = resolve(process.env.QA_EVIDENCE_DIR || 'node_modules/.cache/qa-download');
await mkdir(evidence, { recursive: true });
const browser = await chromium.launch({ headless: true, ...(process.platform === 'win32' ? { channel: 'msedge' } : {}) });
const results = [];
try {
  for (const width of [390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 920 } });
    await page.goto(new URL('/descargar', base).href, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: 'Rechazar opcionales', exact: true }).click();
    await page.locator('dialog[open]').waitFor({ state: 'hidden' });
    await page.evaluate(() => document.fonts.ready);
    const text = await page.locator('body').innerText();
    assert.ok(text.includes('versión piloto de GYM VIP'));
    assert.ok(!text.includes('backend de producción') && !text.includes('Servidor de Datos'));
    const link = page.locator(`a[download="${release.apkName}"]`);
    assert.equal(await link.count(), 1);
    assert.ok((await link.getAttribute('href')).includes(`/releases/download/${release.releaseTag}/${release.apkName}`));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await link.focus();
    assert.ok(await link.evaluate(element => document.activeElement === element));
    await page.keyboard.press('Tab');
    assert.ok(await page.evaluate(() => document.activeElement?.tagName === 'A'));
    const card = await page.locator('.download-card').boundingBox();
    const details = await page.locator('.security-metadata-box').boundingBox();
    assert.ok(card && details && card.y + card.height - details.y - details.height < 80, 'The download card must not stretch into a large empty panel.');
    await page.screenshot({ path: resolve(evidence, `descarga-${release.releaseTag}-${width}.png`), fullPage: true });
    const returned = await page.goto(new URL('/pagos/retorno?status=approved&payment_id=untrusted-probe-value', base).href, { waitUntil: 'networkidle' });
    assert.equal(returned.status(), 200);
    assert.ok((await page.locator('body').innerText()).includes('Actualizar carrito y pedidos'));
    assert.ok(!(await page.locator('body').innerText()).includes('untrusted-probe-value'));
    assert.equal(new URL(page.url()).search, '');
    assert.equal(await page.locator('meta[name="robots"]').getAttribute('content'), 'noindex,nofollow');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.screenshot({ path: resolve(evidence, `retorno-${release.releaseTag}-${width}.png`), fullPage: true });
    results.push({ width, passed: true, release: release.releaseTag, optionalConsent: 'rejected-in-isolated-test' });
    await page.close();
  }
  await writeFile(resolve(evidence, `descarga-${release.releaseTag}-resultados.json`), JSON.stringify(results, null, 2));
  console.log(JSON.stringify(results));
} finally {
  await browser.close();
}
