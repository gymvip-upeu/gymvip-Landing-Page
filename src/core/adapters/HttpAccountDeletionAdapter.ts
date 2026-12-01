import type { IAccountDeletionRepository } from '../ports/IAccountDeletionRepository';
import { AccountDeletionValidator, type AccountDeletionInput, type AccountDeletionResult } from '../models/AccountDeletion';
import { publicApiUrl } from '../../config/publicUrls.mjs';

/** Success requires a receipt persisted by the server. No personal data in browser storage. */
export class HttpAccountDeletionAdapter implements IAccountDeletionRepository {
  private fingerprint = '';
  private requestId = '';
  constructor(private readonly baseUrl: string, private readonly fetcher: typeof fetch = (input, init) => fetch(input, init)) {}
  async recordRequest(input: AccountDeletionInput): Promise<AccountDeletionResult> {
    const validation=AccountDeletionValidator.validate(input);
    if(!validation.valid) return {success:false,errorMessage:validation.error};
    const payload={fullName:input.fullName.trim(),email:input.email.trim(),reason:input.reason?.trim() || '',consent:input.consent};
    const fingerprint=JSON.stringify(payload);
    if(fingerprint!==this.fingerprint) {this.fingerprint=fingerprint;this.requestId=crypto.randomUUID();}
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),20000);
    try {
      const response=await this.fetcher(publicApiUrl(this.baseUrl,'/public/privacy-requests',import.meta.env?.DEV === true),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...payload,requestId:this.requestId}),signal:controller.signal,credentials:'omit'});
      if(!response.ok) return {success:false,errorMessage:response.status===429 ? 'Has enviado varias solicitudes. Espera unos minutos y vuelve a intentar.' : 'No pudimos registrar la solicitud. Conserva los datos y vuelve a intentar.'};
      const receipt=await response.json();
      if(typeof receipt.trackingCode!=='string' || !/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(receipt.trackingCode) || typeof receipt.status!=='string') throw Error('Invalid receipt');
      return {success:true,trackingCode:receipt.trackingCode};
    } catch {return {success:false,errorMessage:'No pudimos confirmar la recepción. Reintenta con los mismos datos sin recargar ni cerrar esta página.'};}
    finally {clearTimeout(timeout);}
  }
}
