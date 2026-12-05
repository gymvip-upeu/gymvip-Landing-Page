import { publicApiUrl } from '../../config/publicUrls.mjs';
import type { CompanyRucLookup, CompanyRucLookupErrorCode } from '../models/CompanyRequest';

const LOOKUP_HTTP_STATUS: Record<CompanyRucLookupErrorCode, number> = {
  INVALID_RUC: 400,
  DOCUMENT_NOT_FOUND: 404,
  RATE_LIMITED: 429,
  PROVIDER_QUOTA_EXCEEDED: 429,
  PROVIDER_UNAVAILABLE: 503,
  PROVIDER_INVALID_RESPONSE: 502,
  PROVIDER_NOT_CONFIGURED: 503,
};

function optionalText(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

export function createCompanyRucLookup(
  apiBase: string,
  allowLocalHttp: boolean,
  fetcher: typeof fetch = fetch,
): CompanyRucLookup {
  return async (ruc, signal) => {
    const response = await fetcher(publicApiUrl(apiBase, '/public/company-ruc/lookup', allowLocalHttp), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ruc }),
      credentials: 'omit',
      cache: 'no-store',
      signal,
    });
    const json: unknown = await response.json().catch(() => null);
    const body = json && typeof json === 'object' ? json as Record<string, unknown> : null;

    if (response.ok) {
      const businessName = optionalText(body?.businessName);
      if (body?.success !== true || body.code !== 'FOUND' || body.ruc !== ruc || !businessName) {
        return { code: 'PROVIDER_INVALID_RESPONSE', retryable: true };
      }
      return {
        code: 'FOUND',
        ruc,
        businessName,
        address: optionalText(body.address),
        fiscalStatus: optionalText(body.fiscalStatus),
        fiscalCondition: optionalText(body.fiscalCondition),
        source: optionalText(body.source),
      };
    }

    if (body?.success === false && typeof body.code === 'string' && typeof body.retryable === 'boolean'
        && Object.hasOwn(LOOKUP_HTTP_STATUS, body.code)) {
      const code = body.code as CompanyRucLookupErrorCode;
      if (LOOKUP_HTTP_STATUS[code] === response.status) return { code, retryable: body.retryable };
    }
    if (response.status === 429) return { code: 'RATE_LIMITED', retryable: true };
    return { code: 'PROVIDER_UNAVAILABLE', retryable: true };
  };
}
