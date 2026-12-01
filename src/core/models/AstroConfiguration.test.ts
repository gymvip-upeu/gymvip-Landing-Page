import { test } from 'node:test';
import assert from 'node:assert/strict';

test('Astro dev acepta el API loopback sin validar destinos ajenos a site', async () => {
  const previousApi = process.env.PUBLIC_API_BASE_URL;
  const previousSite = process.env.PUBLIC_SITE_URL;
  const previousMode = process.env.NODE_ENV;
  process.env.PUBLIC_API_BASE_URL = 'http://localhost:8081/api/v1';
  process.env.NODE_ENV = 'development';
  delete process.env.PUBLIC_SITE_URL;
  try {
    const configUrl = new URL('../../../astro.config.mjs', import.meta.url).href;
    const loadConfig = async (tag: string) => (await import(`${configUrl}?v4=${tag}`)).default as {site: string};
    assert.equal((await loadConfig('api')).site, 'https://gymvip.vercel.app');
    process.env.PUBLIC_SITE_URL = 'http://localhost:4321';
    assert.equal((await loadConfig('site')).site, 'http://localhost:4321');
    process.env.NODE_ENV = 'production';
    await assert.rejects(loadConfig('production'));
  } finally {
    if(previousApi === undefined) delete process.env.PUBLIC_API_BASE_URL;
    else process.env.PUBLIC_API_BASE_URL = previousApi;
    if(previousSite === undefined) delete process.env.PUBLIC_SITE_URL;
    else process.env.PUBLIC_SITE_URL = previousSite;
    if(previousMode === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousMode;
  }
});
