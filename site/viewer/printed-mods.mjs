import {printedModSources} from './printed-mod-sources.mjs?v=53639aefa2c4df1961d0';
import {beginModelLoading,readModelBytes} from './model-progress.mjs?v=beaef781095b6f56b290';

// These independent originals stay on the authors' pinned revisions. They have
// no assembly transform, installation ID or implied connection to a machine.
const projects={
 reaper:['Reaper','APD-Machines · KrauTech','APDMachine/Reaper','7607b2e5f765c82aa91b6a85b4b7342aecc62bd1','LICENSE'],
 ab_bn:['AB-BN','Badnoob · Afterburner by Voron Design','VoronDesign/VoronUsers','8e5067f4f6457da8a552983dd210ec48c40be2ca','LICENSE.md'],
 voron_m4:['VORON M4','Voron Design','VoronDesign/Mobius-Extruder','81650d7b63a8b68385243514b2eaf618c75536c7','LICENSE'],
 goshxtruder:['GoshXtruder-3DP','Myo (Myo-3dp)','Myo-3dp/GoshXtruder-3DP','cb1fb85417dd71067e7347638dbdcc204cc48309','LICENSE']
};
export const printedGroups=Object.entries(projects).map(([name,[label]])=>({id:'mod-'+name,label:'MOD · '+label,title:label}));
const parts=new Map();
for(const [id,project,section,option,path,bytes,sha,dimensions] of printedModSources){
 const [title,manufacturer,repo,commit,license]=projects[project];
 if(!/^[a-z0-9_]+$/.test(id)||parts.has(id)||!path.endsWith('.stl')||path.includes('..')||/[\\:?#]/.test(path)||
   !/^[a-f0-9]{64}$/.test(sha)||!/^[a-f0-9]{40}$/.test(commit)||!Number.isSafeInteger(bytes)||bytes<=84||bytes>20000000||(bytes-84)%50)throw Error('Invalid MOD source');
 const file=path.split('/').map(encodeURIComponent).join('/');
 const origin='https://github.com/'+repo+'/blob/'+commit+'/';
 const cc=project==='goshxtruder';
 parts.set(id,Object.freeze({id,kind:'mod-'+project,module:'printed_'+id,section,option,label:title+' · '+option,
  printed:true,manufacturer,representation:'STL',machine_installation_verified:false,
  source_version:title,source_commit:commit,source_url:origin+file,source_sha256:sha,
  source_extents_mm:Object.freeze([...dimensions]),bytes,
  raw:'https://raw.githubusercontent.com/'+repo+'/'+commit+'/'+file,
  license:cc?'CC BY 4.0':'GPL-3.0',license_url:cc?'https://creativecommons.org/licenses/by/4.0/':origin+license,
  notes:'原本の部品資料。機体への取付と完成構成の適合は未検証。'}));
}

export function withPrintedMods(catalog){
 const ids=new Set(catalog.items.map(item=>item.id)),modules=new Set(catalog.items.map(item=>item.module));
 for(const row of parts.values())if(ids.has(row.id)||modules.has(row.module)||Object.hasOwn(catalog.assets,row.module))throw Error('Duplicate MOD registration');
 return {...catalog,items:[...catalog.items,...parts.values()]};
}

function checkRow(row){
 if(!row||parts.get(row.id)!==row)throw Error('Unknown MOD identity');
}

export async function readPrintedMod(THREE,row,bytes){
 checkRow(row);
 if(!(bytes instanceof Uint8Array)||bytes.length!==row.bytes)throw Error('Incorrect STL length');
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
 if(hash!==row.source_sha256)throw Error('STL checksum mismatch');
 const source=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),count=source.getUint32(80,true);
 if(84+50*count!==bytes.length)throw Error('Invalid STL triangle count');
 // Keep the exact facet order, winding, supplied normals and attribute words.
 // No welding, repair or per-part alignment. Apply units and Z-up on the mesh.
 const p=new Float32Array(count*9),n=new Float32Array(count*9),tags=new Uint16Array(count);
 for(let i=0,offset=84;i<count;i++,offset+=50){
  const a=source.getFloat32(offset,true),b=source.getFloat32(offset+4,true),c=source.getFloat32(offset+8,true);
  if(!Number.isFinite(a+b+c))throw Error('Invalid facet normal');
  tags[i]=source.getUint16(offset+48,true);
  for(let v=0;v<3;v++){
   const k=i*9+3*v,d=offset+12+12*v;
   p[k]=source.getFloat32(d,true);p[k+1]=source.getFloat32(d+4,true);p[k+2]=source.getFloat32(d+8,true);
   if(!Number.isFinite(p[k]+p[k+1]+p[k+2]))throw Error('Invalid vertex');
   n[k]=a;n[k+1]=b;n[k+2]=c;
  }
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.BufferAttribute(p,3));
 geometry.setAttribute('normal',new THREE.BufferAttribute(n,3));
 geometry.userData.facetAttributes=tags;
 geometry.computeBoundingBox();
 const size=geometry.boundingBox.getSize(new THREE.Vector3()).toArray();
 if(size.some((v,i)=>Math.abs(v-row.source_extents_mm[i])>0.000006)){geometry.dispose();throw Error('Unexpected MOD dimensions')}
 const material=new THREE.MeshStandardMaterial({color:0x536781,roughness:.52,metalness:.09,side:THREE.DoubleSide});
 const mesh=new THREE.Mesh(geometry,material);
 mesh.name=row.option;mesh.scale.setScalar(.001);mesh.rotation.x=-Math.PI/2;
 mesh.userData.part_key=row.id;mesh.userData.sourceSHA256=hash;
 const root=new THREE.Group();root.add(mesh);return root;
}

export async function loadPrintedMod(THREE,row){
 checkRow(row);
 const progress=beginModelLoading({model:row});
 try{
  const response=await fetch(row.raw,{credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});
  if(response.status!==200||response.url!==row.raw)throw Error('STL request failed: '+response.status);
  const bytes=await readModelBytes(response,{spec:row,onProgress:event=>{
   if(event.loaded>row.bytes)throw Error('Incorrect STL length');
   progress.update('model',event);
  }});
  progress.assembling();
  return await readPrintedMod(THREE,row,bytes);
 }finally{progress.finish()}
}

export function releasePrintedMod(scene,cache,oldItem,newItem){
 if(!oldItem?.printed||oldItem.module===newItem.module)return;
 const {root}=cache.get(oldItem.module);
 scene.remove(root);cache.delete(oldItem.module);
 root.traverse(node=>{if(node.isMesh){node.geometry.dispose();node.material.dispose()}});
}
