import {decodeExactGzip} from './source-assembly-runtime/exact_gzip_transport.mjs';
const packedDelivery={"v0-fan-assembly":[11466,"67444c089c78524d834b7bf0641ea44d37497a000533c205f9136657877c55ba",1839,"9b5149a3215bfe03814b58ba5384c2454eb97a45b77c149f9290c6c1cfa4e94f"],"v0-enclosure-assembly":[46952,"98f232ddb517a2f3567e49969f1f7fd69cbbf43bdd630d6cefb3f4637827aec9",4689,"95695333db88ca0cdf58c6f5f6bc3218300a9b186f6cd39239a2f1b1769e4771"],"v0-panel-closure":[28666,"1670255062c94396c878d8cf2f8d7641d7139c2d49e6229a5180181717c21fd2",4827,"d80f797dce8b3aab9e33b381950f47dcf24d11797841fe207f76e742a6bcf13b"],"v0-panel-door":[118770,"3a75177508aae9186fac30673ddd2a8b1a84d6972a396a05c4b8b4692b4a7059",14777,"e720852b9711b5fca068d583fc4d5b5aa1136cd0a1bd496ad7b8758bcedaf7db"],"v0-tophat-assembly":[221308,"128ae71c503c951561a31f2aef51fd344cb3ce831c29ba1c60de4270ff831d09",23091,"111e5956151fa6965ff4d3b458c4956da1d3c7ebc2fa3e39e27a607d67c0618c"],"v0-spool-assembly":[18670,"717f6bb092ca1fb5d46dfc99bfab6afcb7274ee8b0227cc406c185e1f4bc4028",3270,"b37643d72cba2782e3c62526b92071f8a7b2ebeb95fcf3e17f4bc6b0cb2948ca"],"v0-assembly-stages":[358780,"cbcdeba5d465a35dd1787c2f6064595d24e215b97601fc71ca8f450c7e3c6205",64853,"505996c96d1a80d0ee60d72f4dd744e2f9072e8e7e8f47e68000b72492787bd4"],"v0-fan-copy":[13756,"1388ca655008f21a89616e64e52261bbf1d47b75a146c900b27ff94024065719",5313,"ab33d29f873c863afe700768f3dfbfe2048c4450cad27ad6cacfb58f0e7bf22b"],"v0-enclosure-copy":[35653,"44bc13d7943b9bfb7a4f88a9c85cf1f30cc8066ba835d9f03dfc9d9e1d5baae4",12619,"007be598a9464546f2b4a99a90d06776e92a336b037e29cf97c1b0f3e4f6303e"],"v0-panel-closure-copy":[20858,"b773d80e838a607f0df73eebdb6902748e9c100e6c71c63437f0f2f459bf8aa5",8938,"9087fb07b29d2ec4d9b915a1eab21f9e4d2faa5cd919d066707fb22fe8ef64fd"],"v0-panel-door-copy":[19781,"09a3bcbb64235615ab635e46a033121ff9d227fc0ac4c3443ad9db217a18f77a",7222,"4a834c3a16f15f530df9a9bc876d93017b1fbd10e46a85a0d255110b927007bc"],"v0-tophat-copy":[38620,"90e6a9fe1871d5b09106ff9f4bb78cd8c229c5f46a697d040d42e0c9ede4ca20",12599,"f3569cf29492f26bde276ec15d726f795f03570de1cbcf954543fada7989947e"],"v0-spool-copy":[16740,"3f3db601c4d8443e2092a765e5f2a588ea233e1722c2e8d8d62b00529a2b78c8",6757,"ee915d58931ba81a9417cbd9a5ba161926afa05af17722f0b79e41222a63a258"],"v0-reference-copy":[22994,"a153e061787bdf197d9c326ad1073c55733fec885876ac199e0f9429c57bf5a9",10242,"be3f022d6fde2693f9686a6cb4eefab33ce0b0fbcd4b97cf374691e10d001962"]};
const delivery=Object.fromEntries(Object.entries(packedDelivery).map(([name,[bytes,sha256,encodedBytes,encodedSHA256]])=>[name,{sourcePath:name==='v0-assembly-stages'?'V0_ASSEMBLY_STAGES.json':'viewer/data/'+name+'.source.json',bytes,sha256,gzip:{path:'viewer/data/'+name+'.json.gz',bytes:encodedBytes,sha256:encodedSHA256}}]));
const fail=message=>{throw Error('V0 manual data: '+message)};
const aborted=signal=>signal?.throwIfAborted();
function freeze(value){if(value&&typeof value==='object'){for(const v of Object.values(value))freeze(v);Object.freeze(value)}return value}
export const v0ManualDelivery=freeze(delivery);
const received=new WeakSet();let ready,pending;
export const v0ManualDataReady=()=>Boolean(ready);
export function checkedV0ManualBundle(value){if(!value||!received.has(value))fail('Exact complete received bundle required');return value}
export function checkedV0ManualData(name){const value=checkedV0ManualBundle(ready);if(!Object.hasOwn(value.data,name))fail('Unknown data table');return value.data[name]}
async function receiveFile(name,pin,fetchImpl,signal){
 aborted(signal);const url=new URL('./data/'+pin.gzip.path.split('/').at(-1)+'?v='+pin.gzip.sha256.slice(0,20),import.meta.url);
 const response=await fetchImpl(url,{cache:'no-cache',signal});aborted(signal);
 if(!response?.ok)fail('Reference download failed: '+name);
 const length=response.headers?.get('Content-Length');
 if(length!==null&&length!==undefined&&(!/^\d+$/.test(length)||Number(length)!==pin.gzip.bytes))fail('Changed encoded length: '+name);
 if(!response.body?.getReader)fail('Bounded reference download unavailable');
 const body=new Uint8Array(pin.gzip.bytes),reader=response.body.getReader();let used=0;
 const cancel=()=>{reader.cancel(new DOMException('Canceled','AbortError')).catch(()=>{})};signal.addEventListener('abort',cancel,{once:true});
 try{while(true){aborted(signal);const {done,value}=await reader.read();aborted(signal);if(done)break;
   if(!(value instanceof Uint8Array)||used+value.byteLength>body.byteLength)fail('Encoded reference exceeds pinned budget: '+name);
   body.set(value,used);used+=value.byteLength;
  }if(used!==body.byteLength)fail('Truncated encoded reference: '+name);
 }catch(error){await reader.cancel().catch(()=>{});throw error}finally{signal.removeEventListener('abort',cancel);reader.releaseLock()}
 const raw=await decodeExactGzip(body,pin,pin.gzip,{signal});aborted(signal);
 const value=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw));
 if(!value||typeof value!=='object'||Array.isArray(value))fail('Invalid reference table: '+name);
 return freeze(value);
}
async function receive({fetchImpl,signal}){
 aborted(signal);const controller=new AbortController(),cancel=()=>controller.abort(signal.reason),entries=Object.entries(delivery),data=Object.create(null);let next=0,failure;
 signal?.addEventListener('abort',cancel,{once:true});
 async function worker(){while(!failure&&next<entries.length){const [name,pin]=entries[next++];try{data[name]=await receiveFile(name,pin,fetchImpl,controller.signal)}catch(error){failure??=error;controller.abort(error)}}}
 try{await Promise.all([worker(),worker()]);if(failure)throw failure;aborted(signal);
  if(Object.keys(data).length!==entries.length)fail('Incomplete reference bundle');
  const bundle=freeze({data,stageSHA256:delivery['v0-assembly-stages'].sha256});received.add(bundle);ready=bundle;return bundle;
 }finally{signal?.removeEventListener('abort',cancel)}
}
export function loadV0ManualData(options={}){
 const fetchImpl=options.fetchImpl??globalThis.fetch,signal=options.signal;
 if(typeof fetchImpl!=='function')return Promise.reject(Error('V0 manual data: Download unavailable'));
 if(signal||Object.hasOwn(options,'fetchImpl'))return receive({fetchImpl,signal});
 if(ready)return Promise.resolve(ready);
 if(!pending)pending=receive({fetchImpl}).finally(()=>{pending=undefined});
 return pending;
}
