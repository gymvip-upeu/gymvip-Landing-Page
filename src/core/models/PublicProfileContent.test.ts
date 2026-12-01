import { test } from 'node:test';
import assert from 'node:assert/strict';
import { publicImageUrl, readPublicServices } from './PublicProfileContent';
test('resolves only managed UUID media against API and safe HTTPS images',()=>{
 const base='https://api.example.test';
 assert.equal(publicImageUrl('/api/v1/public/media/11111111-1111-4111-8111-111111111111',base),base+'/api/v1/public/media/11111111-1111-4111-8111-111111111111');
 for(const input of ['javascript:alert(1)','//evil.test/image','/private/image','https://user:secret@evil.test/a']) assert.equal(publicImageUrl(input,base),null);
});
test('preserves legacy amenities and exposes structured services without HTML',()=>{
 assert.deepEqual(readPublicServices('[]','["Cardio"]'),[{title:'Cardio',description:'',imageUrl:'',videoUrl:''}]);
 assert.equal(readPublicServices('[{"title":"Yoga","description":"Clases","imageUrl":"/a"}]','[]')[0].title,'Yoga');
});

test('managed media retains an API gateway prefix without duplicating the version',()=>{
 const media='/api/v1/public/media/11111111-1111-4111-8111-111111111111';
 for(const base of ['https://api.example.test/gateway','https://api.example.test/gateway/api/v1/']) {
  assert.equal(publicImageUrl(media,base),'https://api.example.test/gateway'+media);
 }
});
