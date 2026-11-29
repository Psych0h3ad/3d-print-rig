// Execute the actual auditor's byte-reading contract with controlled byte input.
// No model, network, native CAD, browser or physical fit result is claimed.
import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
const source=fs.readFileSync(new URL('./audit_toolchanger_assets.mjs',import.meta.url),'utf8');const start=source.indexOf('function read(name){'),end=source.indexOf('\nglobalThis.location=',start);assert(start>=0&&end>start);
const sha=b=>createHash('sha256').update(b).digest('hex'),name='TOOLCHANGER_CONFIGURATIONS.json',body=Buffer.from('{"assets":{},"variants":[]}\n'),pin={path:name,bytes:body.length,sha256:sha(body)};
const verify=(bytes,contract,file=name)=>{const bodyPins={};const read=Function('assert','fs','path','site','sha','expected','contract','bodyPins',source.slice(start,end)+';return read;')(assert,{readFileSync:()=>bytes},path,'fixture-site',sha,new Map(contract.files.map(r=>[r.path,r])),contract,bodyPins);const result=read(file);assert.equal(bodyPins[file].sha256,sha(bytes));return result};
assert.equal(verify(body,{files:[pin]}),body);
assert.equal(verify(body,{files:[],source_catalog_sha256:{[name]:sha(body)}}),body);
assert.throws(()=>verify(body,{files:[]}),/exact source pin/);
assert.throws(()=>verify(body,{files:[],source_catalog_sha256:{[name]:'unfixed'}}),/exact source pin/);
assert.throws(()=>verify(body,{files:[],source_catalog_sha256:{[name]:'0'.repeat(64)}}),/differs/);
assert.throws(()=>verify(Buffer.concat([body,Buffer.from(' ')]),{files:[],source_catalog_sha256:{[name]:sha(body)}}),/differs/);
assert.throws(()=>verify(body,{files:[{...pin,bytes:body.length+1}]}));
assert.throws(()=>verify(body,{files:[{...pin,sha256:'0'.repeat(64)}]}));
assert.throws(()=>verify(body,{files:[],source_catalog_sha256:{'foreign.json':sha(body)}},'foreign.json'));
assert.equal(verify(body,{files:[]},'ASSET_BUNDLE.json'),body);
console.log('Actual changer auditor: exact delivered/source pins and original bundle control passed; seven malformed, changed or unregistered inputs rejected. No asset/model fit claim.');
