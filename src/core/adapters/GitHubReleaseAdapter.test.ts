import {test} from 'node:test';
import assert from 'node:assert/strict';
import {GitHubReleaseAdapter} from './GitHubReleaseAdapter.js';
import {OFFICIAL_RELEASE_METADATA} from '../models/ReleaseInfo.js';

test('descarga por defecto referencia el binario 1.1.12 aprobado, con metadata verificada',async()=>{
  const previous=globalThis.fetch,previousUrl=process.env.PUBLIC_APK_DOWNLOAD_URL;
  delete process.env.PUBLIC_APK_DOWNLOAD_URL;
  let requested='';
  globalThis.fetch=async input=>{requested=String(input);return new Response('missing',{status:404});};
  try {
    await new GitHubReleaseAdapter().getLatestRelease();
    assert.equal(requested,'https://github.com/gymvip-upeu/gymvip-mobile/releases/download/v1.1.12-build14/GYM_VIP_1.1.12_build14.apk');
    assert.equal(OFFICIAL_RELEASE_METADATA.version,'1.1.12');
    assert.equal(OFFICIAL_RELEASE_METADATA.apkSizeBytes,36451470);
    assert.equal(OFFICIAL_RELEASE_METADATA.sha256.toLowerCase(),'03949ec5cbf269e7da83fe14b2926e652fc9288c2fc0386b4855d2b8ce14a532');
  } finally {globalThis.fetch=previous;if(previousUrl===undefined)delete process.env.PUBLIC_APK_DOWNLOAD_URL;else process.env.PUBLIC_APK_DOWNLOAD_URL=previousUrl;}
});
test('un archivo remoto incorrecto o ausente nunca habilita el boton de descarga',async()=>{
  const previous=globalThis.fetch;
  try {
    for(const status of [200,404,503]) {
      globalThis.fetch=async()=>{const response=new Response('not-the-apk',{status});Object.defineProperty(response,'url',{value:'https://example.test/package.apk'});return response;};
      const result=await new GitHubReleaseAdapter('https://example.test/package.apk').getLatestRelease();
      assert.equal(result.isAvailable,false);assert.equal(result.downloadUrl,'');
    }
  } finally {globalThis.fetch=previous;}
});
