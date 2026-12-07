export const COMPANY_REQUEST_STATES = ['RECIBIDA', 'EN_REVISION', 'OBSERVADA', 'APROBADA', 'INVITACION_ENVIADA', 'ACTIVADA', 'RECHAZADA', 'ARCHIVADA'] as const;
export type CompanyRequestState = typeof COMPANY_REQUEST_STATES[number];
export function normalizedTrackingCode(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const code = value.trim().toUpperCase();
  return /^GYM-(?:[A-F0-9]{8}|[A-F0-9]{28})$/.test(code) ? code : null;
}
export function receivedTrackingCode(value: unknown): string | null {
  const code = normalizedTrackingCode(value);
  return code?.length === 32 ? code : null;
}
export function companyRequestState(value: unknown): CompanyRequestState | null {
  return typeof value === 'string' && COMPANY_REQUEST_STATES.includes(value as CompanyRequestState) ? value as CompanyRequestState : null;
}
