import type { ISaasTrialPolicyRepository } from '../ports/ISaasTrialPolicyRepository';
import { readSaasTrialPolicy } from '../models/SaasTrialPolicy';
import { publicApiUrl } from '../../config/publicUrls.mjs';

export function createSaasTrialPolicyRepository(apiBase: string, allowLocalHttp: boolean, fetcher: typeof fetch = fetch): ISaasTrialPolicyRepository {
  const url = publicApiUrl(apiBase, '/public/saas-trial-policy', allowLocalHttp);
  return { read: async signal => {
    try {
      const response = await fetcher(url, { method: 'GET', credentials: 'omit', cache: 'no-store', redirect: 'error', signal });
      if (!response.ok) throw new Error('SAAS_TRIAL_POLICY_UNAVAILABLE');
      return readSaasTrialPolicy(await response.json());
    } catch { throw new Error('SAAS_TRIAL_POLICY_UNAVAILABLE'); }
  } };
}
