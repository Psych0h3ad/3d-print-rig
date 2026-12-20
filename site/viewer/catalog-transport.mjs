// The build adds only the approved rows, after the uncompressed asset audits.
// Source checkouts and local test fixtures read their original inputs directly.
const packed = {};

async function checked(bytes, length, expected, path) {
 if (bytes.byteLength !== length) throw Error('Catalog length mismatch: '+path);
 const digest = new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
 if (Array.from(digest,x=>x.toString(16).padStart(2,'0')).join('') !== expected)
  throw Error('Catalog checksum mismatch: '+path);
}

// Keep limits effective while reading both the network and the inflated stream.
async function read(stream, limit, signal) {
 const reader=stream.getReader(), buffer=new Uint8Array(limit);
 let at=0;
 try {
  for (;;) {
   signal?.throwIfAborted();
   const {done,value}=await reader.read();
   if (done) break;
   if (value.length>limit-at) throw Error('Catalog exceeds its approved length');
   buffer.set(value,at);
   at+=value.length;
  }
 } catch (error) {
  await reader.cancel().catch(()=>{});
  throw error;
 } finally {
  reader.releaseLock();
 }
 return buffer.subarray(0,at);
}

export async function catalogResponse(path, url, options, request=globalThis.fetch) {
 if (!Object.hasOwn(packed,path)) return request(url,options);
 const pin=packed[path], target=new URL(url,import.meta.url);
 target.pathname+='.gz';
 target.searchParams.set('v',pin.sha256.slice(0,20));
 const response=await request(target.href,options);
 if (!response.ok) return response;
 const {signal}=options;
 const wire=await read(response.body,pin.bytes,signal);
 let body=wire;
 if (wire[0]===31 && wire[1]===139) {
  await checked(wire,pin.gzipBytes,pin.gzipSha256,path);
  body=await read(new Blob([wire]).stream().pipeThrough(new DecompressionStream('gzip')),pin.bytes,signal);
 }
 // A transport with Content-Encoding may already have inflated the response.
 await checked(body,pin.bytes,pin.sha256,path);
 signal?.throwIfAborted();
 return new Response(body,{headers:{'Content-Type':'application/json'}});
}
