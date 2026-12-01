import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HttpAccountDeletionAdapter } from './HttpAccountDeletionAdapter.js';
const input={documentNumber:'',fullName:'Persona Prueba',email:'persona@example.test',consent:true};
test('base configurada con api/v1 no duplica la versión al solicitar supresión',async()=>{
  let destination='';
  const adapter=new HttpAccountDeletionAdapter('https://api.example.test/gateway/api/v1/',async(url)=>{
    destination=String(url);
    return new Response(JSON.stringify({trackingCode:'8a782a0b-934c-4f02-a45f-3445be6608f4',status:'RECEIVED'}),{status:201});
  });
  assert.equal((await adapter.recordRequest(input)).success,true);
  assert.equal(destination,'https://api.example.test/gateway/api/v1/public/privacy-requests');
});
test('fetch nativo no recibe la instancia del adaptador como this',async()=>{
  const original=globalThis.fetch;
  globalThis.fetch=async function(this: unknown){
    assert.equal(this,undefined);
    return new Response(JSON.stringify({trackingCode:'8a782a0b-934c-4f02-a45f-3445be6608f4',status:'RECEIVED'}),{status:201});
  };
  try {assert.equal((await new HttpAccountDeletionAdapter('https://api.example.test').recordRequest(input)).success,true);}
  finally {globalThis.fetch=original;}
});
test('ARCO sólo confirma la constancia recibida del servidor y no transmite DNI',async()=>{
  let body:any;
  const adapter=new HttpAccountDeletionAdapter('https://api.example.test',async (_url,init)=>{
    body=JSON.parse(String(init?.body));
    return new Response(JSON.stringify({trackingCode:'8a782a0b-934c-4f02-a45f-3445be6608f4',status:'RECEIVED'}),{status:201});
  });
  assert.equal((await adapter.recordRequest(input)).trackingCode,'8a782a0b-934c-4f02-a45f-3445be6608f4');
  assert.equal('documentNumber' in body,false);
  assert.match(body.requestId,/^[0-9a-f-]{36}$/);
});
test('ARCO nunca fabrica éxito sin red, HTTP exitoso o constancia válida',async()=>{
  for(const fetcher of [async()=>{throw Error('network');},async()=>new Response('{}',{status:503}),async()=>new Response('{}',{status:201})]) {
    const result=await new HttpAccountDeletionAdapter('https://api.example.test',fetcher).recordRequest(input);
    assert.equal(result.success,false);assert.equal(result.trackingCode,undefined);
  }
});
test('reintento de igual solicitud conserva idempotencia y cambio de datos la renueva',async()=>{
  const ids:string[]=[];
  const adapter=new HttpAccountDeletionAdapter('https://api.example.test',async(_url,init)=>{ids.push(JSON.parse(String(init?.body)).requestId);return new Response('{}',{status:503});});
  await adapter.recordRequest(input);await adapter.recordRequest(input);await adapter.recordRequest({...input,email:'otra@example.test'});
  assert.equal(ids[0],ids[1]);assert.notEqual(ids[1],ids[2]);
});

