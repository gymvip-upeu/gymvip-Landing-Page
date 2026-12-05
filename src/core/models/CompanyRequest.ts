export interface CompanyRequestPayload {
  businessName: string;
  commercialName?: string;
  ruc: string;
  city: string;
  district: string;
  address?: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  branchesCount: number;
  estimatedMembers: number;
  requestedPlanCode: 'STARTER' | 'PRO' | 'ENTERPRISE';
  message?: string;
  legalAccepted: boolean;
  legalVersion: string;
}

const RUC_WEIGHTS = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];

export function isValidCompanyRuc(ruc: string): boolean {
  if (ruc.length !== 11 || !/^[0-9]{11}$/.test(ruc)) return false;
  const sum = RUC_WEIGHTS.reduce((total, weight, index) => total + Number(ruc[index]) * weight, 0);
  return (11 - sum % 11) % 10 === Number(ruc[10]);
}

export function companyRequestFromForm(data: FormData): CompanyRequestPayload {
  const text = (name: string) => String(data.get(name) ?? '').trim();
  const plan = text('requestedPlanCode');
  return {
    businessName: text('businessName'),
    commercialName: text('commercialName'),
    ruc: text('ruc'),
    city: text('city'),
    district: text('district'),
    address: text('address'),
    contactName: text('contactName'),
    contactEmail: text('contactEmail'),
    contactPhone: text('contactPhone'),
    branchesCount: Number(text('branchesCount') || 1),
    estimatedMembers: Number(text('estimatedMembers') || 0),
    requestedPlanCode: plan === 'STARTER' || plan === 'ENTERPRISE' ? plan : 'PRO',
    message: text('message'),
    legalAccepted: data.get('legalAccepted') === 'on',
    legalVersion: 'v2.1-2026-11-29',
  };
}

export type CompanyRucLookupErrorCode =
  | 'INVALID_RUC'
  | 'DOCUMENT_NOT_FOUND'
  | 'RATE_LIMITED'
  | 'PROVIDER_QUOTA_EXCEEDED'
  | 'PROVIDER_UNAVAILABLE'
  | 'PROVIDER_INVALID_RESPONSE'
  | 'PROVIDER_NOT_CONFIGURED';

export type CompanyRucLookupResult =
  | {
      code: 'FOUND';
      ruc: string;
      businessName: string;
      address: string | null;
      fiscalStatus: string | null;
      fiscalCondition: string | null;
      source: string | null;
    }
  | { code: CompanyRucLookupErrorCode; retryable: boolean };

export type CompanyRucLookup = (ruc: string, signal: AbortSignal) => Promise<CompanyRucLookupResult>;

export function validateCompanyRequest(input: Partial<CompanyRequestPayload>): string[] {
  const errors: string[] = [];
  if (!input.businessName || input.businessName.trim().length < 3) {
    errors.push('Ingresa la razón social o nombre del gimnasio (mínimo 3 caracteres).');
  }
  const ruc = input.ruc?.trim() ?? '';
  if (!/^[0-9]{11}$/.test(ruc)) {
    errors.push('El RUC peruano debe contener exactamente 11 dígitos numéricos.');
  } else if (!isValidCompanyRuc(ruc)) {
    errors.push('Revisa el dígito verificador del RUC.');
  }
  if (!input.city || input.city.trim().length < 2) {
    errors.push('Indica la ciudad de operación.');
  }
  if (!input.district || input.district.trim().length < 2) {
    errors.push('Indica el distrito principal.');
  }
  if (!input.contactName || input.contactName.trim().length < 3) {
    errors.push('Ingresa el nombre del representante o contacto.');
  }
  if (!input.contactEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.contactEmail.trim())) {
    errors.push('Ingresa un correo corporativo o de contacto válido.');
  }
  if (!input.contactPhone || input.contactPhone.replace(/[^\d]/g, '').length < 9) {
    errors.push('Ingresa un número de teléfono o WhatsApp válido (mínimo 9 dígitos).');
  }
  if (!['STARTER', 'PRO', 'ENTERPRISE'].includes(String(input.requestedPlanCode || '').toUpperCase())) {
    errors.push('Selecciona un plan SaaS válido (STARTER, PRO o ENTERPRISE).');
  }
  if (input.legalAccepted !== true) {
    errors.push('Debes aceptar de forma expresa la Política de Privacidad (Ley 29733 y D.S. 016-2024-JUS).');
  }
  return errors;
}
