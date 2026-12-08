import type { ISaasPlanRepository } from '../ports/ISaasPlanRepository';
import { readActiveSaasPlans } from '../models/SaasPlan';
import { publicApiUrl } from '../../config/publicUrls.mjs';

export function createSaasPlanRepository(apiBase: string, allowLocalHttp: boolean, fetcher: typeof fetch = fetch): ISaasPlanRepository {
  const url = publicApiUrl(apiBase, '/public/saas-plans', allowLocalHttp);
  return { listActive: async signal => {
    try {
      const response = await fetcher(url, { method: 'GET', credentials: 'omit', cache: 'no-store', signal });
      if (!response.ok) throw new Error('SAAS_PLANS_UNAVAILABLE');
      return readActiveSaasPlans(await response.json());
    } catch { throw new Error('SAAS_PLANS_UNAVAILABLE'); }
  } };
}
