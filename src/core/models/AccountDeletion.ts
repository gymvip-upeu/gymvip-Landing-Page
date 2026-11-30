export interface AccountDeletionInput {
  documentNumber: string;
  fullName: string;
  email: string;
  phone?: string;
  reason?: string;
  consent: boolean;
}

export interface AccountDeletionResult {
  success: boolean;
  trackingCode?: string;
  errorMessage?: string;
  registeredAt?: string;
}

export class AccountDeletionValidator {
  static validate(input: AccountDeletionInput): { valid: boolean; error?: string } {
    if (!input.fullName || input.fullName.trim().length < 3) {
      return { valid: false, error: 'Ingrese sus nombres y apellidos completos.' };
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!input.email || !emailRegex.test(input.email.trim())) {
      return { valid: false, error: 'Ingrese un correo electrónico válido.' };
    }

    if (!input.consent) {
      return { valid: false, error: 'Debe confirmar su consentimiento para revisar la solicitud.' };
    }

    return { valid: true };
  }

}
