import {test} from 'node:test';
import assert from 'node:assert/strict';
import {GitHubReleaseAdapter} from './GitHubReleaseAdapter.js';
import {OFFICIAL_RELEASE_METADATA} from '../models/ReleaseInfo.js';

const officialUrl=`https://github.com/gymvip-upeu/gymvip-mobile/releases/download/${OFFICIAL_RELEASE_METADATA.releaseTag}/${OFFICIAL_RELEASE_METADATA.apkName}`;
const releaseApi=`https://api.github.com/repos/gymvip-upeu/gymvip-mobile/releases/tags/${OFFICIAL_RELEASE_METADATA.releaseTag}`;
function verifiedRelease(){return {tag_name:OFFICIAL_RELEASE_METADATA.releaseTag,draft:false,prerelease:true,assets:[{
  name:OFFICIAL_RELEASE_METADATA.apkName,state:'uploaded',size:OFFICIAL_RELEASE_METADATA.apkSizeBytes,
  digest:'sha256:'+OFFICIAL_RELEASE_METADATA.sha256.toLowerCase(),browser_download_url:officialUrl
}]};}
function githubResponse(value:unknown){const response=Response.json(value);Object.defineProperty(response,'url',{value:releaseApi});return response;}

test('verifica el digest oficial sin descargar la APK completa durante cada build',async()=>{
  const previous=globalThis.fetch;const calls:string[]=[];
  globalThis.fetch=async(input)=>{calls.push(String(input));return githubResponse(verifiedRelease());};
  try{const result=await new GitHubReleaseAdapter(officialUrl).getLatestRelease();assert.equal(result.isAvailable,true);assert.deepEqual(calls,[releaseApi]);}
  finally{globalThis.fetch=previous;}
});

test('metadata oficial alterada nunca habilita descarga ni se acepta por un 200',async()=>{
  const previous=globalThis.fetch;
  try{
    const cases:Array<(data:ReturnType<typeof verifiedRelease>)=>unknown>=[x=>x.assets[0].digest='sha256:'+'0'.repeat(64),x=>x.assets[0].size++,x=>x.assets[0].browser_download_url='https://example.test/apk',x=>x.tag_name='old',x=>x.draft=true,x=>x.assets[0].state='starter',x=>x.assets.push({...x.assets[0]})];
    for(const mutate of cases){
      const data=verifiedRelease();mutate(data);const calls:string[]=[];
      globalThis.fetch=async input=>{calls.push(String(input));return githubResponse(data);};
      assert.equal((await new GitHubReleaseAdapter(officialUrl).getLatestRelease()).isAvailable,false);assert.deepEqual(calls,[releaseApi]);
    }
  }finally{globalThis.fetch=previous;}
});

test('descarga por defecto referencia el binario 1.1.16 firmado, con metadata verificada',async()=>{
  const previous=globalThis.fetch,previousUrl=process.env.PUBLIC_APK_DOWNLOAD_URL;
  delete process.env.PUBLIC_APK_DOWNLOAD_URL;
  let requested='';
  globalThis.fetch=async input=>{requested=String(input);return new Response('missing',{status:404});};
  try {
    await new GitHubReleaseAdapter().getLatestRelease();
    assert.equal(requested,'https://github.com/gymvip-upeu/gymvip-mobile/releases/download/v1.1.16-build18/GYM_VIP_1.1.16_build18.apk');
    assert.equal(OFFICIAL_RELEASE_METADATA.version,'1.1.16');
    assert.equal(OFFICIAL_RELEASE_METADATA.apkSizeBytes,36739478);
    assert.equal(OFFICIAL_RELEASE_METADATA.sha256.toLowerCase(),'6cbd2160d0c89587f9482d4ba1be2a8afe479f623292d16c6df050db63ffcec4');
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
