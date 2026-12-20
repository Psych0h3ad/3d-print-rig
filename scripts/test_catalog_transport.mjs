import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {catalogResponse as original} from '../site/viewer/catalog-transport.mjs';

const name='machines/voron_trident_350/configurations.json', url='https://example.org/site/'+name;
const source=await fs.readFile(new URL('../site/viewer/catalog-transport.mjs',import.meta.url),'utf8');
const sha=b=>createHash('sha256').update(b).digest('hex');
const raw=Buffer.from(JSON.stringify(['文字',-0,' '.repeat(4096)])+'\n'), wire=gzipSync(raw);
const pin={bytes:raw.length,sha256:sha(raw),gzipBytes:wire.length,gzipSha256:sha(wire)};
async function mock(p) {
 const js=source.replace('const packed = {};','const packed = '+JSON.stringify({[name]:p})+';');
 return (await import('data:text/javascript;base64,'+Buffer.from(js).toString('base64'))).catalogResponse;
}
const packed=await mock(pin);
for(const [fn,key] of [[original,name],[packed,'untouched']]){
 const resp=new Response(raw);
 assert.equal(await fn(key,url,{},u=>{assert.equal(u,url);return resp}),resp);
}
const options={signal:new AbortController().signal,cache:'no-cache'};
for(const body of [wire,raw]){
 const res=await packed(name,url,options,(u,o)=>{
  assert.equal(u,url+'.gz?v='+pin.sha256.slice(0,20));assert.equal(o,options);
  return new Response(body);
 });
 assert.deepEqual(Buffer.from(await res.arrayBuffer()),raw);
}
for(const body of [raw.subarray(1),Buffer.alloc(raw.length),wire.subarray(1),Buffer.concat([wire,Buffer.alloc(raw.length)])])
 await assert.rejects(packed(name,url,options,()=>new Response(body)));
for(const p of [{...pin,sha256:'f'.repeat(64)},{...pin,gzipSha256:'f'.repeat(64)},{...pin,bytes:wire.length+1}])
 await assert.rejects((await mock(p))(name,url,options,()=>new Response(wire)));
await assert.rejects(packed(name,url,{signal:AbortSignal.abort()},()=>new Response(wire)),{name:'AbortError'});
assert.equal((await packed(name,url,options,()=>new Response(null,{status:404}))).status,404);
console.log('Catalog delivery preserves decoded bytes and rejects stale, truncated and oversized responses.');
