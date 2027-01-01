import {printedModSources} from './printed-mod-sources.mjs?v=72167b1eefba19dd50c7';
import {beginModelLoading,readModelBytes} from './model-progress.mjs?v=beaef781095b6f56b290';

// These independent originals stay on the authors' pinned revisions. They have
// no assembly transform, installation ID or implied connection to a machine.
const vu=(name,credit,guide)=>[name,credit,'VoronDesign/VoronUsers','8e5067f4f6457da8a552983dd210ec48c40be2ca','LICENSE.md',guide];
const projects={
 reaper:['Reaper','APD-Machines · KrauTech','APDMachine/Reaper','7607b2e5f765c82aa91b6a85b4b7342aecc62bd1','LICENSE'],
 ab_bn:['AB-BN','Badnoob · Afterburner by Voron Design','VoronDesign/VoronUsers','8e5067f4f6457da8a552983dd210ec48c40be2ca','LICENSE.md'],
 voron_m4:['VORON M4','Voron Design','VoronDesign/Mobius-Extruder','81650d7b63a8b68385243514b2eaf618c75536c7','LICENSE'],
 goshxtruder:['GoshXtruder-3DP','Myo (Myo-3dp)','Myo-3dp/GoshXtruder-3DP','cb1fb85417dd71067e7347638dbdcc204cc48309','LICENSE'],
 mini_lgx:vu("Mini After-LGX Lite · V0.1","Bondtech · Olof Ogland, Nemgrea, DaveR, JosAr, jlas1","printer_mods/Bondtech/Mini-After-LGX-Lite/README.md"),
 dragon_v0:vu("V0 Dragon · M2.5×8","Nashuar","printer_mods/Nashuar/V0_Dragon_ToolheadStockScrews/README.md"),
 nova_ab:vu("Afterburner Nova v1.1","beaugalbraith","printer_mods/beaugalbraith/Nova_Printhead/README.md"),
 sb_rapido:vu("StealthBurner Rapido UHF","bythorsthunder · Voron Design RC1","printer_mods/bythorsthunder/Stealthburner_Rapido_Uhf/README.md"),
 ab_bmo:vu("Afterburner Dragonfly BMO","christophmueller","printer_mods/christophmueller/Phaetus_Dragonfly_BMO_Afterburner/README.md"),
 sb_crazy_dragon:vu("StealthBurner Crazy Dragon","eamars · Voron Design RC1, chestwood96","printer_mods/eamars/stealthburner_crazy_dragon_toolhead/README.md"),
 sb_crazy_mozzie:vu("StealthBurner Crazy Mozzie HF","gauravmm","printer_mods/gauravmm/crazy_mozzie_cw2/README.md"),
 sb_zodiac:vu("StealthBurner Zodiac BMO","muradir · Voron Design, Zodiac3D","printer_mods/muradir/Zodiac_BMO_Stealthburner_Toolhead/README.md"),
 ab_turbo:vu("Afterburner Turbo","maximilian-foerg","printer_mods/maximilian-foerg/AB_Turbo_Mod/README.md"),
 sb_lizard:vu("StealthBurner Red Lizard K1 UHF","Liselotte111","printer_mods/Liselotte111/Red_Lizard_K1_UHF/readme.md"),
 sb_ender:vu("StealthBurner Ender 3","strayr · Voron Design RC1","printer_mods/strayr/stealthburner_creality_toolhead/README.md"),
 pocketwatch_17:vu("V0 Pocketwatch NEMA 17","GSL12 · Voron Design","printer_mods/GSL12/pocketwatch_nema17/Readme.md"),
 lgx_chain:vu("LGX Lite · X carriage","Mrgl-Mrgl","printer_mods/Mrgl-Mrgl/LGX_Lite_Mount/README.md"),
 sherpa_dd:vu("V0 Sherpa Mini Direct Drive","kirby · Sherpa Mini by Annex Engineering","printer_mods/kirby/v0_sherpa_mini_direct_drive/README.md"),
 jetpack_v0:vu("V0 Jetpack 1515","tameike","printer_mods/tameike/Jetpack_V0/Readme.md"),
 miniab_strain:vu("Mini Afterburner strain relief","Andre","printer_mods/Andre/Mini_Afterburner_Strain_Relief/README.md"),
 sb_cw1_pcb:vu("StealthBurner CW1 PCB cover","wile-e1","printer_mods/wile-e1/Stealthburner_CW1_PCB_Cover/README.md"),
 lgx_can:vu("LGX Lite side CAN","falo","printer_mods/falo/lgx_lite_side_can/README.md"),
 fannypack:vu("V0 FANnypack Zero","3dpandme","printer_mods/3dpandme/Fannypack_zero/README.md"),
 tophat_filter:vu("V0 Tophat exhaust filter","DaGrooch13","printer_mods/DaGrooch13/Tophat_Exhaust_Filter/README.md"),
 ellis_fan:vu("Ellis V2.4 bed fan","Ellis","printer_mods/Ellis/Bed_Fans/README.md"),
 v24_exhaust:vu("V2.4 exhaust adapter","chri.kai.in","printer_mods/chri.kai.in/Exhaust_Adapter_100mm/ReadMe.md"),
 hepa_exhaust:vu("120 mm HEPA exhaust","dePrintinator","printer_mods/dePrintinator/HEPA_Filter_Exhaust/README.md"),
 duct_120:vu("V2.4 120 mm exhaust duct","hergtoler","printer_mods/hergtoler/exhaust_120mm_duct/README.md"),
 sw_dual_fan:vu("Switchwire twin 60 mm fans","maximilian-foerg · csch0","printer_mods/maximilian-foerg/VSW_Double_60mm_Fan_Mount/README.md"),
 refill_please:vu("RefillPlease · V2.4","JD","printer_mods/JD/RefillPlease/Readme.md"),
 miniab_pinda:vu("Mini Afterburner PINDA","MrDespair","printer_mods/MrDespair/MiniAB_Pinda/readme.md"),
 runout_unklicky:vu("Runout UnKlicky","chirpy · chestwood96, majarspeed, jlas1, al3ph","printer_mods/chirpy/RunoutUnklicky/README.md"),
 sw_crtouch:vu("Switchwire StealthBurner CR Touch","prasadp4009 · Voron Design","printer_mods/prasadp4009/SW_SB_CRTouch/README.md"),
 btt_sensor:vu("BTT Smart Filament Sensor","Empusas","printer_mods/Empusas/BTT_Filament_Motion_Sensor_Mount/README.md"),
 ab_precision:vu("Precision A/B drives","Badnoob","printer_mods/Badnoob/Precision_AB_Drive/readme.md"),
 ge5c:vu("V2.4 GE5C Z joints","hartk1213","printer_mods/hartk1213/Voron2.4_GE5C/readme.md"),
 sw_tension:vu("Switchwire Y belt tensioner","Mckurt","printer_mods/Mckurt/Switchwire_Y_Belt_Tensioner/Readme.md")
};
export const printedGroups=Object.entries(projects).map(([name,[label]])=>({id:'mod-'+name,label:'MOD · '+label,title:label}));
const parts=new Map();
for(const [id,project,section,option,path,bytes,sha,dimensions] of printedModSources){
 const [title,manufacturer,repo,commit,license,guide]=projects[project];
 if(!/^[a-z0-9_]+$/.test(id)||parts.has(id)||!path.endsWith('.stl')||path.includes('..')||/[\\:?#]/.test(path)||
   !/^[a-f0-9]{64}$/.test(sha)||!/^[a-f0-9]{40}$/.test(commit)||!Number.isSafeInteger(bytes)||bytes<=84||bytes>20000000||(bytes-84)%50)throw Error('Invalid MOD source');
 const file=path.split('/').map(encodeURIComponent).join('/');
 const origin='https://github.com/'+repo+'/blob/'+commit+'/';
 const cc=project==='goshxtruder';
 parts.set(id,Object.freeze({id,kind:'mod-'+project,module:'printed_'+id,section,option,label:title+' · '+option,
  printed:true,manufacturer,representation:'STL',machine_installation_verified:false,
  source_version:title,source_commit:commit,source_url:origin+file,source_sha256:sha,
  guide_url:guide?origin+guide.split('/').map(encodeURIComponent).join('/'):null,
  source_extents_mm:Object.freeze([...dimensions]),bytes,
  raw:'https://raw.githubusercontent.com/'+repo+'/'+commit+'/'+file,
  license:cc?'CC BY 4.0':'GPL-3.0',license_url:cc?'https://creativecommons.org/licenses/by/4.0/':origin+license,
  notes:'原本の部品資料。機体への取付と完成構成の適合は未検証。'}));
}

// A search result keeps the exact project and its matching source parts together.
const compact=s=>s.normalize('NFKC').toLowerCase().replace(/[\s._+\-/]+/g,'');
const indexed=printedGroups.map(group=>({
 group,
 rows:[...parts.values()].filter(p=>p.kind===group.id).map(item=>({
  item,key:compact([item.label,item.section,item.manufacturer,decodeURIComponent(item.raw.split('/').at(-1))].join(' '))
 }))
}));
export function searchPrintedMods(query=''){
 const terms=query.trim().split(/\s+/).map(compact).filter(Boolean);
 return indexed.map(({group,rows})=>({
  group,items:rows.filter(({key})=>terms.every(term=>key.includes(term))).map(r=>r.item)
 })).filter(result=>result.items.length);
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
