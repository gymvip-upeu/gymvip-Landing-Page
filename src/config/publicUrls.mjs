/** Public deployment addresses. Never pass private environment variables here. */
export const DEFAULT_PUBLIC_URLS = Object.freeze({
  apiBase: 'https://gymvip-backend.onrender.com',
  adminPortal: 'https://gymvip-frontend.vercel.app',
  site: 'https://gymvip.vercel.app',
});

/** @param {string} value @param {boolean} allowLocalHttp */
function checkedUrl(value, allowLocalHttp) {
  const url = new URL(value);
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if ((url.protocol !== 'https:' && !(allowLocalHttp && local && url.protocol === 'http:')) ||
      url.username || url.password || url.search || url.hash) {
    throw new Error('Configura una URL pública HTTPS sin credenciales, consulta ni fragmento.');
  }
  return url.href.replace(/\/+$/, '');
}

/** Accept an origin or an API root, retaining an optional reverse-proxy prefix.
 * @param {string} value @param {boolean} [allowLocalHttp]
 */
export function normalizeApiBase(value, allowLocalHttp = false) {
  return checkedUrl(value, allowLocalHttp).replace(/\/api\/v1$/, '');
}

/** Resolve only the canonical site; API settings belong to their own consumers.
 * @param {Record<string, string | boolean | undefined>} [env]
 * @param {boolean} [allowLocalHttp]
 */
export function resolvePublicSiteUrl(env = {}, allowLocalHttp = env.DEV === true) {
  return checkedUrl(String(env.PUBLIC_SITE_URL || DEFAULT_PUBLIC_URLS.site), allowLocalHttp);
}

/** @param {Record<string, string | boolean | undefined>} [env] */
export function resolvePublicUrls(env = {}) {
  const allowLocalHttp = env.DEV === true;
  const apiBase = normalizeApiBase(String(env.PUBLIC_API_BASE_URL || DEFAULT_PUBLIC_URLS.apiBase), allowLocalHttp);
  const legacyHome = env.PUBLIC_ADMIN_URL ? checkedUrl(String(env.PUBLIC_ADMIN_URL), allowLocalHttp) : '';
  const adminPortal = checkedUrl(String(env.PUBLIC_ADMIN_PORTAL_URL ||
    (legacyHome ? new URL(legacyHome).origin : DEFAULT_PUBLIC_URLS.adminPortal)), allowLocalHttp);
  const adminHome = legacyHome || `${adminPortal}/inicio`;
  if (new URL(adminHome).origin !== new URL(adminPortal).origin) {
    throw new Error('Las URLs del portal administrativo deben compartir origen.');
  }
  const site = resolvePublicSiteUrl(env, allowLocalHttp);
  return Object.freeze({ apiBase, adminPortal, adminHome, site, downloadPage: `${site}/descargar` });
}

/** Build public API paths only; request credentials are configured by each adapter.
 * @param {string} base @param {string} path @param {boolean} [allowLocalHttp]
 */
export function publicApiUrl(base, path, allowLocalHttp = false) {
  const route = path.replace(/^\/api\/v1(?=\/)/, '');
  const unsafeSegment = route.split(/[?#]/, 1)[0].split('/').some(segment => {
    const decoded = decodeURIComponent(segment);
    return decoded === '.' || decoded === '..' || decoded.includes('/') || decoded.includes('\\');
  });
  if (!route.startsWith('/public/') || unsafeSegment) {
    throw new Error('La ruta debe pertenecer a la API pública.');
  }
  return `${normalizeApiBase(base, allowLocalHttp)}/api/v1${route}`;
}
