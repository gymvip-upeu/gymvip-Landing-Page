export interface SaasTrialPolicy {
  defaultDurationDays: number;
  startsAt: 'LICENSE_CREATION';
  approvalRequired: true;
  contactActivationRequired: true;
  automaticRenewal: false;
}

export function readSaasTrialPolicy(value: unknown): SaasTrialPolicy {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('SAAS_TRIAL_POLICY_UNAVAILABLE');
  const policy = value as Record<string, unknown>;
  if (typeof policy.defaultDurationDays !== 'number' || !Number.isSafeInteger(policy.defaultDurationDays)
      || policy.defaultDurationDays <= 0 || policy.startsAt !== 'LICENSE_CREATION'
      || policy.approvalRequired !== true || policy.contactActivationRequired !== true || policy.automaticRenewal !== false) {
    throw new Error('SAAS_TRIAL_POLICY_UNAVAILABLE');
  }
  return { defaultDurationDays: policy.defaultDurationDays, startsAt: 'LICENSE_CREATION',
    approvalRequired: true, contactActivationRequired: true, automaticRenewal: false };
}
