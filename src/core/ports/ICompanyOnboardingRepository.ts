import type { CompanyRequestPayload } from '../models/CompanyRequest';
import type { CompanyRequestState } from '../models/CompanyOnboarding';
export type CompanySubmissionResult = { outcome: 'RECEIVED'; trackingCode: string; status: 'RECIBIDA' }
  | { outcome: 'REJECTED'; reason: 'INVALID_REQUEST' | 'RATE_LIMITED' } | { outcome: 'UNKNOWN' };
export type CompanyTrackingResult = { outcome: 'FOUND'; status: CompanyRequestState }
  | { outcome: 'INVALID_CODE' | 'NOT_FOUND' | 'UNAVAILABLE' };
export interface ICompanyOnboardingRepository {
  submit(payload: CompanyRequestPayload, signal: AbortSignal): Promise<CompanySubmissionResult>;
  track(code: string, signal: AbortSignal): Promise<CompanyTrackingResult>;
}
