import type { SaasTrialPolicy } from '../models/SaasTrialPolicy';

export interface ISaasTrialPolicyRepository {
  read(signal?: AbortSignal): Promise<SaasTrialPolicy>;
}
