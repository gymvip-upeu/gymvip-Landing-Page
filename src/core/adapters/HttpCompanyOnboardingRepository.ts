import type { ICompanyOnboardingRepository } from '../ports/ICompanyOnboardingRepository';
import { companyRequestState, normalizedTrackingCode, receivedTrackingCode } from '../models/CompanyOnboarding';
import { publicApiUrl } from '../../config/publicUrls.mjs';
export function createCompanyOnboardingRepository(apiBase: string, allowLocalHttp: boolean, fetcher: typeof fetch = fetch): ICompanyOnboardingRepository {
  const url = publicApiUrl(apiBase, '/public/company-requests', allowLocalHttp);
  return {
    submit: async (payload, signal) => {
      try {
        const response = await fetcher(url, { method: 'POST', credentials: 'omit', cache: 'no-store', redirect: 'error',
          headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal });
        if ([400, 422].includes(response.status)) return { outcome: 'REJECTED', reason: 'INVALID_REQUEST' };
        if (response.status === 429) return { outcome: 'REJECTED', reason: 'RATE_LIMITED' };
        if (!response.ok) return { outcome: 'UNKNOWN' };
        const body: unknown = await response.json();
        if (!body || typeof body !== 'object' || !('trackingCode' in body) || !('status' in body)) return { outcome: 'UNKNOWN' };
        const code = receivedTrackingCode(body.trackingCode);
        return code && body.status === 'RECIBIDA' ? { outcome: 'RECEIVED', trackingCode: code, status: 'RECIBIDA' } : { outcome: 'UNKNOWN' };
      } catch { return { outcome: 'UNKNOWN' }; }
    },
    track: async (value, signal) => {
      const code = normalizedTrackingCode(value);
      if (!code) return { outcome: 'INVALID_CODE' };
      try {
        const response = await fetcher(`${url}/${encodeURIComponent(code)}`, { method: 'GET', credentials: 'omit', cache: 'no-store', redirect: 'error', signal });
        if (response.status === 404) return { outcome: 'NOT_FOUND' };
        if (!response.ok) return { outcome: 'UNAVAILABLE' };
        const body: unknown = await response.json();
        const status = body && typeof body === 'object' && 'status' in body ? companyRequestState(body.status) : null;
        return status ? { outcome: 'FOUND', status } : { outcome: 'UNAVAILABLE' };
      } catch { return { outcome: 'UNAVAILABLE' }; }
    },
  };
}
