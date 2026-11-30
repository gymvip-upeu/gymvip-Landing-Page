import { describe, it } from 'node:test';
import assert from 'node:assert';
import { SubmitAccountDeletionUseCase } from './SubmitAccountDeletionUseCase.js';
import { HttpAccountDeletionAdapter } from '../adapters/HttpAccountDeletionAdapter.js';

describe('SubmitAccountDeletionUseCase', () => {
  it('successfully processes valid ARCO request and returns tracking code', async () => {
    const adapter = new HttpAccountDeletionAdapter('https://api.example.test',async()=>new Response(JSON.stringify({trackingCode:'8a782a0b-934c-4f02-a45f-3445be6608f4',status:'RECEIVED'}),{status:201}));
    const useCase = new SubmitAccountDeletionUseCase(adapter);

    const result = await useCase.execute({
      documentNumber: '72345678',
      fullName: 'Carlos Rojas',
      email: 'carlos.rojas@gmail.com',
      consent: true
    });

    assert.strictEqual(result.success, true);
    assert.match(result.trackingCode || '', /^[0-9a-f-]{36}$/);
  });

  it('fails when consent is missing', async () => {
    const adapter = new HttpAccountDeletionAdapter('https://api.example.test',async()=>new Response(JSON.stringify({trackingCode:'8a782a0b-934c-4f02-a45f-3445be6608f4',status:'RECEIVED'}),{status:201}));
    const useCase = new SubmitAccountDeletionUseCase(adapter);

    const result = await useCase.execute({
      documentNumber: '72345678',
      fullName: 'Carlos Rojas',
      email: 'carlos.rojas@gmail.com',
      consent: false
    });

    assert.strictEqual(result.success, false);
    assert.match(result.errorMessage || '', /consentimiento/i);
  });
});
