import {openLid} from './layout-model-parts.mjs?v=74993db94ac412264eb6';
import {getDesktopPrinter,createDesktopPrinter,createToolheadLeads} from './layout-desktop-printers.mjs?v=c95fc01e5ed2850c393c';
import {createBambuModel} from './layout-bambu.mjs?v=fdc8e8ef5f7a40a8f1b8';
import {createDryerModel} from './layout-dryers.mjs?v=d906ce3c3c16122e0548';
import {createBiquVaultCache,getBiquVault} from './layout-biqu-vault.mjs?v=81d1f88f5c62c6b9902e';
import {POPSTATION_STANDARD_FEET,createPopStationFootGeometry,addPopStationFootPads} from './layout-popstation-feet.mjs?v=1aa06f6a006f30cac556';
import {createOpeningInteraction,defaultOpeningDraft} from './layout-opening-interaction.mjs?v=c8772e0daf0260148e86';
import {createOpeningHandles} from './layout-opening-handles.mjs?v=51cfd40ea1f9a7739c30';
import {wallFrame,openingFrame} from './layout-openings.mjs?v=d9067043b36a340dd901';
import * as THREE from '../viewer/vendor-r180/three.module.js';
import {OrbitControls} from '../viewer/vendor-r180/OrbitControls.js';
import {RoomEnvironment} from '../viewer/vendor-r180/RoomEnvironment.js';
import {deriveScene,lidClearance} from './layout-state.mjs?v=2e866a959c6a9496e061';
import {createLayoutSurfaces, resolveSurfaceAppearance, wallSurfaceGeometry} from './layout-surfaces.mjs?v=232fce649e3361b51e21';
import {printerSilhouetteParts,printerSilhouetteSourceRoles} from './layout-printer-shapes.mjs?v=4adf27024bf2cf7f0295';
import {createPrinterPreviewMeshCache} from './layout-printer-preview-mesh.mjs?v=c93cbd2c12e6d0b6c61a';
import {planGaps} from './layout-gaps.mjs?v=d9f0ff06b32691b3686b';
import {drawPlanMeasurements} from './layout-plan-measurements.mjs?v=9d5d3d9eba8d248aa444';
import {groupInfo, groupingForEntity} from './layout-groups.mjs?v=0a2f13ff80cc207545b0';
import {groupLabel} from './layout-group-labels.mjs?v=1ff84a0cf5540fd3184b';
import {getLayoutEquipment,resolveLayoutEquipment} from './layout-equipment.mjs?v=1a44b9490add3138ce6b';
import {createStationCache,getStation} from './layout-stations.mjs?v=335a844135abf6961846';
import {createWhalenRackCache,getWhalenRack} from './layout-whalen-racks.mjs?v=6b81acfba415a2ff19c5';
import {createEquipmentMeshCache} from './layout-equipment-mesh.mjs?v=c63f25577f494294ee53';
import {createLayoutOpeningRenderer,drawOpeningPlan,openingPlanPrimitives} from './layout-opening-renderer.mjs?v=8d0b4b0cea236f382463';
import {pickPlanOpening} from './layout-opening-picking.mjs?v=71801d6020368f88a44d';

const MM = .001;
const disposableMaterial = new THREE.MeshBasicMaterial({visible:false});
function materials(mesh) { return Array.isArray(mesh.material) ? mesh.material : [mesh.material]; }
function disposeTree(root) {
  const geometries=new Set(), mats=new Set(), textures=new Set();
  root.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry)geometries.add(o.geometry);for(const m of o.material?materials(o):[]){if(m===disposableMaterial)continue;mats.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}});
  for(const g of geometries)g.dispose();for(const t of textures)t.dispose();for(const m of mats)m.dispose();
}
function visibleMaterial(m) { return m && m.visible!==false && m.opacity!==0; }
function geometryBytes(g) { const a=new Set(Object.values(g.attributes).map(v=>v.array));if(g.index)a.add(g.index.array);return [...a].reduce((n,v)=>n+v.byteLength,0); }
function aborted(signal) { if(signal?.aborted)throw new DOMException('Cancelled','AbortError'); }
const tick=()=>new Promise(resolve=>requestAnimationFrame(resolve));

// These are placement symbols, not additional CAD or hardware. Existing source
// bounds stay intact; cues are kept inside the catalog's measured envelope.
function printerPreviewParts(row) {
  const d=row.dimensionsMm||{width:row.widthMm,depth:row.depthMm,height:row.heightMm};
  const [w,h,z]=[d.width,d.height,d.depth].map(v=>v*.001);
  if(![w,h,z].every(v=>Number.isFinite(v)&&v>0))throw Error('Invalid printer preview dimensions');
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const style=['ender3','switchwire','sboom','elegoo_neptune3','lh_stinger'].includes(row.family)?'moving-bed':
    ['vminion','tictac','aether','snakeoil_3s'].includes(row.family)?'cantilever':
    row.family==='positron'?'inverted':'box-frame';
  const original=row.proxy?.parts||[];
  if(!Array.isArray(original)||original.length>128||original.some(p=>
    !Array.isArray(p.sizeM)||p.sizeM.length!==3||!p.sizeM.every(v=>Number.isFinite(v)&&v>0)||
    !Array.isArray(p.centerM)||p.centerM.length!==3||!p.centerM.every(Number.isFinite)))throw Error('Invalid printer preview parts');
  const parts=original.length?[...original]:[{wireframe:true,sizeM:[w,h,z],centerM:[0,h/2,0],color:'#718096'}];
  if(row.proxy?.appendGenericPrinterCues===false)return {style:'exterior',parts,simplePreview:true};
  const detail=printerSilhouetteParts(row),sourceRoles=printerSilhouetteSourceRoles(row);
  parts.push(...detail);
  const solids=parts.filter(p=>!p.wireframe).map(p=>({...p,proxyRole:sourceRoles[p.sourcePartKey]??p.proxyRole})),has=role=>solids.some(p=>p.proxyRole===role);
  const frame=solids.filter(p=>!['bed','head','panel','spool','display','motor'].includes(p.proxyRole)&&Math.max(...p.sizeM)>Math.min(w,h,z)*.3&&p.sizeM.toSorted((a,b)=>b-a)[0]>=p.sizeM.toSorted((a,b)=>b-a)[1]*2);
  const span=(axis,extent)=>{
    const lo=frame.length?Math.min(...frame.map(p=>p.centerM[axis]-p.sizeM[axis]/2)):-extent*.4;
    const hi=frame.length?Math.max(...frame.map(p=>p.centerM[axis]+p.sizeM[axis]/2)):extent*.4;
    const size=Math.min(extent,Math.max(hi-lo,extent*.72));
    return [clamp((lo+hi)/2,-(extent-size)/2,(extent-size)/2),size];
  };
  const [cx,bw]=span(0,w),[cz,bz]=span(2,z),foot=Math.min(w,z,h)*.035;
  const lower=frame.length?Math.min(...frame.map(p=>p.centerM[1]-p.sizeM[1]/2)):0;
  const baseTop=clamp(Math.max(lower,h*.12),foot*2,h*.2);
  const add=(role,size,center,color)=>{
    parts.push({sizeM:size,centerM:center,color,previewCue:true,proxyRole:role});
  };
  const fw=Math.min(bw*.09,.04),fd=Math.min(bz*.09,.04);
  for(const x of [-1,1])for(const q of [-1,1])
    add('contact-foot',[fw,foot,fd],[cx+x*(bw-fw)/2,foot/2,cz+q*(bz-fd)/2],'#253640');
  if(!has('base'))add('base-cue',[bw,baseTop-foot,bz],[cx,(baseTop+foot)/2,cz],'#363f43');
  if(!has('bed')){
    const bh=Math.min(h*.016,.008),by=Math.max(baseTop+bh*2,h*(style==='inverted'?.75:.27));
    const zw=bz*.68,xw=bw*.68,bzCenter=clamp(cz+(style==='moving-bed'?bz*.1:0),-(z-zw)/2,(z-zw)/2);
    add('bed-cue',[xw,bh,zw],[cx,by,bzCenter],'#c9b778');
    const rise=by-bh/2-baseTop,thick=Math.min(bw,bz)*.045;
    for(const side of [-1,1])add('bed-support-cue',[thick,rise,thick],
      [cx+side*xw*.35,baseTop+rise/2,bzCenter-zw*.3],'#718794');
  }
  const topFrame=frame.length?Math.max(...frame.map(p=>p.centerM[1]+p.sizeM[1]/2)):h;
  const sourceHeads=solids.filter(p=>p.proxyRole==='head');
  const headTop=sourceHeads.length?Math.max(...sourceHeads.map(p=>p.centerM[1]+p.sizeM[1]/2)):null;
  const crossbars=frame.filter(p=>p.sizeM[0]>bw*.45&&p.sizeM[0]>3*Math.max(p.sizeM[1],p.sizeM[2])&&p.centerM[1]>baseTop+.015&&p.centerM[1]<topFrame*.85);
  const gantries=solids.filter(p=>p.proxyRole==='gantry');
  const existing=(gantries.length?gantries:crossbars).sort((a,b)=>headTop===null?b.centerM[1]-a.centerM[1]:Math.abs(a.centerM[1]-headTop)-Math.abs(b.centerM[1]-headTop))[0];
  const gy=existing?.centerM[1]??headTop??h*(style==='inverted'?.3:.72),gz=existing?.centerM[2]??cz;
  if(!has('gantry')&&!crossbars.length)add('gantry-cue',[bw*.78,h*.035,bz*.07],[cx,gy,gz],'#647981');
  // On the stock Tridents the low crossbars (1038/1039) support the bed.
  // Cues below follow the normalized default front view, rounded to mm.
  // Use the source profile guard above; do not apply these to kit variants.
  const stock=/^voron_trident_(250|300|350)$/.exec(row.id);
  if(stock&&detail.length&&has('bed')&&!has('head')){
    const n=Number(stock[1]),q=n/2,red='#da2336',ink='#22262b',light='#adb5bf';
    const cue=(role,color,x,y,z,w,h,d,opacity=1)=>{
      add(role,[w/1000,h/1000,d/1000],[x/1000,y/1000,z/1000],color);
      if(opacity<1)parts.at(-1).opacity=opacity;
    };
    // Gantry 390/391/446/523 and SB Revo front 6, separate from the bed.
    cue('gantry',ink,-42.7,441,6.4,n+80,20,20);
    cue('rail',light,-42.7,441,20.4,n+50,12,8);
    cue('carriage',ink,-42.7,455,45,54,89,42);
    cue('bracket',ink,-42.7,493,99,43,21,3);
    cue('base',ink,-42.7,375,65.6,n+3,16,n+6);
    cue('gantry',ink,-42.7,441,-q-44,n-10,20,20);
    cue('head-cue',red,-42.7,456,82,65,126,32);
    cue('display',ink,-42.7,47,q+93,117,68,19);
    cue('panel',ink,-42.7,331,-q-62,n+133,473,3);
    cue('panel','#b3d5df',-42.7,585.5,22.4,n+133,3,n+133,.14);
    cue('rail',light,-43,214,-q-16,8,333,8);
    for(const side of [-1,1]){
      const x=-42.7+side*(q+70);
      cue('panel','#b3d5df',x+side*14.5,331,22.4,3,473,n+133,.14);
      cue('gantry',ink,x,441,22.4,20,20,n+120);
      cue('rail',light,x,428,22,9,6.5,n+50);
      cue('rail',light,x-side*32,214.5,q+56.4,8,333,8);
      cue('bracket',red,x-side*18,358,q+61,57,4,41);
      cue('bracket',red,x-side*26,102.5,q+66,70,3,70);
      cue('bracket',red,x-side*19,441,q+96,16,56,9);
      cue('bracket',red,x-side*49,458,-q-35,43,8,42);
      cue('motor',ink,x-side*49,432,-q-35,43,44,42);
      cue('bracket',ink,x-side*28,441,-q-35,48,26,47);
      cue('bracket',ink,x-side*18,441,8,48,35,47);
      cue('bracket',ink,x-side*14,441,q+75,32,40,35);
      cue('bracket',ink,x-side*18,366,q+61,51,16,36);
      cue('base',ink,x,48,22,20,66,120);
      for(const end of [-1,1])cue('bracket',ink,x-side*6,48,22.4+end*(q+66),28,68,28);
      for(const h of [134,331,530])cue('bracket',ink,x-side*4,h,q+107,25,33,8);
    }
  }else if(!has('head')){
    const hh=h*.075,hw=bw*.12,hd=bz*.14;
    add('head-cue',[hw,hh,hd],[clamp(existing?.centerM[0]??cx,-(w-hw)/2,(w-hw)/2),
      clamp(gy-hh/2,hh/2,h-hh/2),clamp(gz+bz*.035,-(z-hd)/2,(z-hd)/2)],'#2d9b9b');
  }
  // Thin planning surfaces retain an open view of the machine. Their extents
  // come from the existing frame envelope; these are not replacement CAD.
  const enclosed=['v24','trident','micron','v0','vcore4','snakeoil_xy','vzbot','doomcube','satsuma','remorph','annex_k1','annex_k2','annex_k3','virtu','switchwire','crossant'].includes(row.family);
  if(enclosed&&!has('panel')){
    const top=frame.length?Math.min(h,Math.max(...frame.map(p=>p.centerM[1]+p.sizeM[1]/2))):h*.94;
    const bottom=Math.max(baseTop,foot),ph=top-bottom,thick=Math.min(.0025,bw*.015,bz*.015);
    const glass=(size,center)=>{add('panel-cue',size,center,'#779394');parts.at(-1).opacity=.16;};
    if(ph>h*.2){
      glass([thick,ph,bz*.9],[cx-(bw-thick)/2,bottom+ph/2,cz]);
      glass([thick,ph,bz*.9],[cx+(bw-thick)/2,bottom+ph/2,cz]);
      add('rear-panel-cue',[bw*.91,ph,thick],[cx,bottom+ph/2,cz-(bz-thick)/2],'#424c50');
    }
  }
  if((row.id==='voron_v02r1_120'||row.id==='voron_v02_120')&&detail.length){
    // Bridge the upper cover corners and show the contrasting lower skirt.
    for(const s of [-1,1]){
      for(const t of [-1,1]){
        add('bracket',[.015,.09,.015],[s*.107,.331,.032+t*.107],'#24272c');
        add('bracket',[.019,.015,.019],[s*.107,.289,.032+t*.107],'#cd1c30');
        add('bracket',[.016,.033,.016],[s*.107,.266,.032+t*.107],'#25282d');
        add('bracket',[.017,.045,.022],[s*.107,.031,.032+t*.107],'#1c1f24');
      }
      add('base',[.062,.035,.012],[s*.073,.031,.139],'#24272c');
    }
  }
  // Only matched source profiles get these planning cues. Keep kit, CNC
  // and custom configurations on their own registered silhouettes.
  const flying=/^voron_v24_(250|300|350)_printed$/.exec(row.id);
  const mini=/^voron_v02(r1)?_120$/.test(row.id),sw=row.id==='voron_switchwire_250';
  if(detail.length&&(stock||flying||mini||sw)){
    const head=parts.find(p=>p.proxyRole==='head'||p.proxyRole==='head-cue');
    const bed=parts.find(p=>p.proxyRole==='bed'),lcd=parts.find(p=>p.proxyRole==='display');
    if(head&&bed&&lcd){
      const red='#cc1426',ink='#1b1c21',steel='#87909a';
      const put=(color,x,y,z,a,b,c,role='bracket')=>add(role,[a/1000,b/1000,c/1000],[x/1000,y/1000,z/1000],color);
      const dims=p=>p.centerM.concat(p.sizeM).map(v=>v*1000);
      const [x,y,t,a,b,c]=dims(head),[u,v,r,w1,h1,d1]=dims(bed);
      const [sx,sy,sz,sw1,sh,sd]=dims(lcd),sides=[-1,1];
      head.profile=mini?'mini':'sb';bed.profile='sheet';
      lcd.profile='control';

      // Recessed nozzle, carriage and the plate edge are local to each
      // default carriage position, not the centre of the room footprint.
      const tip=Math.max(v+h1/2+.5,y-b/2-5),back=t-c/2;
      put('#bc874a',x,tip+3,t-4,6,6,6);parts.at(-1).shape='cylinder';
      put(steel,x,(tip+6+y-b/2+12)/2,t-4,12,y-b/2+6-tip,12);
      if(!stock)put(ink,x,y+2,back-(mini?4:23),a*.82,b*.69,mini?8:46);
      // Arch above the carriage, below the lid and inside the measured back.
      const q=Number((stock||flying)?.[1]??0)/2;
      const ceiling=sw?490:mini?365:stock?575:2*q+238;
      const rearZ=sw?-282:mini?-85:stock?-q-62:-q-42;
      const start=y+b/2-5,span=mini?39:92;
      for(const [dx,radius,profile,color]of [[-10,3,'loom',ink],[7,1.8,'feed','#dce0db']]){
        const rise=ceiling-start+(profile==='loom'?-11:0);
        put(color,x+dx+span/2,start+rise/2,(t+rearZ)/2,span+radius*2,rise+radius*2,t-rearZ+radius*2);
        parts.at(-1).profile=profile;
      }
      put(ink,x,y+b/2-1,t,31,7,15);
      put(ink,x+span,start+(ceiling-start)*.39-2,rearZ+4,32,19,10);
      const dial=Math.min(8,z*500-sz-sd/2);
      for(const [diameter,thickness,offset,col] of [[.45,dial*.56,0,ink],[.37,dial*.44,dial*.56,steel]]){
        put(col,sx+sw1*.295,sy,sz+sd/2+offset+thickness/2,sh*diameter,sh*diameter,thickness);
        Object.assign(parts.at(-1),{shape:'cylinder',axis:'z'});
      }
      const bezel=sw?'#69aa37':mini?ink:red;
      for(const s of sides){
        put(bezel,sx+s*(sw1/2+3),sy,sz+sd/2-4,6,sh+8,13);
        put(bezel,sx,sy+s*(sh/2+2),sz+sd/2-4,sw1,4,13);
      }
      put(ink,u,v-h1/2-2,r,w1-6,4,d1-6);
      for(const s of sides){
        put(steel,u+s*w1*.36,v-1,r+d1/2+3,mini?10:18,1,7);
        if(!mini)put(ink,x+s*31,y-4,t-8,9,40,16);
      }
      if(mini){
        put(steel,0,265,40,166,9,7);
        put(ink,76,238,-121,18,21,95);
        put(ink,76,238,-169,27,26,6);
        put(ink,0,337,-76,210,67,2,'panel');parts.at(-1).opacity=.16;
        put(ink,0,148,-14,8,164,8);
        put(ink,-109,169,152,13,45,10);
        for(const s of sides){
          put(ink,108,175+s*83,147,20,23,12);
          put(steel,s*34,148,-12,8,161,6);
          put(ink,s*34,186,-10,21,43,19);
          put(ink,s*108,288,30,20,16,26);
          put(ink,s*108,60,30,20,20,26);
          put(ink,s*85,264,32,28,34,43);
          put(red,s*82,280,-59,34,6,32);
          put(ink,s*93,264,117,16,33,32);
          put(red,s*96,275,116,18,5,33);
          put(steel,s*108,254,32,7,6,157);
          put(ink,s*116,335,32,2,71,212,'panel');parts.at(-1).opacity=.16;
          for(const e of sides){
            put(ink,s*108,371,32+e*106,23,20,23);
            put(red,s*106,7,32+e*108,22,5,23);
          }
        }
      }else if(sw){
        put(steel,0,180,-56,288,12,8);
        put(ink,0,112,-15,226,14,211);
        put(ink,0,575,-104,16,134,24);
        put(ink,0,649,-104,26,24,132);parts.at(-1).shape='cylinder';parts.at(-1).axis='z';
        put(ink,0,649,-37,29,29,4);parts.at(-1).shape='cylinder';parts.at(-1).axis='z';
        for(const s of sides){
          put(steel,s*165,282,-85,12,352,8);
          put(ink,s*157,180,-78,44,52,50);
          put(ink,s*56,508,236,85,10,12);
          put(ink,s*16,279,242,12,68,15);
          put(ink,s*161,110,-276,36,70,21);
          put(red,s*160,182,-51,25,32,4);
          put(ink,s*180,293,111,3,426,250,'panel');parts.at(-1).opacity=.16;
          put(ink,s*90,293,236,178,426,3,'panel');parts.at(-1).opacity=.16;
          for(const h of [138,446])put(ink,s*168,h,238,24,40,13);
        }
      }else{
        const front=q+(stock?104:122),top=stock?571:2*q+255;
        put(ink,x,top,front,54,13,8);
        if(flying){
          const rear=-z*500,anchor=-q-40;
          put(ink,q-8,top-62,(rear+5+anchor)/2,20,18,anchor-rear-5);
          put(ink,q-8,top-62,rear+2.5,27,27,5);
        }
        for(const s of sides){
          put(ink,x+s*11,top-13,front,12,16,8);
          const px=x+s*(q+70);
          const zc=stock?22:40;
          for(const e of sides){
            put(red,px+s*10,49,zc+e*29,4,49,49,'side-fan');
            put(ink,px+s*10,top,zc+e*(q-8),8,24,31);
            put(ink,px+s*10,96,zc+e*(q-8),8,24,31);
          }
          put(red,px-s*19,51,front-3,27,30,6,'side-fan');
          if(!flying)continue;
          put(steel,s*(q/2+16),221,38,q+26,12,7);
          put(ink,px-s*8,51,front-12,42,65,19);
          put(ink,px,52,40,20,64,122,'base');
          put(steel,px-s*13,231,40,7,8,2*q+39);
          put(ink,px-s*31,222,26,42,40,44);
          put(red,px-s*32,244,26,41,5,44);
          put(red,px-s*43,231,-q-15,44,9,45);
          for(const e of sides){
            const pz=40+e*(q+70);
            put(steel,px-s*14,(top+95)/2,pz,8,top-130,12);
            put(ink,px-s*23,(top+95)/2,pz,8,top-137,4);
            put(ink,px-s*10,top-12,pz-e*8,39,37,37);
            put(ink,px-s*12,221,pz-e*12,43,53,42);
            put(red,px-s*14,246,pz-e*13,45,7,42);
          }
          for(const h of [138,top-17,(top+95)/2])put(ink,px-s*5,h,front,27,30,12);
        }
      }
      for(const p of parts.slice(original.length)){
        if(p.opacity<1)p.profile='window';
        if(p!==head&&p.proxyRole==='head')p.profile='duct';
        if(p.proxyRole==='base'||p.proxyRole==='base-cue')p.profile='grille';
        if(p.proxyRole==='bracket'&&p.sizeM[2]<.019&&p.sizeM[1]>.018&&p.centerM[2]>z*.39)p.profile='hinge';
      }
    }
  }
  if(parts.length>128)throw Error('Printer preview part budget exceeded');
  return {style,parts,sourceRoles,simplePreview:true};
}

export function createLayoutRenderer({container,catalog,catalogName,t=key=>key,onSelect=()=>{},onDuplicate=()=>{},onGapEdit=null,onOpeningSelect=()=>{},onOpeningCommit=()=>{},onOpeningToolChange=()=>{},onPick=()=>{},onMove=()=>{},constrainMove=({x,z})=>({x,z}),onRotate=()=>{},constrainRotate=({yawDeg})=>({yawDeg}),onPlacementMove=()=>null,onPlacementCommit=()=>{},onError=()=>{},onViewChange=()=>{}}) {
  let openingInteraction=null,openingSelection=null;
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=.85;renderer.outputColorSpace=THREE.SRGBColorSpace;
  const canvas=renderer.domElement;canvas.tabIndex=0;canvas.setAttribute('aria-label',t('sceneLabel'));canvas.setAttribute('data-layout-i18n-aria-label','layout.sceneLabel');container.append(canvas);
  const measurementsCanvas=document.createElement('canvas');measurementsCanvas.className='layout-plan-measurements';measurementsCanvas.setAttribute('aria-hidden','true');measurementsCanvas.hidden=true;container.append(measurementsCanvas);
  const unitLabels=document.createElement('div');unitLabels.className='layout-unit-labels';container.append(unitLabels);
  const unitMarkers=new Map();
  const marquee=document.createElement('div');marquee.className='layout-selection-marquee';marquee.hidden=true;marquee.setAttribute('aria-hidden','true');container.append(marquee);
  let pickedRoots=[];
  const objectTools=document.createElement('div');objectTools.className='layout-object-tools';objectTools.hidden=true;objectTools.setAttribute('role','group');objectTools.setAttribute('data-layout-i18n-aria-label','layout.rotationControls');container.append(objectTools);
  const selectedSummary=document.createElement('div');selectedSummary.className='layout-selected-summary';
  const selectedName=document.createElement('strong'),selectedSize=document.createElement('span');selectedSummary.append(selectedName,selectedSize);objectTools.append(selectedSummary);
  const toolListeners=[];
  const listen=(element,type,handler)=>{element.addEventListener(type,handler);toolListeners.push([element,type,handler]);};
  const openingHandles=createOpeningHandles({container,t,onDown:event=>openingEvent(event,'down'),onResizeKey:(edge,delta)=>!disposed&&!exporting&&!placing&&!drag&&openingInteraction.resizeBy(edge,delta)});
  function rotateButton(name,path,attribute='data-layout-rotation'){
    const b=document.createElement('button');b.type='button';b.setAttribute(attribute,name);
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
    const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',path);svg.append(p);b.append(svg);objectTools.append(b);return b;
  }
  const rotateLeft=rotateButton('left','M3 10V4m0 0h6M3 4l4 4a8 8 0 1 1-1 9');
  const rotateHandle=rotateButton('handle','M4 8a8 8 0 0 1 14-2l3 3m0 0V3m0 6h-6M20 16a8 8 0 0 1-14 2l-3-3m0 0v6m0-6h6');rotateHandle.className='layout-rotation-handle';
  const rotationValue=document.createElement('output');rotationValue.setAttribute('aria-hidden','true');rotateHandle.append(rotationValue);
  const rotateRight=rotateButton('right','M21 10V4m0 0h-6m6 0-4 4a8 8 0 1 0 1 9');
  const focusButton=rotateButton('focus-selected','M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6M9 12h6m-3-3v6','data-layout-action');
  // On phones move in world X/Z in the same orientation as the plan.
  // Use the editor's normal world move so supports, groups and undo stay intact.
  const readout=container.ownerDocument?.querySelector?.('.layout-position-readout');
  const cameraButton=container.ownerDocument?.querySelector?.('#layout-camera-only');
  const dockedTools=container.ownerDocument?.defaultView?.matchMedia?.('(pointer: coarse), (max-width: 680px), (max-height: 500px)');
  const duplicate=rotateButton('duplicate','M8 8h13v13H8ZM4 16H3V3h13v1','data-layout-action');
  listen(duplicate,'click',()=>{
    if(!disposed&&!drag&&!exporting&&!placing&&!pickedRoots.length&&selectedId)onDuplicate(selectedId);
  });
  const precision=rotateButton('precision','M12 2v20M2 12h20M8 6l4-4 4 4M8 18l4 4 4-4M6 8l-4 4 4 4M18 8l4 4-4 4','data-layout-action');
  const leave=rotateButton('deselect','M6 6l12 12M6 18 18 6','data-layout-action');
  const precisionLabel=document.createElement('span');precision.append(precisionLabel);
  const step=document.createElement('button');step.type='button';step.className='layout-precision-step';
  const distances=[1,10,100];let spacing=10,fineId=null,returnView=null,cameraOnly=false;
  const stepPicker=document.createElement('div');stepPicker.className='layout-step-picker';
  const stepButtons=distances.map(mm=>{
    const b=document.createElement('button');b.type='button';b.textContent=String(mm);
    b.setAttribute('data-layout-step',mm);
    listen(b,'click',()=>{if(!drag&&fineId){spacing=mm;showStep();}});
    stepPicker.append(b);
    return b;
  });
  const unit=document.createElement('span');unit.textContent='mm';stepPicker.append(unit);objectTools.append(stepPicker);
  function showStep(){
    for(const [i,b] of stepButtons.entries()){
      b.setAttribute('aria-label',t('layout.touch.distance')+' '+distances[i]+' mm');
      b.setAttribute('aria-pressed',String(distances[i]===spacing));
    }
    if(step.textContent!==spacing+' mm')step.textContent=spacing+' mm';
    step.setAttribute('aria-label',t('layout.touch.distance')+' '+step.textContent);
  }
  showStep();objectTools.append(step);
  listen(step,'click',()=>{if(drag)return;spacing=distances[(distances.indexOf(spacing)+1)%distances.length];showStep();});
  // A press previews a single drag transaction. Only its release writes history.
  const padHint=document.createElement('span');
  padHint.className='layout-pad-hint';objectTools.append(padHint);
  function startPad(event,button,x,z){
    if(disposed||exporting||placing||drag||!isPlan()||!fineId||selectedId!==fineId||pickedRoots.length||
      button.disabled||event.isPrimary===false||event.button!==0)return;
    const e=entityInfo(fineId);if(!e)return;
    const originMm={x:e.xMm,z:e.zMm};
    const d={...snapshotPose(e.id),kind:'object',pad:true,pointerId:event.pointerId,captureTarget:button,
      originMm,accepted:{...originMm},followers:followers(e.id),moved:false,ticks:0,
      cameraStart:camera.position.clone(),targetStart:controls.target.clone()};
    drag=d;
    button.setPointerCapture(event.pointerId);button.dataset.held='true';
    enableControls();
    const tick=()=>{
      if(drag!==d)return;
      if(disposed||exporting||placing||fineId!==d.id||!isPlan()||button.disabled){cancel();return;}
      d.ticks++;
      const next={id:d.id,x:d.accepted.x+x*spacing,z:d.accepted.z+z*spacing};
      let result;
      try{result=constrainMove(next,{previous:{...d.accepted},origin:{...originMm},precision:true});}
      catch(error){cancel();onError(error);return;}
      if(drag!==d)return;
      if(!result||result.boundaryLimited||!Number.isFinite(result.x)||!Number.isFinite(result.z)||
        (result.x===d.accepted.x&&result.z===d.accepted.z)){
        objectTools.dataset.boundaryLimited='true';draw();
        return;
      }
      d.moved=true;
      d.accepted={x:result.x,z:result.z};
      previewObjectMove(objects.get(d.id),d.accepted);
      followFootprint();
      d.timer=setTimeout(tick,d.ticks<4?150:90);
    };
    d.timer=setTimeout(tick,310);
  }
  function stopPad(d,rollback){
    clearTimeout(d.timer);delete d.captureTarget.dataset.held;
    delete objectTools.dataset.boundaryLimited;
    if(rollback){
      planCamera.position.copy(d.cameraStart);
      planControls.target.copy(d.targetStart);
      planControls.update();
    }
    if(d.captureTarget.hasPointerCapture(d.pointerId))d.captureTarget.releasePointerCapture(d.pointerId);
  }
  const nudgeButtons=[];
  for(const [key,x,z,path] of [
    ['left',-1,0,'M20 12H4m7-7-7 7 7 7'],['up',0,-1,'M12 20V4m-7 7 7-7 7 7'],
    ['down',0,1,'M12 4v16m-7-7 7 7 7-7'],['right',1,0,'M4 12h16m-7-7 7 7-7 7']
  ]){
    const b=rotateButton(key,path,'data-layout-nudge');
    nudgeButtons.push([b,'layout.touch.'+key]);
    let held=false;
    listen(b,'pointerdown',event=>{held=false;startPad(event,b,x,z);});
    listen(b,'pointerup',event=>{
      if(drag?.captureTarget!==b||drag.pointerId!==event.pointerId)return;
      held=drag.ticks>0;
      up(event);
    });
    listen(b,'pointermove',event=>{
      if(drag?.captureTarget!==b||drag.pointerId!==event.pointerId)return;
      const r=b.getBoundingClientRect();
      if(event.clientX<r.left-30||event.clientX>r.right+30||event.clientY<r.top-30||event.clientY>r.bottom+30)cancel(event);
    });
    listen(b,'lostpointercapture',cancel);listen(b,'pointercancel',cancel);
    listen(b,'contextmenu',event=>event.preventDefault());
    listen(b,'click',event=>{
      if(held&&event.detail){held=false;return;}
      if(disposed||exporting||placing||drag||!isPlan()||!fineId||selectedId!==fineId||pickedRoots.length||b.disabled)return;
      const e=entityInfo(fineId);
      if(!e)return;
      onMove({id:e.id,x:e.xMm+x*spacing,z:e.zMm+z*spacing});
    });
  }
  function setCameraOnly(value){
    cameraOnly=value;cameraButton?.setAttribute('aria-pressed',String(value));
  }
  if(cameraButton)listen(cameraButton,'click',()=>{
    if(disposed||drag||exporting||placing||openingInteraction?.active)return;
    setCameraOnly(!cameraOnly);
  });
  listen(precision,'click',()=>{
    if(disposed||drag||exporting||placing||pickedRoots.length||!selectedId||precision.disabled)return;
    if(fineId){
      fineId=null;
      if(returnView)view(returnView,true);
    }else{
      fineId=selectedId;returnView=isPlan()?null:viewMode;
      if(returnView){view('top');focusSelected();}
    }
    updateObjectTools();
  });
  listen(leave,'click',()=>{if(!disposed&&!drag&&!exporting&&!placing)onSelect(null);});
  const scene=new THREE.Scene();scene.background=new THREE.Color('#e6eaf2');
  const planCamera=new THREE.OrthographicCamera(-2,2,2,-2,.01,1000);planCamera.up.set(0,0,-1);
  const planControls=new OrbitControls(planCamera,canvas);planControls.enabled=false;planControls.enableRotate=false;planControls.enableDamping=false;planControls.screenSpacePanning=true;planControls.minZoom=.05;planControls.maxZoom=10000;
  planControls.mouseButtons={LEFT:THREE.MOUSE.PAN,MIDDLE:THREE.MOUSE.DOLLY,RIGHT:THREE.MOUSE.PAN};
  const perspectiveCamera=new THREE.PerspectiveCamera(38,1,.01,10000);
  const perspectiveControls=new OrbitControls(perspectiveCamera,canvas);perspectiveControls.enableDamping=false;perspectiveControls.maxPolarAngle=Math.PI*.495;perspectiveControls.minDistance=.15;perspectiveControls.maxDistance=10000;
  perspectiveControls.mouseButtons={LEFT:THREE.MOUSE.ROTATE,MIDDLE:THREE.MOUSE.PAN,RIGHT:THREE.MOUSE.ROTATE};
  let camera=perspectiveCamera,controls=perspectiveControls;
  const pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment(),environment=pmrem.fromScene(room,.04);room.dispose();pmrem.dispose();scene.environment=environment.texture;scene.environmentIntensity=.44;
  const hemi=new THREE.HemisphereLight(0xe4edff,0x9c8776,.62);scene.add(hemi);
  const keyLight=new THREE.DirectionalLight(0xfff3df,2.05),fillLight=new THREE.DirectionalLight(0xc5d8ff,.78);
  keyLight.position.set(3,6,4);fillLight.position.set(-4,3,-2);keyLight.castShadow=true;
  keyLight.shadow.mapSize.set(1024,1024);keyLight.shadow.bias=-.00015;keyLight.shadow.normalBias=.002;keyLight.shadow.radius=3;
  scene.add(keyLight,keyLight.target,fillLight);
  const content=new THREE.Group(),furnitureGroup=new THREE.Group(),printersGroup=new THREE.Group(),roomGroup=new THREE.Group(),contactGroup=new THREE.Group();
  content.add(roomGroup,furnitureGroup,printersGroup,contactGroup);scene.add(content);
  const planGroup=new THREE.Group(),planObjects=new Map();planGroup.visible=false;scene.add(planGroup);
  const grid=new THREE.LineSegments(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0x8b9da8,transparent:true,opacity:.35,depthWrite:false}));grid.position.y=.0002;scene.add(grid);
  grid.userData.layoutGrid=true;
  const selectionBox=new THREE.Box3Helper(new THREE.Box3(),0x315eff);selectionBox.visible=false;scene.add(selectionBox);
  const planSelection=new THREE.LineLoop(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({color:0x315eff,depthTest:false,depthWrite:false}));planSelection.visible=false;planSelection.renderOrder=30;scene.add(planSelection);
  const pickedMaterial=new THREE.LineBasicMaterial({color:0x2997ad,depthTest:false,depthWrite:false});
  const pickedSolid=new THREE.LineSegments(new THREE.BufferGeometry(),pickedMaterial),pickedPlan=new THREE.LineSegments(new THREE.BufferGeometry(),pickedMaterial);
  pickedSolid.userData.layoutPicked=true;pickedPlan.userData.layoutPicked=true;pickedPlan.renderOrder=pickedSolid.renderOrder=31;scene.add(pickedSolid,pickedPlan);
  const boxGeometry=new THREE.BoxGeometry(1,1,1),wireGeometry=new THREE.EdgesGeometry(boxGeometry),wireMaterial=new THREE.LineBasicMaterial({color:0x4d7186,transparent:true,opacity:.75}),palette=new Map(),objects=new Map(),raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
  const cylinderGeometry=new THREE.CylinderGeometry(.5,.5,1,24);
  const equipmentTubeGeometries=new Map();
  const equipmentMeshCache=createEquipmentMeshCache(THREE);
  const stationCache=createStationCache(THREE),whalenRackCache=createWhalenRackCache(THREE),biquVaultCache=createBiquVaultCache(THREE);
  let popStationFootGeometry,popStationFootMaterial;
  const printerMaterial=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.52,metalness:.12});
  const printerGlassMaterial=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.38,metalness:.03,transparent:true,opacity:.18,depthWrite:false});
  const printerMeshCache=createPrinterPreviewMeshCache(THREE,printerMaterial,printerGlassMaterial),printerPreviews=new Map();
  const placementGroup=new THREE.Group(),placementBody=new THREE.Group();placementGroup.userData.layoutPlacementPreview=true;placementGroup.add(placementBody);scene.add(placementGroup);placementGroup.visible=false;
  const ghostMaterial=new THREE.MeshBasicMaterial({color:0x21a795,transparent:true,opacity:.4,depthWrite:false});
  const ghostLineMaterial=new THREE.LineBasicMaterial({color:0x21a795,transparent:true,opacity:.95,depthTest:false,depthWrite:false});
  const ghostOutline=new THREE.LineSegments(wireGeometry,ghostLineMaterial);placementBody.add(ghostOutline);
  const ghostFootprint=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({color:0x21a795,transparent:true,opacity:.2,depthWrite:false,side:THREE.DoubleSide}));ghostFootprint.rotation.x=-Math.PI/2;ghostFootprint.position.y=.002;placementGroup.add(ghostFootprint);
  const placementGuides=new THREE.LineSegments(new THREE.BufferGeometry(),ghostLineMaterial);placementGuides.renderOrder=40;scene.add(placementGuides);placementGuides.visible=false;
  let placing=null,placementEvent=null,placementProposal=null,placementFrame=0,placementBounds=null,placementEquipmentVariant=null;
  const groupEntities=new Map();
  raycaster.params.Line.threshold=.01;
  let current,derived,selectedId=null,viewMode='perspective',planHalfHeight=2,perspectiveReady=false,planReady=false,drag=null,disposed=false,resourcesDisposed=false,exporting=false,exportAbort=null,frame=0,lastWidth=0,lastHeight=0,wallsVisible=true,measurementsVisible=false,darkTheme=false;
  const surfaces=createLayoutSurfaces({anisotropy:Math.min(4,renderer.capabilities.getMaxAnisotropy?.()||1)});
  const openingRenderer=createLayoutOpeningRenderer({surfaces});
  const planFloorMaterial=new THREE.MeshStandardMaterial({color:'#d9dfe1',roughness:.94,side:THREE.DoubleSide});
  const roomGeometries=new Set(),contactGeometries=new Set(),contacts=new Map(),contactPlaneGeometry=new THREE.PlaneGeometry(1,1);
  let roomKey=null,shadowRoomKey=null;
  const material=(color,opacity=1,doubleSided=false)=>{const key=(opacity===1?color:`${color}:${opacity}`)+(doubleSided?':double':'');if(!palette.has(key))palette.set(key,new THREE.MeshStandardMaterial({color,roughness:.82,metalness:.02,opacity,transparent:opacity<1,depthWrite:opacity===1,side:doubleSided?THREE.DoubleSide:THREE.FrontSide}));return palette.get(key);};
  function box(parent,size,position,color){const m=new THREE.Mesh(boxGeometry,material(color));m.scale.set(...size);m.position.set(...position);m.castShadow=m.receiveShadow=true;parent.add(m);return m;}
  function previewPart(parent,p,override){
    const mat=override||material(p.color||'#465258',p.opacity??1,p.doubleSided===true);
    let part;
    if(p.shape==='mesh'){
      if(p.geometryId?.startsWith('biqu-popstation-')&&typeof equipmentMeshCache.displayMaterials!=='function')throw Error('BIQU display policy unavailable');
      part=new THREE.Mesh(equipmentMeshCache.get(p),equipmentMeshCache.displayMaterials?.(p,mat,{override:!!override})??mat);
    }
    else if(p.wireframe){part=new THREE.LineSegments(wireGeometry,override?ghostLineMaterial:wireMaterial);part.scale.set(...p.sizeM);}
    else if(p.shape==='tube'){
      const key=JSON.stringify([p.pointsM,p.radiusM]);
      if(!equipmentTubeGeometries.has(key))equipmentTubeGeometries.set(key,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.pointsM.map(v=>new THREE.Vector3(...v))),Math.min(64,p.pointsM.length*3),p.radiusM,6,false));
      part=new THREE.Mesh(equipmentTubeGeometries.get(key),mat);
    }else if(p.shape==='cylinder'){
      part=new THREE.Mesh(cylinderGeometry,mat);
      if(p.axis==='x'){part.rotation.z=Math.PI/2;part.scale.set(p.sizeM[1],p.sizeM[0],p.sizeM[2]);}
      else if(p.axis==='z'){part.rotation.x=Math.PI/2;part.scale.set(p.sizeM[0],p.sizeM[2],p.sizeM[1]);}
      else part.scale.set(...p.sizeM);
    }else{part=new THREE.Mesh(boxGeometry,mat);part.scale.set(...p.sizeM);}
    if(p.shape!=='tube'&&p.shape!=='mesh')part.position.set(...p.centerM);part.castShadow=part.receiveShadow=!p.wireframe;part.userData.previewCue=!!p.previewCue;part.userData.proxyRole=p.proxyRole||'source-bounds';parent.add(part);return part;
  }
  function isPlan(){return viewMode==='top';}
  function getView(){return {mode:viewMode,projection:isPlan()?'orthographic-floorplan':'perspective-3d'};}
  function enableControls(){const manipulating=openingInteraction?.dragging||openingInteraction?.active||['object','rotate','pick'].includes(drag?.kind);perspectiveControls.enabled=!exporting&&!disposed&&!isPlan()&&!manipulating;planControls.enabled=!exporting&&!disposed&&isPlan()&&!manipulating;if(exporting||disposed){objectTools.hidden=true;unitLabels.hidden=true;openingHandles.hide();}}
  function refreshWalls(forCamera=camera){
    const show=!isPlan()&&wallsVisible;
    if(show)forCamera.updateMatrixWorld(true);
    const near=show?[-1,1].flatMap(x=>[-1,1].map(y=>new THREE.Vector3(x,y,-1).unproject(forCamera))):[];
    for(const o of roomGroup.children)if(o.userData.fascia)o.visible=!isPlan();else if(o.userData.wall||o.userData.openingWall){
      const n=o.userData.inward,p=o.userData.innerPoint;
      // The clear room ends at the inner face, not at the slab's centre.
      // A near-frustum corner crossing that face can expose the inside of an
      // opaque wall even before the camera eye crosses its centre plane.
      o.visible=show&&near.every(q=>n[0]*(q.x-p[0])+n[1]*(q.z-p[1])>=0);
    }
    shade.visible=!isPlan();
    surfaces.shadeEdges(roomGroup.children);
  }
  function planLabelUnit(forCamera,pixelHeight){return (forCamera.top-forCamera.bottom)/forCamera.zoom/Math.max(1,pixelHeight);}
  function planLabelLayout(g,unit){
    const width=Math.min(unit*192,g.userData.planLabelMaxWidth),height=width/8,screenWidth=width/unit;
    return {width,height,screenWidth,visible:!g.userData.planLabelSuppressed&&Number.isFinite(screenWidth)&&screenWidth>=48};
  }
  // Panning and moving the parent leave label size and suppression unchanged.
  let lastPlanLabelUnit=null;
  function updatePlanLabels(){
    const unit=planLabelUnit(planCamera,lastHeight);
    if(unit===lastPlanLabelUnit)return;
    for(const g of planObjects.values()){
      const layout=planLabelLayout(g,unit);
      for(const o of g.children)if(o.userData.planLabel){o.scale.set(layout.width,layout.height,1);o.visible=layout.visible;}
    }
    lastPlanLabelUnit=unit;
  }
  // makeContact starts at the current pose. Coalesce live changes until draw or export.
  const dirtyContacts=new Set();
  function markContacts(d){
    dirtyContacts.add(d.id);
    for(const follower of d.followers)dirtyContacts.add(follower.id);
  }
  function syncContacts(){
    if(!dirtyContacts.size)return;
    for(const id of dirtyContacts){
      const g=contacts.get(id),o=objects.get(id);
      if(g&&o){g.position.copy(o.position);g.rotation.y=o.rotation.y;}
    }
    dirtyContacts.clear();
  }
  let gapIssues=[], gapCache=null;
  function measurementGaps(){
    if (!measurementsVisible || !selectedId || pickedRoots.length || placing || drag?.kind==='rotate') return null;
    const delta=drag?.kind==='object' && drag.accepted && drag.id===selectedId
      ? [drag.accepted.x-drag.originMm.x,drag.accepted.z-drag.originMm.z] : [0,0];
    if(!gapCache || gapCache.id!==selectedId || delta.some((n,i)=>n!==gapCache.delta[i])){
      gapCache={id:selectedId,delta,gaps:planGaps(current,derived,selectedId,gapIssues,delta)};
    }
    return gapCache.gaps;
  }
  function measurementOptions(forCamera,width,height){
    const selectedPolygonMm=(pickedRoots.length?[]:selectionPolygon()).map(([x,z])=>[x/MM,z/MM]);
    return {polygonMm:current.room.polygonMm,selectedPolygonMm,gaps:measurementGaps(),width,height,project:(x,z)=>{const p=new THREE.Vector3(x*MM,0,z*MM).project(forCamera);return [(p.x+1)*width/2,(1-p.y)*height/2];},formatLength:n=>`${Math.round(n*10)/10} ${t('common.mm')}`};
  }
  const gapLabels=[];
  function gapAt(event){
    if(!onGapEdit || !isPlan() || !measurementsVisible || !gapLabels.length || event.shiftKey || event.altKey) return;
    const r=canvas.getBoundingClientRect(), x=event.clientX-r.left, y=event.clientY-r.top;
    return gapLabels.find(b=>b.id===selectedId && x>=b.left && x<=b.left+b.w && y>=b.top && y<=b.top+b.h);
  }
  function updateMeasurements(){
    gapLabels.length=0;
    measurementsCanvas.hidden=!isPlan()||(!measurementsVisible&&!current?.room.openings?.length)||exporting||!current;if(measurementsCanvas.hidden)return;
    const ratio=Math.min(devicePixelRatio||1,2),width=Math.max(1,Math.round(lastWidth*ratio)),height=Math.max(1,Math.round(lastHeight*ratio));
    if(measurementsCanvas.width!==width)measurementsCanvas.width=width;if(measurementsCanvas.height!==height)measurementsCanvas.height=height;
    const ctx=measurementsCanvas.getContext('2d');ctx.setTransform?.(ratio,0,0,ratio,0,0);ctx.clearRect?.(0,0,lastWidth,lastHeight);camera.updateMatrixWorld(true);
    const options=measurementOptions(camera,lastWidth,lastHeight);if(current.room.openings?.length)drawOpeningPlan(ctx,{room:current.room,project:options.project,dark:darkTheme});
    if(options.gaps && !drag && onGapEdit){
      const e=entityInfo(selectedId);
      const fixed=e?.type==='printer' && derived.surfaces.some(s=>s.parentId===e.parentId && s.surfaceId===e.surfaceId && s.fixedMount);
      if(!fixed) options.onGapLabel=rect=>gapLabels.push({id:selectedId,...rect});
    }
    if(options.gaps && !objectTools.hidden){
      const rect=objectTools.getBoundingClientRect(),origin=canvas.getBoundingClientRect();
      options.tools={x:rect.left-origin.left+rect.width/2,y:rect.top-origin.top+rect.height/2,w:rect.width,h:rect.height};
    }
    if(measurementsVisible)drawPlanMeasurements(ctx,options);
  }
  // The light is fixed to the room. Camera cutaways only hide receivers and
  // the opening outline casts no shadow. Invalidate all other draws before
  // coalescing so an edit can still refresh a pending camera frame.
  function draw(){renderer.shadowMap.needsUpdate=true;queueFrame();}
  function queueFrame(){if(disposed||frame||exporting)return;frame=requestAnimationFrame(()=>{frame=0;if(disposed||exporting)return;refreshWalls();refreshOpeningFeedback();syncContacts();if(isPlan())updatePlanLabels();updateObjectTools();updateUnitMarkers();renderer.render(scene,camera);updateMeasurements();});}
  listen(canvas,'webglcontextrestored',draw);
  const cameraChange=()=>{if(placing&&placementEvent)queuePlacement(placementEvent);queueFrame();};
  perspectiveControls.addEventListener('change',cameraChange);planControls.addEventListener('change',cameraChange);
  function resize(){
    if(disposed||exporting)return;
    const r=container.getBoundingClientRect();
    if(!r.width||!r.height)return;
    const aspect=r.width/r.height;
    if(r.width!==lastWidth||r.height!==lastHeight){
      if(openingInteraction?.dragging)openingInteraction.cancel();
      // Opening a tall canvas must not crop the sides of a fitted room.
      if(lastHeight&&lastWidth&&(r.width<=680||lastWidth<=680)){
        const old=lastWidth/lastHeight;
        if(planReady)planHalfHeight*=Math.min(4/3,old)/Math.min(4/3,aspect);
        if(perspectiveReady&&!isPlan()){
          const delta=perspectiveCamera.position.clone().sub(perspectiveControls.target);
          delta.multiplyScalar(Math.min(1,old)/Math.min(1,aspect));
          delta.clampLength(perspectiveControls.minDistance,perspectiveControls.maxDistance);
          perspectiveCamera.position.copy(perspectiveControls.target).add(delta);
          perspectiveCamera.updateMatrixWorld(true);
        }
      }
    }
    lastWidth=r.width;lastHeight=r.height;renderer.setSize(r.width,r.height,false);
    perspectiveCamera.aspect=aspect;perspectiveCamera.updateProjectionMatrix();
    planCamera.left=-planHalfHeight*aspect;planCamera.right=-planCamera.left;
    planCamera.top=planHalfHeight;planCamera.bottom=-planHalfHeight;planCamera.updateProjectionMatrix();draw();
  }
  const observer=new ResizeObserver(resize);observer.observe(container);
  function resetGroup(g){for(const o of [...g.children])g.remove(o);}
  function record(e,g){g.userData.entityId=e.id;g.position.set(e.positionM.x,e.positionM.y,e.positionM.z);g.rotation.y=e.yawRad;objects.set(e.id,g);}
  function cabinetRow(e){return getLayoutEquipment('biqu_popstation_mini_cad_v1','supplied');}
  function addPopStationPreview(parent,override){
    const body=new THREE.Group();body.position.y=POPSTATION_STANDARD_FEET.bodyLiftM;parent.add(body);
    for(const p of cabinetRow().proxy.parts)previewPart(body,p,override);
    popStationFootGeometry??=createPopStationFootGeometry(THREE);
    if(!override)popStationFootMaterial??=new THREE.MeshStandardMaterial({color:'#15191d',roughness:.92,metalness:0});
    addPopStationFootPads(THREE,parent,{geometry:popStationFootGeometry,material:override||popStationFootMaterial});
  }
  function makeFurniture(e){
    const g=new THREE.Group();furnitureGroup.add(g);record(e,g);
    if(e.type==='storage'&&getBiquVault(e.modelId)){g.add(biquVaultCache.create(e.modelId));return g;}
    if(e.type==='desk'&&e.modelId){g.add(stationCache.create(e.modelId));return g;}
    if(getWhalenRack(e.modelId)){g.add(whalenRackCache.create(e.modelId,e.boards));return g;}
    if(['popstation_mini','popstation_mini_biqu_v1'].includes(e.type)){
      addPopStationPreview(g);
      g.userData.equipment=true;return g;
    }
    const w=e.widthMm*MM,d=e.depthMm*MM,h=e.heightMm*MM;
    for(const b of e.boards)box(g,[b.widthM,b.thicknessM,b.depthM],[0,b.localCenterYM,0],'#bf9a75');
    const leg=e.type==='desk'?.045:.035;
    const legHeight=e.type==='desk'?e.boards[0].localCenterYM-e.boards[0].thicknessM/2:h;
    for(const x of [-1,1])for(const z of [-1,1])box(g,[leg,legHeight,leg],[x*(w-leg)/2,legHeight/2,z*(d-leg)/2],'#353d4d');
    return g;
  }
  function catalogMachine(id){const rows=Array.isArray(catalog)?catalog:catalog.machines;return rows.find(m=>(m.id||m.machineId)===id);}
  function footprint(e){
    const x=e.positionM.x,z=e.positionM.z;
    if(e.worldEnvelopeMm)return e.worldEnvelopeMm.map(([px,pz])=>[px*MM-x,pz*MM-z]);
    const row=e.machineId?catalogMachine(e.machineId):null,w=(e.widthMm??row?.widthMm??row?.dimensionsMm?.width)*MM,d=(e.depthMm??row?.depthMm??row?.dimensionsMm?.depth)*MM;
    const c=Math.cos(e.yawRad||0),s=Math.sin(e.yawRad||0);
    return [[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([px,pz])=>[c*px+s*pz,-s*px+c*pz]);
  }
  function planLabel(e){if(getBiquVault(e.modelId))return getBiquVault(e.modelId).label;const row=e.machineId?catalogMachine(e.machineId):null;if(row?.category==='filament-dryer'&&['base','container'].includes(row.component))return t(`layout.bqdry.${row.component}`,{name:row.label});return typeof row?.label==='string'?(catalogName?.(e.machineId)||row.label):['popstation_mini','popstation_mini_biqu_v1'].includes(e.type)?'BIQU PopStation Mini':['desk','shelf'].includes(e.type)?selectedLabel(e):e.id;}
  function selectedLabel(e){if(e.type==='desk'&&e.modelId)return getStation(e.modelId).label;if(getBiquVault(e.modelId))return getBiquVault(e.modelId).label;if(getWhalenRack(e.modelId))return getWhalenRack(e.modelId).label;if(e.type==='group')return `${groupLabel(current,e.id)} · ${e.name||e.id}`;if(e.machineId||['popstation_mini','popstation_mini_biqu_v1'].includes(e.type))return planLabel(e);const same=(current.furniture||derived.furniture||[]).filter(f=>f.type===e.type);return t(e.type==='desk'?'layout.deskName':'layout.shelfName',{number:same.findIndex(f=>f.id===e.id)+1});}
  function makePlan(e,warning,labels){
    const points=footprint(e),g=new THREE.Group();g.userData.entityId=e.id;g.userData.planProjection=true;g.userData.planPoints=points;g.userData.planLabel=planLabel(e);g.userData.planColor=warning?'#bf6d48':e.type==='printer'?'#6489a3':'#c2a379';
    g.userData.planLabelSuppressed=labels.supports.has(e.id);
    // These are drawing layers, independent of the real support/board/printer heights.
    g.position.set(e.positionM.x,e.type==='printer'?.008:.004,e.positionM.z);planObjects.set(e.id,g);planGroup.add(g);
    const geometry=new THREE.ShapeGeometry(new THREE.Shape(points.map(([x,z])=>new THREE.Vector2(x,-z)))),fill=new THREE.MeshBasicMaterial({color:g.userData.planColor,side:THREE.DoubleSide,transparent:true,opacity:.8});
    const face=new THREE.Mesh(geometry,fill);face.rotation.x=-Math.PI/2;face.userData.planFootprint=true;g.add(face);
    const outline=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points.map(([x,z])=>new THREE.Vector3(x,.0001,z))),new THREE.LineBasicMaterial({color:'#344c5a'}));g.add(outline);
    // Identical labels share a canvas, texture and geometry for this plan only.
    // disposeTree releases shared resources once when the plan is replaced.
    let label=labels.byName.get(g.userData.planLabel);
    if(label)label=label.clone();
    else{
      const labelCanvas=document.createElement('canvas');labelCanvas.width=512;labelCanvas.height=64;const ctx=labelCanvas.getContext('2d');
      ctx.fillStyle='rgba(255,255,255,.9)';ctx.fillRect(0,0,512,64);ctx.fillStyle='#1f3542';ctx.font='32px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(g.userData.planLabel,256,32,496);
      const texture=new THREE.CanvasTexture(labelCanvas);texture.colorSpace=THREE.SRGBColorSpace;
      label=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:texture,toneMapped:false,transparent:true,depthTest:false,depthWrite:false,side:THREE.DoubleSide}));
      labels.byName.set(g.userData.planLabel,label);
    }
    label.visible=!g.userData.planLabelSuppressed;
    const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]),minX=Math.min(...xs),maxX=Math.max(...xs),minZ=Math.min(...zs),maxZ=Math.max(...zs);
    g.userData.planLabelMaxWidth=Math.min((maxX-minX)*.9,(maxZ-minZ)*.9*8);
    label.position.set((minX+maxX)/2,.002,(minZ+maxZ)/2);label.rotation.x=-Math.PI/2;label.renderOrder=20;label.userData.planLabel=true;g.add(label);
  }
  function entityInfo(id){return groupEntities.get(id)||[...derived.furniture,...derived.printers].find(e=>e.id===id);}
  function rootIds(){return [...(current?.furniture||[]).map(e=>e.id),...(current?.printers||[]).filter(e=>!e.attachment.parentId).map(e=>e.id)];}
  function pickRoots(id,individual=false){
    if(!id)return [];
    const group=groupEntities.has(id)?current.groups.find(g=>g.id===id):!individual?groupingForEntity(current,id):null;
    if(group)return [...group.memberIds];
    const parent=current.printers.find(p=>p.id===id)?.attachment.parentId;
    const root=parent||id;return rootIds().includes(root)?[root]:[];
  }
  function setPickedRoots(ids=[]){
    const available=new Set(rootIds());pickedRoots=[...new Set(ids)].filter(id=>available.has(id));
    const solid=[],plan=[],edge=(out,a,b)=>out.push(...a,...b);
    scene.updateMatrixWorld(true);
    for(const id of pickedRoots){
      const bounds=selectionBounds(id),a=bounds.min,b=bounds.max;
      if(!bounds.isEmpty())for(let i=0;i<8;i++)for(const bit of [1,2,4])if(!(i&bit)){
        const p=n=>[n&1?b.x:a.x,n&2?b.y:a.y,n&4?b.z:a.z];edge(solid,p(i),p(i|bit));
      }
      const flat=planObjects.get(id);if(flat){flat.updateMatrixWorld(true);const points=flat.userData.planPoints.map(([x,z])=>new THREE.Vector3(x,.032,z).applyMatrix4(flat.matrixWorld).toArray());for(let i=0;i<points.length;i++)edge(plan,points[i],points[(i+1)%points.length]);}
    }
    for(const [node,points]of [[pickedSolid,solid],[pickedPlan,plan]]){node.geometry.dispose();node.geometry=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(points,3));}
    container.dataset.layoutPicked=String(pickedRoots.length);updateSelection();draw();
  }
  function selectionIds(id=selectedId){
    if(!id||!derived)return [];
    const group=groupEntities.get(id);
    return group?[...new Set(group.entityIds)]:[id,...derived.printers.filter(p=>p.parentId===id).map(p=>p.id)].filter(id=>objects.has(id));
  }
  function selectionBounds(id=selectedId){const bounds=new THREE.Box3();for(const key of selectionIds(id)){const node=objects.get(key);if(node)bounds.union(new THREE.Box3().setFromObject(node));}return bounds;}
  function clearUnitMarkers(){
    for(const {button,click}of unitMarkers.values())button.removeEventListener('click',click);
    unitMarkers.clear();unitLabels.replaceChildren();
  }
  function buildUnitMarkers(){
    const focused=[...unitMarkers].find(([,entry])=>document.activeElement===entry.button)?.[0];
    clearUnitMarkers();
    for(const [id,group]of groupEntities){
      const button=document.createElement('button'),label=groupLabel(current,id);button.type='button';button.className='layout-unit-marker';
      button.dataset.layoutUnitId=id;button.textContent=label;button.title=`${label} · ${group.name}`;button.setAttribute('aria-label',button.title);
      const click=event=>{if(!disposed&&!exporting&&!placing&&!drag){if(event.shiftKey)onPick({ids:pickRoots(id),mode:'toggle',seedIds:pickedRoots.length?[]:pickRoots(selectedId)});else onSelect(id);if(!disposed)canvas.focus?.({preventScroll:true});}};button.addEventListener('click',click);unitLabels.append(button);
      unitMarkers.set(id,{button,click,label,ids:selectionIds(id),bounds:selectionBounds(id)});
    }
    if(focused)unitMarkers.get(focused)?.button.focus({preventScroll:true});
  }
  function unitMarkerPoint(id,entry,forCamera=camera,width=lastWidth,height=lastHeight,plan=isPlan()){
    const box=drag&&(drag.id===id||entry.ids.includes(drag.id))?selectionBounds(id):entry.bounds;
    if(box.isEmpty())return null;
    const center=box.getCenter(new THREE.Vector3()),p=new THREE.Vector3(plan?box.min.x:center.x,plan?0:box.max.y+.05,plan?box.min.z:center.z).project(forCamera);
    if(!Number.isFinite(p.x+p.y+p.z)||p.z< -1||p.z>1||Math.abs(p.x)>1.08||Math.abs(p.y)>1.08)return null;
    const halfWidth=Math.max(28,entry.button.offsetWidth||14+entry.label.length*9)/2+4;
    const markerHeight=Math.max(28,entry.button.offsetHeight||28)+4;
    return {x:Math.max(halfWidth,Math.min(width-halfWidth,(p.x+1)*width/2)),y:Math.max(markerHeight,Math.min(height-10,(1-p.y)*height/2-4))};
  }
  function updateUnitMarkers(){
    unitLabels.hidden=disposed||exporting;
    for(const [id,entry]of unitMarkers){
      const point=unitMarkerPoint(id,entry);entry.button.hidden=!point;entry.button.disabled=!!placing;
      entry.button.style.pointerEvents=placing?'none':'';entry.button.setAttribute('aria-pressed',String(id===selectedId));
      if(point){entry.button.style.left=`${point.x}px`;entry.button.style.top=`${point.y}px`;}
    }
  }
  function drawUnitMarkers(ctx,width,height,forCamera){
    const scale=Math.max(1,width/Math.max(1,lastWidth));
    for(const [id,entry]of unitMarkers){
      const point=unitMarkerPoint(id,entry,forCamera,width,height,true);if(!point)continue;
      const w=Math.max(28,12+entry.label.length*9)*scale,h=26*scale,x=Math.max(0,Math.min(width-w,point.x-w/2)),y=Math.max(0,Math.min(height-h,point.y-h));
      ctx.fillStyle='#f2f7f9';ctx.fillRect(x,y,w,h);ctx.strokeStyle='#246f82';ctx.lineWidth=scale;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+w,y);ctx.lineTo(x+w,y+h);ctx.lineTo(x,y+h);ctx.closePath();ctx.stroke();
      ctx.fillStyle='#1f3542';ctx.font=`600 ${13*scale}px sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(entry.label,x+w/2,y+h/2,w-6*scale);
    }
  }
  function selectionPolygon(){
    const ids=groupEntities.has(selectedId)?selectionIds():objects.has(selectedId)?[selectedId]:[],points=[];
    for(const id of ids){const flat=planObjects.get(id);if(!flat)continue;flat.updateMatrixWorld(true);for(const [x,z]of flat.userData.planPoints){const p=new THREE.Vector3(x,0,z).applyMatrix4(flat.matrixWorld);points.push([p.x,p.z]);}}
    if(ids.length<=1||!points.length)return points;
    const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]),a=Math.min(...xs),b=Math.max(...xs),c=Math.min(...zs),d=Math.max(...zs);
    return [[a,c],[b,c],[b,d],[a,d]];
  }
  function followers(id){return selectionIds(id).filter(key=>key!==id).map(snapshotPose);}
  function snapshotPose(id){const solid=objects.get(id),flat=planObjects.get(id);return {id,origin:solid.position.clone(),originYawRad:solid.rotation.y,planOrigin:flat?.position.clone(),planYawRad:flat?.rotation.y};}
  function updateSelection(){
    const selected=objects.get(selectedId),bounds=groupEntities.has(selectedId)?selectionBounds():selected?new THREE.Box3().setFromObject(selected):new THREE.Box3();selectionBox.visible=!pickedRoots.length&&!isPlan()&&!bounds.isEmpty();selectionBox.box.copy(bounds);
    const polygon=selectionPolygon();planSelection.visible=!pickedRoots.length&&isPlan()&&polygon.length>0;if(polygon.length)planSelection.geometry.setFromPoints(polygon.map(([x,z])=>new THREE.Vector3(x,.03,z)));
    pickedSolid.visible=!exporting&&!placing&&!isPlan()&&pickedRoots.length>0;pickedPlan.visible=!exporting&&!placing&&isPlan()&&pickedRoots.length>0;
    updateObjectTools();
  }
  function updateObjectTools(){
    if(fineId!==selectedId||!isPlan()||placing||pickedRoots.length||dockedTools?.matches===false){fineId=null;returnView=null;}
    objectTools.dataset.fine=String(!!fineId);
    const g=objects.get(selectedId);objectTools.hidden=exporting||disposed||!!placing||pickedRoots.length>0||!g;if(objectTools.hidden)return;
    camera.updateMatrixWorld(true);g.updateMatrixWorld(true);
    const box=selectionBounds();if(box.isEmpty()){objectTools.hidden=true;return;}
    const center=groupEntities.has(selectedId)?box.getCenter(new THREE.Vector3()):g.position;
    const anchor=new THREE.Vector3(center.x,isPlan()?0:box.max.y+.08,center.z).project(camera);
    // The mobile dock remains usable when the projected anchor leaves the viewport.
    if(!dockedTools?.matches&&!fineId&&(!Number.isFinite(anchor.x+anchor.y+anchor.z)||anchor.z< -1||anchor.z>1||Math.abs(anchor.x)>1.4||Math.abs(anchor.y)>1.4)){objectTools.hidden=true;return;}
    const width=lastWidth||container.getBoundingClientRect().width,height=lastHeight||container.getBoundingClientRect().height;
    const half=Math.min(width/2,120);objectTools.style.left=`${Math.max(half,Math.min(width-half,(anchor.x+1)*width/2))}px`;
    let bottom=(1-anchor.y)*height/2-12;
    // A tall assembly can project behind the controls clamped to the top.
    // Prefer a free side of the viewport if the entire tool strip fits there.
    if(!isPlan()&&bottom<115&&width>=560){
      let left=width,right=0;
      for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){
        const px=(new THREE.Vector3(x,y,z).project(camera).x+1)*width/2;
        left=Math.min(left,px);right=Math.max(right,px);
      }
      const gutter=half*2+20;
      if(left>=gutter||width-right>=gutter)
        objectTools.style.left=(left>=width-right?left-half-10:right+half+10)+'px';
    }
    const polygon=selectionPolygon();
    if(isPlan()&&polygon.length){
      const pixels=polygon.map(([x,z])=>{const p=new THREE.Vector3(x,0,z).project(camera);return (1-p.y)*height/2;});
      const toolHeight=objectTools.offsetHeight||96;bottom=Math.min(...pixels)-36;
      if(bottom<toolHeight+8)bottom=Math.max(...pixels)+36+toolHeight;
    }
    objectTools.style.top=`${Math.max(Math.min(100,height),Math.min(height-12,bottom))}px`;
    const entity=entityInfo(selectedId),row=entity?.machineId?catalogMachine(entity.machineId):null,dimensions=row?.dimensionsMm;
    const mountLocked=entity?.type==='printer'&&derived.surfaces.some(surface=>
      surface.parentId===entity.parentId&&surface.surfaceId===entity.surfaceId&&surface.fixedMount);
    for(const button of [rotateLeft,rotateRight,rotateHandle,precision,...nudgeButtons.map(([b])=>b)])button.disabled=!!mountLocked;
    if(fineId)precision.disabled=false; // Done stays available if a move attached the object to a fixed mount.
    if(fineId&&entity&&readout){
      const position=drag?.pad?drag.accepted:{x:entity.xMm,z:entity.zMm};
      const text='X '+Number(position.x.toFixed(1))+'　Z '+Number(position.z.toFixed(1))+' mm';
      if(readout.textContent!==text)readout.textContent=text;
    }
    const hint=drag?.pad&&drag.moved
      ?Math.round(Math.hypot(drag.accepted.x-drag.originMm.x,drag.accepted.z-drag.originMm.z))+' mm'
      :t('layout.touch.hold');
    if(padHint.textContent!==hint)padHint.textContent=hint;
    const caption=t(fineId?'layout.touch.done':'layout.touch.precision');
    if(precisionLabel.textContent!==caption)precisionLabel.textContent=caption;
    precision.setAttribute('aria-pressed',String(!!fineId));
    showStep();
    if(entity){selectedName.textContent=selectedLabel(entity);selectedName.title=selectedName.textContent;selectedSize.textContent=[entity.widthMm??row?.widthMm??dimensions?.width,entity.depthMm??row?.depthMm??dimensions?.depth,entity.heightMm??row?.heightMm??dimensions?.height].map(n=>Math.round(n)).join(' × ')+` ${t('common.mm')}`;selectedSize.title=t('layout.dimensions');}
    objectTools.setAttribute('aria-label',t('layout.rotationControls'));objectTools.title=t('layout.rotationHint');
    for(const [button,key]of [[rotateLeft,'layout.rotateLeft'],[rotateRight,'layout.rotateRight'],[rotateHandle,'layout.rotateHandle'],[focusButton,'layout.focusSelected'],
      [duplicate,'layout.duplicate'],[leave,'layout.touch.clear'],[precision,fineId?'layout.touch.done':'layout.touch.precisionHelp'],...nudgeButtons]){button.setAttribute('aria-label',t(key));button.title=t(key);}
    const yaw=drag?.kind==='rotate'?drag.accepted.yawDeg:g.rotation.y*180/Math.PI;
    const angle=((yaw%360)+360)%360;rotationValue.textContent=`${Math.abs(angle-360)<.05||Math.abs(angle)<.05?0:Math.round(angle*10)/10}°`;
  }
  function presentView(){furnitureGroup.visible=!isPlan();printersGroup.visible=!isPlan();contactGroup.visible=!isPlan();planGroup.visible=isPlan();placementBody.visible=!isPlan();renderer.shadowMap.enabled=!isPlan();grid.material.opacity=isPlan()?.35:.12;for(const o of roomGroup.children)if(o.userData.roomOwned)o.material=isPlan()?planFloorMaterial:o.userData.finishMaterial;enableControls();refreshWalls();updateSelection();}
  function previewFor(row){
    if(row.proxy?.appendGenericPrinterCues===false)return printerPreviewParts(row);
    if(!printerPreviews.has(row.id)){
      const preview=printerPreviewParts(row);
      const opaque=[],glass=[];
      for(const part of preview.parts){
        if(part.wireframe)continue;
        const color=!part.previewCue&&['#495564','#405568'].includes(part.color)?'#303a40':part.color||'#465258';
        (part.opacity<1?glass:opaque).push({...part,color,proxyRole:preview.sourceRoles[part.sourcePartKey]??part.proxyRole});
      }
      printerPreviews.set(row.id,{...preview,opaque,glass});
    }
    return printerPreviews.get(row.id);
  }
  const equipmentPreviews=new Map();
  function attachLeads(parent,id,variant,ghost=false,cover=false){
    if(id!=='creality-k3'&&id!=='creality-k3-4'&&id!=='snapmaker_u1_layout_reference')return;
    const key=id+':leads:'+(cover?'cover:':'')+(variant==='docked'?'docked':'standalone');
    if(!equipmentPreviews.has(key))equipmentPreviews.set(key,createToolheadLeads(THREE,id,variant,cover));
    const copy=equipmentPreviews.get(key).clone();
    if(ghost)copy.traverse(o=>{if(o.isMesh){o.material=ghostMaterial;o.castShadow=o.receiveShadow=false;}});
    parent.add(copy);copy.updateWorldMatrix(true,true);
    return copy;
  }
  function addPrinterPreview(parent,row,ghost=false,angle=0,cover=false){
    attachLeads(parent,row.id,row.equipmentVariant,ghost,cover);
    if(row.category==='filament-dryer'||row.family==='bambu'||getDesktopPrinter(row.id)){
      const key=angle?row.id+'@'+angle:row.id;
      if(!equipmentPreviews.has(key)){
        const model=row.family==='bambu'?createBambuModel(THREE,row):
          getDesktopPrinter(row.id)?createDesktopPrinter(THREE,row):createDryerModel(THREE,row);
        openLid(model,angle);
        equipmentPreviews.set(key,model);
      }
      const root=equipmentPreviews.get(key).clone(true);
      if(ghost)root.traverse(part=>{if(part.isMesh){part.material=ghostMaterial;part.castShadow=part.receiveShadow=false;}});
      parent.add(root);return {style:row.category,parts:root.children};
    }
    const preview=previewFor(row);
    if(row.proxy?.appendGenericPrinterCues===false){
      for(const p of preview.parts)if(!p.wireframe)previewPart(parent,p,ghost?ghostMaterial:undefined);
    }else{
      for(const [parts,mat]of [[preview.opaque,printerMaterial],[preview.glass,printerGlassMaterial]])if(parts.length){
        const mesh=new THREE.Mesh(printerMeshCache.geometry(parts),ghost?ghostMaterial:mat);
        mesh.castShadow=mesh.receiveShadow=!ghost&&parts===preview.opaque;
        mesh.userData.proxyRole=parts===preview.opaque?'printer-silhouette':'printer-glazing';
        mesh.userData.previewCue=true;mesh.userData.previewPartCount=parts.length;parent.add(mesh);
      }
    }
    return preview;
  }
  // A single live model borrows the normal placement transform. It never
  // enters the proxy cache, history, ghost or serialized room.
  let detail=null;
  function showDetail(id,asset){
    const e=derived.printers.find(p=>p.id===id),g=objects.get(id);
    if(disposed||exporting||detail||!g||!e||asset.source.machineId!==e.machineId||asset.root.parent)
      throw Error('Stale printer detail');
    cancel();
    openLid(asset.root,e.lidAngle);
    g.clear();g.add(asset.root);attachLeads(g,e.machineId,e.equipmentVariant,false,e.topCover);g.userData.simplePreview=false;
    detail={id,machineId:e.machineId,angle:e.lidAngle,asset};
    updateSelection();draw();
  }
  function clearDetail(refresh=true){
    if(!detail)return;
    const {id,machineId,asset}=detail;detail=null;
    asset.root.removeFromParent();
    const g=objects.get(id);
    if(g&&refresh){
      const item=derived.printers.find(p=>p.id===id);
      g.clear();addPrinterPreview(g,resolveLayoutEquipment(catalogMachine(machineId),item?.equipmentVariant),false,item?.lidAngle,item?.topCover);g.userData.simplePreview=true;
      updateSelection();draw();
    }
    asset.dispose();
  }
  function makePrinter(e){
    const g=new THREE.Group();printersGroup.add(g);record(e,g);
    const row=resolveLayoutEquipment(catalogMachine(e.machineId),e.equipmentVariant);if(!row)throw Error('Unknown layout printer');
    // Proxies use the catalog contact plane, independent of full-CAD offsets.
    g.position.y=Number.isFinite(e.supportYM)?e.supportYM:e.positionM.y-(row.baseOffsetMm||0)*MM;
    if(detail?.id===e.id){g.add(detail.asset.root);attachLeads(g,e.machineId,e.equipmentVariant,false,e.topCover);g.userData.simplePreview=false;return g;}
    const preview=addPrinterPreview(g,row,false,e.lidAngle,e.topCover);g.userData.simplePreview=true;g.userData.previewStyle=preview.style;g.userData.previewPartCount=preview.parts.filter(p=>!p.wireframe).length;
    return g;
  }
  // Soft envelope occlusion only: no native-footprint or CAD shadow claim. It
  // lives outside the proxy group so hiding proxies for streamed export keeps
  // the same cheap contact cues without retaining any full printer geometry.
  function makeContact(e){
    const object=objects.get(e.id),g=new THREE.Group(),yaw=e.yawRad||0,c=Math.cos(yaw),s=Math.sin(yaw);
    const points=footprint(e).map(([x,z])=>[c*x-s*z,s*x+c*z]);
    const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]),minX=Math.min(...xs),minZ=Math.min(...zs),w=Math.max(...xs)-minX,d=Math.max(...zs)-minZ;
    if(!(w>0&&d>0))return;
    const geometry=new THREE.ShapeGeometry(new THREE.Shape(points.map(([x,z])=>new THREE.Vector2(x,-z)))),uv=geometry.attributes.uv,p=geometry.attributes.position;
    for(let i=0;i<uv.count;i++)uv.setXY(i,(p.getX(i)-minX)/w,(-p.getY(i)-minZ)/d);
    contactGeometries.add(geometry);
    const mesh=new THREE.Mesh(geometry,surfaces.occlusion(e.type==='printer'?'printer':'furniture'));
    mesh.rotation.x=-Math.PI/2;mesh.position.y=.0006;mesh.renderOrder=2;g.add(mesh);
    if(e.type!=='printer'&&!['popstation_mini','popstation_mini_biqu_v1'].includes(e.type)){
      const leg=e.type==='desk'?.045:.035;
      for(const x of [-1,1])for(const z of [-1,1]){
        const foot=new THREE.Mesh(contactPlaneGeometry,surfaces.occlusion('foot'));
        foot.rotation.x=-Math.PI/2;foot.scale.set(leg*1.5,leg*1.5,1);
        foot.position.set(x*(w-leg*1.5)/2,.0008,z*(d-leg*1.5)/2);foot.renderOrder=3;g.add(foot);
      }
    }
    g.userData.contactEntityId=e.id;g.userData.contactScope='envelope-occlusion';
    g.position.copy(object.position);g.rotation.y=object.rotation.y;contacts.set(e.id,g);contactGroup.add(g);
  }
  function clearContacts(){for(const geometry of contactGeometries)geometry.dispose();contactGeometries.clear();contacts.clear();dirtyContacts.clear();resetGroup(contactGroup);}
  function clearRoom(){openingRenderer.clear();for(const geometry of roomGeometries)geometry.dispose();roomGeometries.clear();resetGroup(roomGroup);}
  function fitFurnitureShadow(roomState){
    const key=JSON.stringify([roomState.polygonMm,roomState.wallHeightMm]);if(key===shadowRoomKey)return;shadowRoomKey=key;
    const xs=roomState.polygonMm.map(p=>p[0]*MM),zs=roomState.polygonMm.map(p=>p[1]*MM);
    const minX=Math.min(...xs),maxX=Math.max(...xs),minZ=Math.min(...zs),maxZ=Math.max(...zs),height=roomState.wallHeightMm*MM;
    const span=Math.max(maxX-minX,maxZ-minZ,height,1),pad=.15+span*.04;
    keyLight.target.position.set((minX+maxX)/2,0,(minZ+maxZ)/2);keyLight.position.copy(keyLight.target.position).add(new THREE.Vector3(span*.8,span*1.45,span*.58));
    keyLight.updateMatrixWorld(true);keyLight.target.updateMatrixWorld(true);keyLight.shadow.updateMatrices(keyLight);
    const camera=keyLight.shadow.camera,bounds=new THREE.Box3();
    for(const x of [minX,maxX])for(const y of [-.003,height])for(const z of [minZ,maxZ])bounds.expandByPoint(new THREE.Vector3(x,y,z).applyMatrix4(camera.matrixWorldInverse));
    camera.left=bounds.min.x-pad;camera.right=bounds.max.x+pad;camera.bottom=bounds.min.y-pad;camera.top=bounds.max.y+pad;
    camera.near=Math.max(.01,-bounds.max.z-pad);camera.far=Math.max(camera.near+.1,-bounds.min.z+pad);camera.updateProjectionMatrix();
    keyLight.shadow.needsUpdate=true;
  }
  // Bake one soft silhouette per room outline. Keep it below the cut edge
  // and outside placement, picking and the 2D drawing.
  const matCanvas=document.createElement('canvas');
  matCanvas.width=matCanvas.height=256;
  const matMap=new THREE.CanvasTexture(matCanvas);
  const matShadow=new THREE.MeshBasicMaterial({map:matMap,color:0x10182a,transparent:true,opacity:.32,depthWrite:false});
  const shade=new THREE.Mesh(contactPlaneGeometry,matShadow);
  shade.rotation.x=-Math.PI/2;shade.raycast=()=>{};scene.add(shade);
  let matKey=null;
  function ground(polygon,minX,minZ,width,depth){
    const key=JSON.stringify(polygon),pad=Math.max(width,depth)*.15;
    const w=width+pad*2,d=depth+pad*2;
    if(matKey!==key){
      const ctx=matCanvas.getContext('2d');
      if(!ctx?.clearRect||!ctx?.closePath||!ctx?.fill)return;
      ctx.clearRect(0,0,256,256);ctx.fillStyle='white';
      ctx.shadowBlur=13;ctx.shadowColor='white';ctx.shadowOffsetX=256;
      ctx.beginPath();
      polygon.forEach(([x,z],i)=>{
        const u=(x-minX+pad)*256/w-256,v=(z-minZ+pad)*256/d;
        if(i)ctx.lineTo(u,v);else ctx.moveTo(u,v);
      });
      ctx.closePath();ctx.fill();matMap.needsUpdate=true;matKey=key;
    }
    shade.scale.set(w*MM,d*MM,1);
    shade.position.set((minX+width/2)*MM,-.082,(minZ+depth/2)*MM);
  }
  function makeRoom(roomState){
    const appearance=resolveSurfaceAppearance(roomState.appearance),key=JSON.stringify([roomState.polygonMm,roomState.wallHeightMm,appearance,roomState.openings]);
    if(key===roomKey)return;roomKey=key;clearRoom();fitFurnitureShadow(roomState);const polygon=roomState.polygonMm;
    const lines=[],xs=polygon.map(p=>p[0]),zs=polygon.map(p=>p[1]),minX=Math.min(...xs),maxX=Math.max(...xs),minZ=Math.min(...zs),maxZ=Math.max(...zs),step=Math.max(100,Math.ceil(Math.max(maxX-minX,maxZ-minZ)/10000)*100);
    for(const axis of [0,1]){
      const min=axis===0?minX:minZ,max=axis===0?maxX:maxZ;
      for(let v=Math.ceil(min/step)*step;v<max;v+=step){
        const cuts=[];
        for(let i=0;i<polygon.length;i++){const a=polygon[i],b=polygon[(i+1)%polygon.length];if((a[axis]<=v&&b[axis]>v)||(b[axis]<=v&&a[axis]>v))cuts.push(a[1-axis]+(b[1-axis]-a[1-axis])*(v-a[axis])/(b[axis]-a[axis]));}
        cuts.sort((a,b)=>a-b);for(let i=1;i<cuts.length;i+=2)if(axis===0)lines.push(v*MM,0,cuts[i-1]*MM,v*MM,0,cuts[i]*MM);else lines.push(cuts[i-1]*MM,0,v*MM,cuts[i]*MM,0,v*MM);
      }
    }
    grid.geometry.dispose();grid.geometry=new THREE.BufferGeometry();grid.geometry.setAttribute('position',new THREE.Float32BufferAttribute(lines,3));
    const shape=new THREE.Shape(polygon.map(([x,z])=>new THREE.Vector2(x*MM,-z*MM)));
    const geometry=new THREE.ShapeGeometry(shape);roomGeometries.add(geometry);const floor=new THREE.Mesh(geometry,surfaces.finish(appearance.floor));
    floor.rotation.x=-Math.PI/2;floor.position.y=-.003;floor.receiveShadow=true;floor.userData.roomOwned=true;floor.userData.finishMaterial=floor.material;roomGroup.add(floor);
    ground(polygon,minX,minZ,maxX-minX,maxZ-minZ);
    // Recessed section edge under the floor, with no horizontal cap or hit target.
    const fascia=[];
    for(const [i,p] of polygon.entries()){
      const q=polygon[(i+1)%polygon.length],a=[p[0]*MM,-.003,p[1]*MM],b=[q[0]*MM,-.003,q[1]*MM];
      const c=[a[0],-.08,a[2]],d=[b[0],-.08,b[2]];
      fascia.push(...a,...b,...c,...c,...b,...d);
    }
    const face=new THREE.BufferGeometry();
    face.setAttribute('position',new THREE.Float32BufferAttribute(fascia,3));face.computeVertexNormals();roomGeometries.add(face);
    const edge=new THREE.Mesh(face,surfaces.trim());edge.raycast=()=>{};edge.userData.fascia=true;roomGroup.add(edge);
    const height=roomState.wallHeightMm*MM,area=polygon.reduce((sum,a,i)=>{const b=polygon[(i+1)%polygon.length];return sum+a[0]*b[1]-b[0]*a[1];},0),sign=Math.sign(area);
    for(let i=0;i<polygon.length;i++){
      if(roomState.openings?.some(o=>o.wallIndex===i)){const panel=openingRenderer.makeWall(roomState,i,surfaces.finish(appearance.wall));
        panel.userData.along=polygon[i].map((v,k)=>(polygon[(i+1)%polygon.length][k]-v)*MM);
        roomGroup.add(panel);continue;}
      const a=polygon[i],b=polygon[(i+1)%polygon.length],dx=(b[0]-a[0])*MM,dz=(b[1]-a[1])*MM,len=Math.hypot(dx,dz);
      const inward=[-dz*sign,dx*sign],wallGeometry=wallSurfaceGeometry(len,height,.05),wall=new THREE.Mesh(wallGeometry,surfaces.finish(appearance.wall));roomGeometries.add(wallGeometry);
      wall.scale.set(len,height,.05);wall.position.set((a[0]+b[0])*MM/2-inward[0]/len*.025,height/2,(a[1]+b[1])*MM/2-inward[1]/len*.025);roomGroup.add(wall);
      wall.rotation.y=-Math.atan2(dz,dx);wall.visible=wallsVisible;wall.userData.wall=true;wall.userData.inward=inward;wall.userData.along=[dx,dz];
      wall.userData.innerPoint=[(a[0]+b[0])*MM/2,(a[1]+b[1])*MM/2];
      wall.receiveShadow=true;wall.castShadow=false;
      // A shallow painted trim follows its wall's cutaway mask. Almost all of
      // its thickness stays inside the existing wall, preserving usable space.
      const trimHeight=Math.min(.075,height*.2),trim=new THREE.Mesh(boxGeometry,surfaces.trim());
      trim.scale.set(1,trimHeight/height,.012/.05);trim.position.set(0,-.5+trimHeight/(2*height),sign*(.5-.006/.05+.0002/.05));trim.receiveShadow=true;trim.userData.baseboard=true;wall.add(trim);
    }
  }
  // Keep the adjusted footprint visible on moves, undo and redo without changing zoom.
  function followAdjustment(previous){
    const next=entityInfo(selectedId);
    if(!next||!isPlan()||!fineId||previous.xMm===next.xMm&&previous.zMm===next.zMm)return;
    followFootprint();
  }
  function followFootprint(){
    const points=selectionPolygon();
    if(!points.length)return;
    function offset(axis,target,half){
      let lo=Infinity,hi=-Infinity;
      for(const p of points){lo=Math.min(lo,p[axis]);hi=Math.max(hi,p[axis]);}
      const limit=Math.max(0,half*.9/camera.zoom-(hi-lo)/2);
      const delta=(lo+hi)/2-target;
      return delta-THREE.MathUtils.clamp(delta,-limit,limit);
    }
    const shift=new THREE.Vector3(offset(0,controls.target.x,camera.right),0,offset(1,controls.target.z,camera.top));
    if(shift.lengthSq()>0){camera.position.add(shift);controls.target.add(shift);controls.update();}
  }
  function setState(state,id,issues=[]){
    if(exporting)throw Error('Layout is rendering');
    // Selection callbacks can synchronously echo the same state during a gesture.
    // Keep the transient physical transforms and the original rollback snapshot.
    if(drag&&groupEntities.has(drag.id)&&state===current&&id===selectedId){updateSelection();draw();return;}
    if(drag&&(state!==current||id!==selectedId))cancel();
    gapIssues=issues;gapCache=null;
    const previous=fineId&&fineId===id&&state!==current&&entityInfo(id);
    current=state;selectedId=id;openingInteraction?.refresh();derived=deriveScene(state,catalog);
    if(detail&&!derived.printers.some(e=>detail.id===e.id&&detail.machineId===e.machineId&&detail.angle===e.lidAngle))clearDetail(false);
    clearContacts();resetGroup(furnitureGroup);resetGroup(printersGroup);objects.clear();groupEntities.clear();makeRoom(state.room);
    whalenRackCache.retainFinishes(new Set(derived.furniture.flatMap(f=>f.boards.filter(b=>b.liner).map(b=>b.liner.color))));
    for(const e of derived.furniture)makeFurniture(e);for(const e of derived.printers)makePrinter(e);
    for(const e of [...derived.furniture,...derived.printers])makeContact(e);
    // Detached anchors carry only the pivot. They never enter the scene, plan,
    // contacts, raycast targets or streamed-model/export inventories.
    for(const record of state.groups||[]){const e=groupInfo(state,record.id,catalog);if(!e)continue;groupEntities.set(e.id,e);const anchor=new THREE.Object3D();anchor.position.set(e.xMm*MM,0,e.zMm*MM);anchor.rotation.y=e.yawDeg*Math.PI/180;objects.set(e.id,anchor);}
    buildUnitMarkers();
    disposeTree(planGroup);resetGroup(planGroup);planObjects.clear();lastPlanLabelUnit=null;
    const warned=new Set(issues.flatMap(i=>i.entityIds||[i.entityId||i.id]).filter(Boolean));
    for(const [entityId,g]of objects){g.userData.warning=warned.has(entityId);}
    const labels={byName:new Map(),supports:new Set(derived.printers.map(p=>p.parentId))};
    for(const e of [...derived.furniture,...derived.printers])makePlan(e,warned.has(e.id),labels);
    setPickedRoots(pickedRoots);presentView();
    if(previous)followAdjustment(previous);
    scene.updateMatrixWorld(true);draw();
  }
  function view(mode='perspective',resume=false){
    if(exporting||disposed||!current)return;
    cancel();const fit=mode==='fit';viewMode=fit?viewMode:mode==='top'?'top':mode==='front'?'front':'perspective';
    camera=isPlan()?planCamera:perspectiveCamera;controls=isPlan()?planControls:perspectiveControls;
    const refit=fit||(isPlan()?!planReady:!perspectiveReady||(mode==='front'&&!resume));
    if(isPlan()&&refit){
      const points=[...current.room.polygonMm.map(([x,z])=>[x*MM,z*MM]),...[...planObjects.values()].flatMap(g=>g.userData.planPoints.map(([x,z])=>[x+g.position.x,z+g.position.z]))];
      const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]),minX=Math.min(...xs),maxX=Math.max(...xs),minZ=Math.min(...zs),maxZ=Math.max(...zs),aspect=lastWidth/Math.max(1,lastHeight);
      planHalfHeight=Math.max(maxZ-minZ,(maxX-minX)/aspect,.3)*.55;planCamera.zoom=1;controls.target.set((minX+maxX)/2,0,(minZ+maxZ)/2);planCamera.position.set(controls.target.x,10,controls.target.z);planCamera.lookAt(controls.target);planReady=true;resize();
    }else if(!isPlan()&&refit){
    const bounds=new THREE.Box3().setFromObject(content),center=bounds.getCenter(new THREE.Vector3());
    if(bounds.isEmpty())center.set(0,0,0);
    const size=bounds.getSize(new THREE.Vector3()),span=Math.max(size.x,size.z,size.y,1),distance=span*1.45/Math.min(1,camera.aspect);
    controls.target.copy(center);controls.target.y=Math.min(center.y,.8);
    if(viewMode==='front')camera.position.copy(controls.target).add(new THREE.Vector3(0,distance*.25,distance*1.1));
    else camera.position.copy(controls.target).add(new THREE.Vector3(distance*.72,distance*.72,distance));
    camera.lookAt(controls.target);perspectiveReady=true;
    }
    if(refit)controls.update();camera.updateMatrixWorld(true);presentView();draw();onViewChange(getView());return getView();
  }
  // Camera-only framing: never changes the selected object's pose or history.
  function focusSelected(includeSupport=false){
    if(disposed||exporting||drag||!current||!(isPlan()?planReady:perspectiveReady))return false;
    const g=objects.get(selectedId);if(!g&&!pickedRoots.length)return false;
    scene.updateMatrixWorld(true);
    const parent=includeSupport===true&&derived.printers.find(p=>p.id===selectedId)?.parentId;
    const ids=pickedRoots.length?[...new Set(pickedRoots.flatMap(id=>selectionIds(id)))]:selectionIds(parent||selectedId);
    const bounds=new THREE.Box3();
    for(const id of ids){
      const flat=planObjects.get(id),solid=objects.get(id);
      if(isPlan()&&flat){flat.updateMatrixWorld(true);for(const [x,z]of flat.userData.planPoints)bounds.expandByPoint(new THREE.Vector3(x,0,z).applyMatrix4(flat.matrixWorld));}
      else if(!isPlan()&&solid)bounds.union(new THREE.Box3().setFromObject(solid));
    }
    if(bounds.isEmpty()||![...bounds.min.toArray(),...bounds.max.toArray()].every(Number.isFinite))return false;
    const center=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3());
    if(isPlan()){
      const aspect=lastWidth/Math.max(1,lastHeight);
      const margin=fineId ? .3 : 0; // Room for a 100 mm step on either side.
      planHalfHeight=Math.max(size.z+margin,(size.x+margin)/aspect,.1)*.6;
      planCamera.zoom=1;controls.target.set(center.x,0,center.z);planCamera.position.set(center.x,10,center.z);resize();
    }else{
      const direction=camera.position.clone().sub(controls.target);if(direction.lengthSq()===0)direction.set(1,.8,1);
      const halfAngle=Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov)/2)*Math.min(camera.aspect,1));
      const distance=THREE.MathUtils.clamp(size.length()/2/Math.sin(halfAngle)*1.15,controls.minDistance,controls.maxDistance);
      controls.target.copy(center);camera.position.copy(center).add(direction.normalize().multiplyScalar(distance));
    }
    camera.lookAt(controls.target);controls.update();camera.updateMatrixWorld(true);updateSelection();draw();return true;
  }
  function eventPoint(event){const r=canvas.getBoundingClientRect();pointer.set((event.clientX-r.left)/r.width*2-1,-(event.clientY-r.top)/r.height*2+1);raycaster.setFromCamera(pointer,camera);}
  function hit(event){scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);eventPoint(event);const intersections=raycaster.intersectObjects(isPlan()?[...planObjects.values()]:[...furnitureGroup.children,...printersGroup.children],true);for(const h of intersections){if(h.object.userData.planLabel)continue;let o=h.object;while(o&&o.visible&&!o.userData.entityId)o=o.parent;if(o?.visible&&o.userData.entityId)return o.userData.entityId;}return null;}
  function planePoint(event,y){eventPoint(event);return raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-y),new THREE.Vector3());}
  function placementPoint(event){
    // Intersect the derived support planes directly. Only the camera feeds the ray.
    camera.updateMatrixWorld(true);eventPoint(event);
    if(placing?.fromSurface){
      const slot=derived.surfaces.find(s=>s.parentId===placing.parentId&&s.surfaceId===placing.surfaceId);
      if(!slot)return null;
      const y=isPlan()?0:slot.positionM.y;
      const point=raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-y),new THREE.Vector3());
      return point?{point,parentId:slot.parentId,surfaceId:slot.surfaceId}:null;
    }
    let best=null;
    if(placing?.kind==='printer')for(const slot of derived.surfaces){
      if(!slot.mountLocal||slot.mountMachineId!==placing.machineId)continue;
      const y=isPlan()?0:slot.positionM.y,p=raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-y),new THREE.Vector3());
      if(!p)continue;
      const dx=p.x-slot.positionM.x,dz=p.z-slot.positionM.z,c=Math.cos(slot.yawRad),s=Math.sin(slot.yawRad);
      if(Math.abs(c*dx-s*dz)>slot.widthM/2||Math.abs(s*dx+c*dz)>slot.depthM/2)continue;
      const distance=raycaster.ray.origin.distanceToSquared(p);
      if(!best||distance<best.distance)best={point:p,parentId:slot.parentId,surfaceId:slot.surfaceId,distance};
    }
    if(placing?.kind==='printer')for(const e of derived.furniture)for(const board of e.boards){
      const y=isPlan()?0:board.topYM,p=raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-y),new THREE.Vector3());if(!p)continue;
      const dx=p.x-e.positionM.x,dz=p.z-e.positionM.z,c=Math.cos(e.yawRad),s=Math.sin(e.yawRad),x=c*dx-s*dz,z=s*dx+c*dz;
      if(Math.abs(x)>(board.liner?board.widthM:e.widthM)/2||Math.abs(z)>(board.liner?board.depthM:e.depthM)/2)continue;
      const distance=raycaster.ray.origin.distanceToSquared(p),preferred=placing.parentId===e.id&&placing.surfaceId===board.id;
      if(!best||distance<best.distance-1e-10||isPlan()&&preferred)best={point:p,parentId:e.id,surfaceId:board.id,distance,preferred};
    }
    if(best)return best;
    const p=raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),0),new THREE.Vector3());
    return p?{point:p,parentId:null,surfaceId:'floor'}:null;
  }
  function updatePlacement(event=placementEvent){
    if(!placing||!event||disposed||exporting)return null;
    const target=placementPoint(event);if(!target){placementGroup.visible=placementGuides.visible=false;placementProposal=null;draw();return null;}
    let proposal;try{proposal=onPlacementMove({xMm:target.point.x/MM,zMm:target.point.z/MM,parentId:target.parentId,surfaceId:target.surfaceId,altKey:!!event.altKey});}catch(error){onError(error);return null;}
    if(!proposal?.world||!proposal.sizeMm||!Object.values(proposal.world).every(Number.isFinite)){placementGroup.visible=placementGuides.visible=false;placementProposal=null;draw();return null;}
    placementProposal=proposal;const {world:w,sizeMm:d}=proposal;
    if(placing.kind==='printer'&&placing.machineId==='snapmaker_u1_layout_reference'){
      const variant=derived.furniture.some(f=>f.id===target.parentId&&f.type==='popstation_mini')?'docked':'standalone';
      if(placementEquipmentVariant!==variant){
        for(const child of [...placementBody.children])if(child!==ghostOutline)placementBody.remove(child);
        for(const part of getLayoutEquipment(placing.machineId,variant).proxy.parts)previewPart(placementBody,part,ghostMaterial);
        attachLeads(placementBody,placing.machineId,variant,true,placing.copy?.topCover);
        placementEquipmentVariant=variant;
      }
    }
    placementGroup.position.set(w.xMm*MM,w.yMm*MM,w.zMm*MM);placementGroup.rotation.y=w.yawDeg*Math.PI/180;
    placementGroup.visible=true;placementBody.visible=!isPlan();
    const bounds=placementBounds||{minX:-d.width/2,maxX:d.width/2,minZ:-d.depth/2,maxZ:d.depth/2,minY:0,maxY:d.height};
    if(placing.kind==='printer'&&placing.copy?.lidAngle){
      const [,rear,front]=lidClearance(placing.machineId,placing.copy.lidAngle);
      bounds.minZ-=rear;bounds.maxZ+=front;
    }
    const cx=(bounds.minX+bounds.maxX)*MM/2,cz=(bounds.minZ+bounds.maxZ)*MM/2;
    ghostOutline.scale.set((bounds.maxX-bounds.minX)*MM,(bounds.maxY-bounds.minY)*MM,(bounds.maxZ-bounds.minZ)*MM);ghostOutline.position.set(cx,(bounds.minY+bounds.maxY)*MM/2,cz);
    ghostFootprint.scale.set((bounds.maxX-bounds.minX)*MM,(bounds.maxZ-bounds.minZ)*MM,1);ghostFootprint.position.set(cx,.002,cz);
    const color=proposal.valid?0x21a795:0xe16c56;ghostMaterial.color.setHex(color);ghostLineMaterial.color.setHex(color);ghostFootprint.material.color.setHex(color);
    const lines=[];if(proposal.valid)for(const g of proposal.guides||[]){if(g.axis==='x')lines.push(g.valueMm*MM,w.yMm*MM+.004,g.minMm*MM,g.valueMm*MM,w.yMm*MM+.004,g.maxMm*MM);else lines.push(g.minMm*MM,w.yMm*MM+.004,g.valueMm*MM,g.maxMm*MM,w.yMm*MM+.004,g.valueMm*MM);}
    placementGuides.geometry.dispose();placementGuides.geometry=new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(lines,3));placementGuides.visible=lines.length>0;
    canvas.style.cursor=proposal.valid?'copy':'not-allowed';draw();return proposal;
  }
  function queuePlacement(event){
    placementEvent={clientX:event.clientX,clientY:event.clientY,altKey:event.altKey};
    if(!placementFrame)placementFrame=requestAnimationFrame(()=>{placementFrame=0;updatePlacement();});
  }
  function setPlacement(value){
    if(exporting||disposed)return false;
    if(value)setCameraOnly(false);
    cancel();if(placementFrame){cancelAnimationFrame(placementFrame);placementFrame=0;}placing=value;placementProposal=null;placementBounds=null;placementEquipmentVariant=null;
    for(const child of [...placementBody.children])if(child!==ghostOutline)placementBody.remove(child);
    if(value){
      const dims=value.sizeMm||{width:1200,depth:600,height:750},add=(size,center)=>{const m=new THREE.Mesh(boxGeometry,ghostMaterial);m.scale.set(...size);m.position.set(...center);placementBody.add(m);};
      if(value.kind==='group'){
        try{
          // Template roots are group-local; attached printers are still support-
          // local. Reuse the numerical scene recipe exactly once, with no CAD.
          const template=value.template;
          const preview=deriveScene({...current,furniture:template.furniture,printers:template.printers,groups:[]},catalog);
          const all=[...preview.furniture,...preview.printers],points=all.flatMap(e=>e.worldEnvelopeMm);
          if(!points.length)throw Error('Empty group placement template');
          const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]);
          placementBounds={minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs),minY:0,maxY:Math.max(...all.map(e=>e.verticalRangeMm[1]))};
          const addPart=(parent,size,center,wire=false)=>{const part=wire?new THREE.LineSegments(wireGeometry,ghostLineMaterial):new THREE.Mesh(boxGeometry,ghostMaterial);part.scale.set(...size);part.position.set(...center);parent.add(part);};
          for(const e of all){
            const node=new THREE.Group();node.position.set(e.positionM.x,e.supportYM??e.positionM.y,e.positionM.z);node.rotation.y=e.yawRad;placementBody.add(node);
            if(e.type==='printer'){
              const row=resolveLayoutEquipment(catalogMachine(e.machineId),e.equipmentVariant);if(!row)throw Error('Unknown group placement printer');
              addPrinterPreview(node,row,true,e.lidAngle,e.topCover);
            }else if(['popstation_mini','popstation_mini_biqu_v1'].includes(e.type)){
              addPopStationPreview(node,ghostMaterial);
            }else if(getWhalenRack(e.modelId)){
              node.add(whalenRackCache.create(e.modelId,e.boards,ghostMaterial));
            }else{
              for(const board of e.boards)addPart(node,[board.widthM,board.thicknessM,board.depthM],[0,board.localCenterYM,0]);
              const leg=e.type==='desk'?.045:.035;
              for(const x of [-1,1])for(const z of [-1,1])addPart(node,[leg,e.heightM,leg],[x*(e.widthM-leg)/2,e.heightM/2,z*(e.depthM-leg)/2]);
            }
          }
        }catch(error){for(const child of [...placementBody.children])if(child!==ghostOutline)placementBody.remove(child);placing=null;placementBounds=null;value=null;onError(error);}
      }else if(value.kind==='printer'){
        const row=catalogMachine(value.machineId);if(row)addPrinterPreview(placementBody,row,true,value.copy?.lidAngle,value.copy?.topCover);
      }else if(['popstation_mini','popstation_mini_biqu_v1'].includes(value.kind)){
        addPopStationPreview(placementBody,ghostMaterial);
      }else if(value.kind==='desk'&&value.copy?.modelId){
        placementBody.add(stationCache.create(value.copy.modelId,ghostMaterial));
      }else if(value.kind==='shelf'&&getWhalenRack(value.copy?.modelId)){
        const rack=value.copy;
        placementBody.add(whalenRackCache.create(rack.modelId,rack.levels,ghostMaterial));
        for(const p of value.split?.children??[]){
          const row=catalogMachine(p.machineId),a=p.attachment,node=new THREE.Group();
          node.position.set(a.xMm*MM,rack.levels.find(l=>l.id===a.surfaceId).topMm*MM,a.zMm*MM);
          node.rotation.y=a.yawDeg*Math.PI/180;
          placementBody.add(node);addPrinterPreview(node,row,true,p.lidAngle,p.topCover);
        }
      }else{
        const w=dims.width*MM,h=dims.height*MM,d=dims.depth*MM;
        const levels=value.kind==='shelf'?(value.copy?.levels?.map(l=>l.topMm*MM)||[.1,.65,1.2,h]):[h];
        for(const y of levels)add([w,.03,d],[0,y-.015,0]);
        for(const x of [-1,1])for(const z of [-1,1])add([.04,h,.04],[x*(w-.04)/2,h/2,z*(d-.04)/2]);
      }
    }
    container.dataset??={};container.dataset.placing=String(!!value);canvas.style.cursor=value?'crosshair':'grab';
    placementGroup.visible=placementGuides.visible=false;updateSelection();if(value)updatePlacement();else placementEvent=null;draw();return true;
  }
  function turnBy(delta){
    if(disposed||exporting||drag||pickedRoots.length||!selectedId)return;
    const e=entityInfo(selectedId);if(!e)return;
    const before=current;try{onRotate({id:e.id,yawDeg:e.yawDeg+delta,deltaDeg:delta});}catch(error){onError(error);}finally{if(current===before&&!disposed)setState(current,selectedId);}
  }
  function rotationDown(event){
    if(disposed||exporting||event.button!==0||event.isPrimary===false||drag||pickedRoots.length)return;
    event.stopImmediatePropagation();event.preventDefault();rotateHandle.focus({preventScroll:true});
    // A numeric blur may rebuild the scene; capture one current gesture origin.
    if(disposed||exporting||drag)return;
    const g=objects.get(selectedId),e=entityInfo(selectedId);if(!g||!e)return;
    const yawDeg=e.yawDeg;
    const originMm={x:e.xMm,z:e.zMm};
    drag={...snapshotPose(selectedId),kind:'rotate',pointerId:event.pointerId,captureTarget:rotateHandle,startX:event.clientX,startY:event.clientY,lastX:event.clientX,moved:false,originMm,originYawDeg:yawDeg,rawYawDeg:yawDeg,accepted:{yawDeg,...originMm},followers:followers(selectedId)};
    rotateHandle.setPointerCapture(event.pointerId);rotateHandle.dataset.dragging='true';delete objectTools.dataset.boundaryLimited;enableControls();onSelect(selectedId);
  }
  function rotationMove(event){
    if(drag?.kind!=='rotate'||drag.pointerId!==event.pointerId)return;
    event.stopImmediatePropagation();event.preventDefault();
    if(!Number.isFinite(event.clientX))return;
    const gesture=drag,dx=event.clientX-drag.lastX;drag.lastX=event.clientX;drag.rawYawDeg+=dx*(event.shiftKey ? .1 : .5);
    if(Math.abs(event.clientX-drag.startX)>3)drag.moved=true;if(!drag.moved)return;
    let accepted;try{accepted=constrainRotate({id:drag.id,yawDeg:drag.rawYawDeg},{previous:{...drag.accepted},origin:{yawDeg:drag.originYawDeg,...drag.originMm},snapDeg:event.shiftKey?1:15});}catch(error){onError(error);return;}
    if(drag!==gesture||disposed||accepted===false)return;
    if(!accepted||!Number.isFinite(accepted.yawDeg)||((accepted.x!==undefined||accepted.z!==undefined)&&(!Number.isFinite(accepted.x)||!Number.isFinite(accepted.z)))){onError(Object.assign(Error('Invalid constrained rotation'),{code:'INVALID_CONSTRAINED_ROTATION'}));return;}
    if(accepted.boundaryLimited&&accepted.pointerRemainderDeg!==undefined&&!Number.isFinite(accepted.pointerRemainderDeg)){onError(Object.assign(Error('Invalid rotation remainder'),{code:'INVALID_CONSTRAINED_ROTATION'}));return;}
    drag.accepted={yawDeg:accepted.yawDeg,x:accepted.x??drag.originMm.x,z:accepted.z??drag.originMm.z};
    if(accepted.boundaryLimited)drag.rawYawDeg=accepted.yawDeg+(accepted.pointerRemainderDeg||0);
    objectTools.dataset.boundaryLimited=String(!!accepted.boundaryLimited);
    const g=objects.get(drag.id);if(!g)return;const delta=(accepted.yawDeg-drag.originYawDeg)*Math.PI/180;
    g.position.x=drag.accepted.x*MM;g.position.z=drag.accepted.z*MM;
    g.rotation.y=drag.originYawRad+delta;const plan=planObjects.get(drag.id);if(plan){plan.rotation.y=drag.planYawRad+delta;plan.position.x=g.position.x;plan.position.z=g.position.z;}
    for(const follower of drag.followers){const child=objects.get(follower.id),flat=planObjects.get(follower.id);if(!child)continue;child.position.copy(follower.origin).sub(drag.origin).applyAxisAngle(new THREE.Vector3(0,1,0),delta).add(g.position);child.rotation.y=follower.originYawRad+delta;if(flat){flat.position.x=child.position.x;flat.position.z=child.position.z;flat.rotation.y=follower.planYawRad+delta;}}
    markContacts(drag);updateSelection();draw();
  }
  const openingFeedback=new THREE.Group();scene.add(openingFeedback);
  const openingLineMaterial=new THREE.LineBasicMaterial({color:'#16845c',depthTest:false,transparent:true,opacity:1});
  let openingFeedbackValue=null,openingPointer=null;
  function refreshOpeningFeedback(){
    for(const child of [...openingFeedback.children]){child.geometry.dispose();openingFeedback.remove(child);}
    openingFeedback.visible=!exporting;
    const o=openingFeedbackValue?.opening??current?.room.openings?.find(o=>o.id===openingSelection);if(!o){openingHandles.hide();return;}
    const f=openingFrame(current.room,o),plan=isPlan(),bottom=plan?10:o.sillMm,top=plan?10:o.sillMm+o.heightMm;
    if(plan&&!exporting&&!disposed&&!openingInteraction.active){
      const rect=container.getBoundingClientRect(),point=([x,z])=>{const p=screenPoint(new THREE.Vector3(x*MM,0,z*MM));return [p[0]-rect.left,p[1]-rect.top];};
      openingHandles.update({visible:true,start:point(f.startMm),end:point(f.endMm),widthMm:o.widthMm});
    }else openingHandles.hide();
    const at=(distance,y,normal)=>new THREE.Vector3((f.startMm[0]+f.along[0]*distance+f.inward[0]*normal)*MM,y*MM,(f.startMm[1]+f.along[1]*distance+f.inward[1]*normal)*MM);
    const points=plan?[at(0,bottom,-65),at(o.widthMm,bottom,-65),at(o.widthMm,top,40),at(0,top,40)]:[at(0,bottom,3),at(o.widthMm,bottom,3),at(o.widthMm,top,3),at(0,top,3)];
    openingLineMaterial.color.set(openingFeedbackValue?.valid===false?'#d43b3b':openingFeedbackValue?'#16845c':'#008d9b');
    const line=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(points),openingLineMaterial);line.renderOrder=100;openingFeedback.add(line);
  }
  function screenPoint(point){const r=canvas.getBoundingClientRect(),p=point.clone().project(camera);return [(p.x+1)*r.width/2+r.left,(1-p.y)*r.height/2+r.top,p.z];}
  function screenSpan(event,a,b,clamp=true){
    const dx=b[0]-a[0],dy=b[1]-a[1],length=dx*dx+dy*dy;
    const raw=length?((event.clientX-a[0])*dx+(event.clientY-a[1])*dy)/length:0,u=clamp?Math.max(0,Math.min(1,raw)):raw;
    return {u,distance:Math.hypot(event.clientX-a[0]-dx*u,event.clientY-a[1]-dy*u)};
  }
  function locateOpeningWall(event,locked){
    camera.updateMatrixWorld(true);
    // Creation starts in plan view. A locked wall also supports 3D drags by
    // intersecting its vertical plane at the actual pointer ray.
    if(locked!==undefined&&!isPlan()){
      const f=wallFrame(current.room,locked);eventPoint(event);
      const n=new THREE.Vector3(f.inward[0],0,f.inward[1]);
      const point=raycaster.ray.intersectPlane(new THREE.Plane(n,-(n.x*f.startMm[0]+n.z*f.startMm[1])*MM),new THREE.Vector3());
      return point?{wallIndex:locked,alongMm:(point.x/MM-f.startMm[0])*f.along[0]+(point.z/MM-f.startMm[1])*f.along[1]}:null;
    }
    if(!isPlan())return null;
    let best=null;
    for(let i=0;i<current.room.polygonMm.length;i++){
      if(locked!==undefined&&i!==locked)continue;
      const f=wallFrame(current.room,i),a=screenPoint(new THREE.Vector3(f.startMm[0]*MM,0,f.startMm[1]*MM)),b=screenPoint(new THREE.Vector3(f.endMm[0]*MM,0,f.endMm[1]*MM));
      const hit=screenSpan(event,a,b,locked===undefined);
      if((locked!==undefined||hit.distance<=24)&&(!best||hit.distance<best.distance))best={wallIndex:i,alongMm:hit.u*f.lengthMm,distance:hit.distance};
    }return best;
  }
  function pickOpening(event){
    if(!isPlan()){
      eventPoint(event);scene.updateMatrixWorld(true);
      for(const hit of raycaster.intersectObjects(roomGroup.children,true)){let visible=true;for(let o=hit.object;o;o=o.parent)if(!o.visible)visible=false;if(visible)return hit.object.userData.openingId??null;}
      return null;
    }
    camera.updateMatrixWorld(true);
    const project=([x,z])=>screenPoint(new THREE.Vector3(x*MM,0,z*MM));
    return pickPlanOpening(current.room,[event.clientX,event.clientY],project,openingPlanPrimitives(current.room));
  }
  openingInteraction=createOpeningInteraction({room:()=>current.room,locate:locateOpeningWall,pick:pickOpening,pickResize:event=>isPlan()?openingHandles.hit(event):null,
    preview(value,selected){openingFeedbackValue=value;openingSelection=selected;queueFrame();},
    select:onOpeningSelect,commit:onOpeningCommit,changed(){if(!openingInteraction.dragging&&openingPointer!==null){const pointer=openingPointer;openingPointer=null;if(canvas.hasPointerCapture(pointer))canvas.releasePointerCapture(pointer);}enableControls();canvas.style.cursor=openingInteraction.active?'crosshair':'grab';onOpeningToolChange(openingInteraction.tool,openingInteraction.settings);}});
  function beginOpening(kind,options={}){if(disposed||exporting)return false;cancel();setCameraOnly(false);setPlacement(null);view('top');if(options.frameRoom!==false)view('fit');openingInteraction.begin(kind,{...options,draft:defaultOpeningDraft(current.room,kind)});canvas.focus({preventScroll:true});return true;}
  function setOpeningSelection(id){openingSelection=id;openingInteraction.selection(id);}
  function openingEvent(event,method){
    if(disposed||exporting||placing||drag)return false;
    if(method==='down')canvas.focus?.({preventScroll:true});
    if(!openingInteraction[method](event))return false;
    event.stopImmediatePropagation();event.preventDefault();
    if(method==='down'){openingPointer=event.pointerId;canvas.setPointerCapture(event.pointerId);}
    if(method==='up'&&canvas.hasPointerCapture(event.pointerId))canvas.releasePointerCapture(event.pointerId);
    return true;
  }
  // A second finger takes ownership of the whole gesture, including a
  // tentative move that began on a printer. Never place on the last lift.
  const fingers=new Map(),touchTypes=['pointerdown','pointermove','pointerup','pointercancel'];
  let navigating=false;
  function panZoom(from,to,ratio){
    const r=canvas.getBoundingClientRect(),offset=camera.position.clone().sub(controls.target);
    const units=()=>isPlan()?(camera.top-camera.bottom)/camera.zoom/r.height:
      2*offset.length()*Math.tan(THREE.MathUtils.degToRad(camera.fov)/2)/r.height;
    const before=units(),clamp=THREE.MathUtils.clamp;
    if(isPlan()){
      camera.zoom=clamp(camera.zoom*ratio,controls.minZoom,controls.maxZoom);
      camera.updateProjectionMatrix();
    }else{
      offset.setLength(clamp(offset.length()/ratio,controls.minDistance,controls.maxDistance));
    }
    // Keep the point on the target plane under the moving pinch midpoint.
    const after=units(),cx=r.left+r.width/2,cy=r.top+r.height/2;
    const shift=new THREE.Vector3((from.clientX-cx)*before-(to.clientX-cx)*after,
      (cy-from.clientY)*before-(cy-to.clientY)*after,0).applyQuaternion(camera.quaternion);
    controls.target.add(shift);camera.position.copy(controls.target).add(offset);
    controls.update();camera.updateMatrixWorld(true);cameraChange();
  }
  function pair(){
    const [a,b]=fingers.values();
    return {clientX:(a.clientX+b.clientX)/2,clientY:(a.clientY+b.clientY)/2,
      span:Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))};
  }
  function touch(event){
    if(event.pointerType!=='touch')return;
    event.stopImmediatePropagation();event.preventDefault();
    if(drag?.pad)return;
    const id=event.pointerId,prev=fingers.get(id);
    if(event.type==='pointerdown'){
      if(disposed||exporting)return;
      fingers.set(id,event);
      if(fingers.size===1){
        if(cameraOnly&&!placing&&!openingInteraction?.active&&!drag){
          drag={kind:'background',navigation:true,pointerId:id,startX:event.clientX,startY:event.clientY,moved:false};
          canvas.setPointerCapture(id);
        }else down(event);
      }
      else if(!navigating){
        navigating=true;cancel();
        for(const finger of fingers.keys())canvas.setPointerCapture(finger);
      }
      return;
    }
    if(!prev)return;
    if(event.type!=='pointermove'){
      fingers.delete(id);
      if(!navigating){if(event.type==='pointerup')up(event);else cancel(event);}
      if(!fingers.size)navigating=false;
      return;
    }
    const before=navigating&&fingers.size===2?pair():null;
    fingers.set(id,event);
    if(exporting||disposed)return;
    if(navigating){
      if(before){const next=pair();panZoom(before,next,next.span/before.span);}
      return;
    }
    move(event);
    if(drag?.kind!=='background'||!drag.moved)return;
    if(isPlan()){panZoom(prev,event,1);return;}
    const orbit=new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    const scale=Math.PI*2/Math.max(1,lastHeight);
    orbit.theta-=(event.clientX-prev.clientX)*scale;
    orbit.phi=THREE.MathUtils.clamp(orbit.phi-(event.clientY-prev.clientY)*scale,.01,controls.maxPolarAngle);
    camera.position.setFromSpherical(orbit).add(controls.target);
    controls.update();camera.updateMatrixWorld(true);
  }
  function resetPointers(){fingers.clear();navigating=false;cancel();}
  if(container.ownerDocument?.addEventListener)listen(container.ownerDocument,'visibilitychange',()=>{
    if(container.ownerDocument.hidden&&drag?.pad)cancel();
  });
  function down(event){
    if(openingEvent(event,'down'))return;
    if(disposed||exporting||event.button!==0||event.isPrimary===false)return;
    setOpeningSelection(null);
    if(drag){event.stopImmediatePropagation();event.preventDefault();return;}
    if(placing){drag={kind:'placement',pointerId:event.pointerId,startX:event.clientX,startY:event.clientY,moved:false};canvas.setPointerCapture(event.pointerId);canvas.focus?.({preventScroll:true});event.stopImmediatePropagation();event.preventDefault();updatePlacement(event);return;}
    if(event.pointerType==='mouse'&&cameraButton?.offsetWidth&&cameraOnly)return;
    const label=gapAt(event);
    if(label && onGapEdit(label.side)){
      event.stopImmediatePropagation();event.preventDefault();return;
    }
    // Finish any inspector draft before hit testing the current scene.
    canvas.focus?.({preventScroll:true});
    if(disposed||exporting||drag)return;
    if(event.shiftKey){
      const id=hit(event);drag={kind:'pick',id,pointerId:event.pointerId,startX:event.clientX,startY:event.clientY,moved:false,individual:!!event.altKey};
      canvas.setPointerCapture(event.pointerId);enableControls();event.stopImmediatePropagation();event.preventDefault();return;
    }
    const physicalId=hit(event),id=physicalId&&!event.altKey?(groupingForEntity(current,physicalId)?.id||physicalId):physicalId;drag={id,kind:id?'object':'background',pointerId:event.pointerId,startX:event.clientX,startY:event.clientY,moved:false};
    if(id){
      const g=objects.get(id),planeY=isPlan()?0:g.position.y,point=planePoint(event,planeY);
      if(!point){drag=null;event.stopImmediatePropagation();return;}
      const entity=entityInfo(id);
      Object.assign(drag,snapshotPose(id));drag.originMm={x:entity.xMm??g.position.x/MM,z:entity.zMm??g.position.z/MM};drag.point=point.clone();drag.anchorMm={...drag.originMm};drag.anchorPoint=point.clone();drag.planeY=planeY;drag.accepted={...drag.originMm};
      drag.followers=followers(id);
      selectedId=id;updateSelection();canvas.setPointerCapture(event.pointerId);enableControls();canvas.style.cursor='grabbing';event.stopImmediatePropagation();event.preventDefault();onSelect(id);
    }
  }
  function move(event){
    if(openingEvent(event,'move'))return;
    if(placing&&!drag){queuePlacement(event);return;}
    if(!drag && (gapLabels.length || canvas.style.cursor==='pointer')){
      canvas.style.cursor=gapAt(event)?'pointer':'grab';
    }
    if(!drag||drag.pointerId!==event.pointerId)return;if(Math.hypot(event.clientX-drag.startX,event.clientY-drag.startY)>4)drag.moved=true;
    if(drag.kind==='placement'){event.stopImmediatePropagation();event.preventDefault();queuePlacement(event);return;}
    if(drag.kind==='pick'){
      event.stopImmediatePropagation();event.preventDefault();
      if(isPlan()&&drag.moved){const r=canvas.getBoundingClientRect(),clamp=(v,max)=>Math.max(0,Math.min(max,v));
        const x1=clamp(drag.startX-r.left,r.width),x2=clamp(event.clientX-r.left,r.width),y1=clamp(drag.startY-r.top,r.height),y2=clamp(event.clientY-r.top,r.height);
        marquee.hidden=false;marquee.style.left=`${Math.min(x1,x2)}px`;marquee.style.top=`${Math.min(y1,y2)}px`;marquee.style.width=`${Math.abs(x2-x1)}px`;marquee.style.height=`${Math.abs(y2-y1)}px`;
      }return;
    }
    if(drag.kind!=='object')return;event.stopImmediatePropagation();event.preventDefault();if(!drag.moved)return;
    const p=planePoint(event,drag.planeY);if(!p)return;const g=objects.get(drag.id);if(!g)return;
    const proposal={id:drag.id,x:drag.anchorMm.x+(p.x-drag.anchorPoint.x)/MM,z:drag.anchorMm.z+(p.z-drag.anchorPoint.z)/MM};
    const gesture=drag,context={previous:{...drag.accepted},origin:{...drag.originMm}};
    let accepted;try{accepted=constrainMove(proposal,context);}catch(error){onError(error);return;}
    if(drag!==gesture||disposed)return;
    if(accepted===false)return;
    if(!accepted||!Number.isFinite(accepted.x)||!Number.isFinite(accepted.z)){onError(Object.assign(Error('Invalid constrained move'),{code:'INVALID_CONSTRAINED_MOVE'}));return;}
    const remainder=accepted.boundaryLimited?(accepted.pointerRemainder??{x:0,z:0}):null;
    if(remainder&&(!Number.isFinite(remainder.x)||!Number.isFinite(remainder.z))){onError(Object.assign(Error('Invalid pointer remainder'),{code:'INVALID_CONSTRAINED_MOVE'}));return;}
    drag.accepted={x:accepted.x,z:accepted.z};
    // Discard blocked displacement, retaining the unsnapped cursor remainder.
    // Small wall-parallel moves must accumulate just like free-space moves.
    if(remainder){
      drag.anchorMm={x:accepted.x+remainder.x,z:accepted.z+remainder.z};drag.anchorPoint=p.clone();
    }
    previewObjectMove(g,accepted);
  }
  function previewObjectMove(g,accepted){
    g.position.x=accepted.x*MM;g.position.z=accepted.z*MM;
    const syncPlan=id=>{const a=objects.get(id),b=planObjects.get(id);if(a&&b){b.position.x=a.position.x;b.position.z=a.position.z;}};syncPlan(drag.id);
    for(const follower of drag.followers||[]){const child=objects.get(follower.id);if(child){child.position.x=follower.origin.x+(g.position.x-drag.origin.x);child.position.z=follower.origin.z+(g.position.z-drag.origin.z);syncPlan(follower.id);}}
    markContacts(drag);updateSelection();draw();
  }
  function up(event){
    if(openingEvent(event,'up'))return;
    if(!drag||drag.pointerId!==event.pointerId)return;const d=drag;drag=null;
    if(d.kind==='pick'){
      event.stopImmediatePropagation();event.preventDefault();marquee.hidden=true;
      if(canvas.hasPointerCapture(event.pointerId))canvas.releasePointerCapture(event.pointerId);enableControls();
      const seedIds=pickedRoots.length?[]:pickRoots(selectedId);let ids=[];
      if(d.moved&&isPlan()){
        const r=canvas.getBoundingClientRect(),left=Math.min(d.startX,event.clientX)-r.left,right=Math.max(d.startX,event.clientX)-r.left,top=Math.min(d.startY,event.clientY)-r.top,bottom=Math.max(d.startY,event.clientY)-r.top;
        camera.updateMatrixWorld(true);
        for(const id of rootIds()){
          const flat=planObjects.get(id);if(!flat)continue;flat.updateMatrixWorld(true);
          const inside=flat.userData.planPoints.every(([x,z])=>{const p=new THREE.Vector3(x,0,z).applyMatrix4(flat.matrixWorld).project(camera),sx=(p.x+1)*r.width/2,sy=(1-p.y)*r.height/2;return p.z>=-1&&p.z<=1&&sx>=Math.max(0,left)&&sx<=Math.min(r.width,right)&&sy>=Math.max(0,top)&&sy<=Math.min(r.height,bottom);});
          if(inside)ids.push(...pickRoots(id,d.individual));
        }
        if(ids.length)onPick({ids:[...new Set(ids)],mode:'add',seedIds});
      }else if(!d.moved&&d.id)onPick({ids:pickRoots(d.id,d.individual),mode:'toggle',seedIds});
      return;
    }else if(d.kind==='placement'){
      event.stopImmediatePropagation();event.preventDefault();if(canvas.hasPointerCapture(event.pointerId))canvas.releasePointerCapture(event.pointerId);
      const proposal=updatePlacement(event);if((!d.moved||event.pointerType==='touch')&&proposal?.valid){onPlacementCommit(proposal,{repeat:!!event.shiftKey});if(placing)queuePlacement(event);}return;
    }else if(d.kind==='rotate'){
      event.stopImmediatePropagation();event.preventDefault();
      if(d.captureTarget.hasPointerCapture(event.pointerId))d.captureTarget.releasePointerCapture(event.pointerId);delete rotateHandle.dataset.dragging;delete objectTools.dataset.boundaryLimited;enableControls();
      const before=current;try{if(d.moved&&(d.accepted.yawDeg!==d.originYawDeg||d.accepted.x!==d.originMm.x||d.accepted.z!==d.originMm.z))onRotate({id:d.id,...d.accepted});}catch(error){onError(error);}finally{if(current===before&&!disposed)setState(current,selectedId);}
    }else if(d.kind==='object'){
      if(d.pad)stopPad(d,false);
      event.stopImmediatePropagation();event.preventDefault();
      if(canvas.hasPointerCapture(event.pointerId))canvas.releasePointerCapture(event.pointerId);enableControls();canvas.style.cursor='grab';
      if(d.moved&&(d.accepted.x!==d.originMm.x||d.accepted.z!==d.originMm.z)){const before=current;try{onMove({id:d.id,...d.accepted});}catch(error){onError(error);}finally{if(current===before&&!disposed)setState(current,selectedId);}}
    }else if(!d.moved&&!d.navigation)onSelect(null);
  }
  function cancel(event){
    if(openingInteraction?.dragging)openingInteraction.cancel();
    if(!drag||event?.pointerId!==undefined&&event.pointerId!==drag.pointerId)return;
    const d=drag;drag=null;
    if(d.pad)stopPad(d,true);
    marquee.hidden=true;
    if(d.kind==='object'||d.kind==='rotate')for(const item of [d,...(d.followers||[])]){dirtyContacts.add(item.id);const a=objects.get(item.id),b=planObjects.get(item.id);if(a){a.position.copy(item.origin);a.rotation.y=item.originYawRad;}if(b&&item.planOrigin){b.position.copy(item.planOrigin);b.rotation.y=item.planYawRad;}}
    const target=d.captureTarget||canvas;if(target.hasPointerCapture(d.pointerId))target.releasePointerCapture(d.pointerId);delete rotateHandle.dataset.dragging;delete objectTools.dataset.boundaryLimited;enableControls();canvas.style.cursor='grab';updateSelection();draw();
  }
  // Capture phase chooses object manipulation before either OrbitControls listener.
  // Committing a placement can put an unrelated button beneath the finger
  // before the browser synthesizes its compatibility click.
  const preventTap=event=>{if(event.cancelable)event.preventDefault();};
  canvas.addEventListener('touchend',preventTap,{passive:false});
  for(const type of touchTypes)canvas.addEventListener(type,touch,true);
  for(const [type,handler]of [['pointerdown',down],['pointermove',move],['pointerup',up],['pointercancel',cancel],['lostpointercapture',cancel]])canvas.addEventListener(type,handler,true);
  const eventWindow=canvas.ownerDocument?.defaultView;eventWindow?.addEventListener('blur',resetPointers);
  const keyCancel=event=>{if(event.key==='Escape'&&openingInteraction?.cancel()){event.preventDefault();event.stopPropagation();}if(event.key==='Escape'&&drag){event.preventDefault();cancel();}};eventWindow?.addEventListener('keydown',keyCancel);
  listen(focusButton,'click',()=>focusSelected());
  listen(canvas,'keydown',event=>{if(event.repeat||event.ctrlKey||event.metaKey||event.altKey||event.key.toLowerCase()!=='f')return;if(focusSelected())event.preventDefault();});
  listen(rotateLeft,'click',()=>turnBy(-90));listen(rotateRight,'click',()=>turnBy(90));
  for(const button of [rotateLeft,rotateHandle,rotateRight])listen(button,'keydown',event=>{if(drag||event.repeat||event.ctrlKey||event.metaKey||event.altKey)return;const delta=event.key==='ArrowLeft'?-(event.shiftKey?1:15):event.key==='ArrowRight'?(event.shiftKey?1:15):event.key.toLowerCase()==='r'?(event.shiftKey?-90:90):0;if(delta){event.preventDefault();turnBy(delta);}});
  for(const [type,handler]of [['pointerdown',rotationDown],['pointermove',rotationMove],['pointerup',up],['pointercancel',cancel],['lostpointercapture',cancel]])listen(rotateHandle,type,handler);
  function setTool(){enableControls();canvas.style.cursor=placing?'crosshair':'grab';return 'auto';}
  function setOptions({grid:showGrid=true,walls=wallsVisible,dark=false,measurements=measurementsVisible}={}){if(exporting||disposed)return;grid.visible=showGrid;wallsVisible=walls;measurementsVisible=measurements;darkTheme=dark;for(const o of roomGroup.children)if(o.userData.wall||o.userData.openingWall)o.visible=walls;scene.background.set(dark?'#141821':'#e6eaf2');draw();}

  async function exportPlanImage({width=1920,signal,onProgress=()=>{}}){
    cancel();const externalSignal=signal,controller=new AbortController(),forward=()=>controller.abort();exportAbort=controller;
    if(signal?.aborted)controller.abort();else signal?.addEventListener('abort',forward,{once:true});signal=controller.signal;exporting=true;openingFeedback.visible=false;enableControls();
    const limit=Math.min(renderer.capabilities.maxTextureSize,2560),long=Math.max(320,Math.min(limit,Number.isFinite(width)?width:1920)),aspect=lastWidth/Math.max(1,lastHeight),w=Math.max(1,Math.round(aspect>=1?long:long*aspect)),h=Math.max(1,Math.round(aspect>=1?long/aspect:long));
    try{
      aborted(signal);const output=document.createElement('canvas');output.width=w;output.height=h;const ctx=output.getContext('2d'),exportCamera=planCamera.clone();
      const middle=(exportCamera.left+exportCamera.right)/2,halfWidth=(exportCamera.top-exportCamera.bottom)*w/h/2;exportCamera.left=middle-halfWidth;exportCamera.right=middle+halfWidth;exportCamera.updateProjectionMatrix();exportCamera.updateMatrixWorld(true);
      const project=(x,z)=>{const p=new THREE.Vector3(x,0,z).project(exportCamera);return [(p.x+1)*w/2,(1-p.y)*h/2];};
      const polygon=points=>{ctx.beginPath();points.forEach(([x,z],i)=>{const p=project(x,z);i?ctx.lineTo(...p):ctx.moveTo(...p);});ctx.closePath();};
      ctx.fillStyle='#'+scene.background.getHexString();ctx.fillRect(0,0,w,h);polygon(current.room.polygonMm.map(([x,z])=>[x*MM,z*MM]));ctx.fillStyle='#d9dfe1';ctx.fill();
      if(grid.visible){ctx.save();ctx.clip();ctx.strokeStyle='#a2afb7';ctx.lineWidth=.5;ctx.beginPath();const a=grid.geometry.getAttribute('position');for(let i=0;i<a.count;i+=2){ctx.moveTo(...project(a.getX(i),a.getZ(i)));ctx.lineTo(...project(a.getX(i+1),a.getZ(i+1)));}ctx.stroke();ctx.restore();}
      drawOpeningPlan(ctx,{room:current.room,project:(x,z)=>project(x*MM,z*MM),dark:darkTheme,pixelScale:Math.max(1,w/Math.max(1,lastWidth))});
      const labelUnit=planLabelUnit(exportCamera,h);
      for(const g of planObjects.values()){
        polygon(g.userData.planPoints.map(([x,z])=>[x+g.position.x,z+g.position.z]));ctx.fillStyle=g.userData.planColor;ctx.globalAlpha=.8;ctx.fill();ctx.globalAlpha=1;ctx.strokeStyle='#344c5a';ctx.lineWidth=1;ctx.stroke();
        const label=g.children.find(o=>o.userData.planLabel),layout=planLabelLayout(g,labelUnit),p=project(g.position.x+label.position.x,g.position.z+label.position.z);
        if(layout.visible){ctx.font=`${layout.screenWidth/16}px sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#1f3542';ctx.fillText(g.userData.planLabel,...p,layout.screenWidth*496/512);}
      }
      if(measurementsVisible)drawPlanMeasurements(ctx,{...measurementOptions(exportCamera,w,h),pixelScale:Math.max(1,w/Math.max(1,lastWidth))});
      drawUnitMarkers(ctx,w,h,exportCamera);
      onProgress({phase:'rendering',index:derived.printers.length,total:derived.printers.length,ratio:1,mode:'floorplan'});
      const blob=await new Promise(resolve=>output.toBlob(resolve,'image/png'));aborted(signal);if(!blob)throw Error('Image export failed');
      return {blob,width:w,height:h,machines:derived.printers.map(p=>p.machineId),projection:'orthographic-floorplan',camera:'current-camera',rendering:'flat-floorplan',modelDetail:'footprints'};
    }finally{exporting=false;exportAbort=null;externalSignal?.removeEventListener('abort',forward);enableControls();if(disposed)releaseResources();else{resize();draw();}}
  }
  async function exportImage({loadMachine,previewOnly=false,width=1920,signal,onProgress=()=>{}}={}){
    if(exporting||disposed||!current)throw Error('Layout is not ready');
    if(isPlan())return exportPlanImage({width,signal,onProgress});
    if(previewOnly)clearDetail();
    cancel();
    if(!renderer.extensions.has('EXT_color_buffer_float'))throw Object.assign(Error('HDR image output is unavailable'),{code:'RENDER_UNSUPPORTED'});
    const externalSignal=signal,controller=new AbortController(),forwardAbort=()=>controller.abort();exportAbort=controller;
    if(signal?.aborted)controller.abort();else signal?.addEventListener('abort',forwardAbort,{once:true});signal=controller.signal;
    const snapshot=[...derived.printers,...derived.furniture.filter(e=>['popstation_mini','popstation_mini_biqu_v1'].includes(e.type)).map(e=>({...e,machineId:'biqu_popstation_mini_cad_v1',equipmentVariant:'standard-feet'}))].map(p=>({...p,positionM:{...p.positionM}}));
    const streamedFurniture=previewOnly?[]:[...furnitureGroup.children].filter(g=>g.userData.equipment),furnitureVisibility=streamedFurniture.map(g=>g.visible);
    const limit=Math.min(renderer.capabilities.maxTextureSize,2560),long=Math.max(320,Math.min(limit,width)),aspect=lastWidth/Math.max(1,lastHeight),w=Math.max(1,Math.round(aspect>=1?long:long*aspect)),h=Math.max(1,Math.round(aspect>=1?long/aspect:long));
    let target,outputTarget,outputGeometry,outputMaterial;const oldTarget=renderer.getRenderTarget(),oldAuto=renderer.autoClear,oldBackground=scene.background,oldShaderError=renderer.debug.onShaderError,transparentRoot=new THREE.Group(),previewVisible=placementGroup.visible,guidesVisible=placementGuides.visible;
    const opaqueScene=new THREE.Scene();opaqueScene.environment=scene.environment;opaqueScene.environmentIntensity=scene.environmentIntensity;
    // Only the initial room pass projects furniture shadows. Streamed native
    // models use ordinary lighting; no additional maps or CAD floor projection.
    for(const l of scene.children.filter(c=>c.isLight)){const copy=l.clone();copy.castShadow=false;opaqueScene.add(copy);if(copy.target)opaqueScene.add(copy.target);}
    let transparentBytes=0,active=null;const openingGlass=[];
    const openingFeedbackWasVisible=openingFeedback.visible;
    exporting=true;openingFeedback.visible=false;openingHandles.hide();renderer.debug.onShaderError=()=>{throw Object.assign(Error('Image shader compilation failed'),{code:'RENDER_SHADER_FAILED'});};if(frame){cancelAnimationFrame(frame);frame=0;}controls.enabled=false;selectionBox.visible=false;pickedSolid.visible=pickedPlan.visible=false;printersGroup.visible=previewOnly;for(const g of streamedFurniture)g.visible=false;placementGroup.visible=placementGuides.visible=false;
    const exportCamera=camera.clone();exportCamera.aspect=w/h;exportCamera.updateProjectionMatrix();
    try{
      aborted(signal);target=new THREE.WebGLRenderTarget(w,h,{samples:0,format:THREE.RGBAFormat,type:THREE.HalfFloatType});target.texture.colorSpace=THREE.LinearSRGBColorSpace;
      syncContacts();scene.updateMatrixWorld(true);refreshWalls(exportCamera);
      // Borrow the actual visible panes for the final transparent pass, after
      // streamed opaque models. Restore their wall ownership even on failure;
      // disposing the export's cloned materials must never dispose these panes.
      if(!previewOnly)roomGroup.traverseVisible(o=>{if(o.userData.openingRole==='window-glass')openingGlass.push([o,o.parent]);});
      for(const [pane]of openingGlass)transparentRoot.attach(pane);
      // Opaque room surfaces and approximate envelope contacts write the base
      // image once. Its depth buffer then correctly occludes streamed models.
      // Export can hide preview casters. The live draw in finally restores their shadows.
      if(renderer.shadowMap?.enabled)renderer.shadowMap.needsUpdate=true;
      renderer.setRenderTarget(target);renderer.autoClear=true;renderer.render(scene,exportCamera);renderer.autoClear=false;
      for(let i=0;!previewOnly&&i<snapshot.length;i++){
        aborted(signal);const p=snapshot[i];onProgress({phase:'loading',index:i,total:snapshot.length,machineId:p.machineId,ratio:0});
        active=await loadMachine(p.machineId,{...(p.equipmentVariant?{equipmentVariant:p.equipmentVariant}:{}),signal,onProgress:detail=>onProgress({...detail,phase:'loading',index:i,total:snapshot.length,machineId:p.machineId,ratio:Number.isFinite(detail?.ratio)?detail.ratio:Number.isFinite(detail?.percent)?detail.percent/100:Number.isFinite(detail?.total)&&detail.total>0&&Number.isFinite(detail?.loaded)?detail.loaded/detail.total:0})});
        aborted(signal);const root=active.root;openLid(root,p.lidAngle);root.position.set(p.positionM.x,p.supportYM??p.positionM.y,p.positionM.z);root.rotation.y=p.yawRad;root.updateMatrixWorld(true);
        const saved=[],leads=attachLeads(root,p.machineId,p.equipmentVariant,false,p.topCover);
        try{root.traverseVisible(o=>{
          if(!o.isMesh)return;const original=o.material,source=materials(o),transparent=source.some(m=>visibleMaterial(m)&&(m.transparent||m.transmission>0));
          if(!transparent)return;
          transparentBytes+=geometryBytes(o.geometry)+(o.instanceMatrix?.array.byteLength||0)+(o.instanceColor?.array.byteLength||0);
          if(transparentBytes>24*1024*1024)throw Object.assign(Error('Transparent model budget exceeded'),{code:'RENDER_TRANSPARENCY_BUDGET'});
          const geometry=o.geometry.clone(),clone=o.isInstancedMesh?new THREE.InstancedMesh(geometry,disposableMaterial,o.count):new THREE.Mesh(geometry,disposableMaterial),copies=[];
          if(o.isInstancedMesh){clone.instanceMatrix.copy(o.instanceMatrix);if(o.instanceColor)clone.instanceColor=o.instanceColor.clone();}
          clone.matrixAutoUpdate=false;clone.matrix.copy(o.matrixWorld);clone.frustumCulled=o.frustumCulled;transparentRoot.add(clone);
          for(const m of source){
            if(!visibleMaterial(m)||!(m.transparent||m.transmission>0)){copies.push(disposableMaterial);clone.material=Array.isArray(original)?copies:copies[0];continue;}
            const copy=m.clone(),textures=Object.entries(copy).filter(([,v])=>v?.isTexture);for(const [key]of textures)copy[key]=null;
            copies.push(copy);clone.material=Array.isArray(original)?copies:copies[0];
            for(const [key,value]of textures){
              const image=value.image;
              if(image&&image.width&&image.height){
                transparentBytes+=image.data?.byteLength?image.data.byteLength*2:image.width*image.height*8;
                if(!Number.isFinite(transparentBytes)||transparentBytes>24*1024*1024)throw Object.assign(Error('Transparent model budget exceeded'),{code:'RENDER_TRANSPARENCY_BUDGET'});
                const texture=value.clone();texture.source=new THREE.Source();copy[key]=texture;
                if(ArrayBuffer.isView(image.data))texture.image={...image,data:image.data.slice()};
                else{const c=document.createElement('canvas');c.width=image.width;c.height=image.height;c.getContext('2d').drawImage(image,0,0);texture.image=c;}
                texture.needsUpdate=true;
              }else throw Object.assign(Error('Unsupported transparent texture source'),{code:'RENDER_TRANSPARENCY_BUDGET'});
            }
          }
          saved.push([o,original]);const opaque=source.map(m=>m?.transparent||m?.transmission>0?disposableMaterial:m);o.material=Array.isArray(original)?opaque:opaque[0];
        });
        opaqueScene.add(root);renderer.render(opaqueScene,exportCamera);opaqueScene.remove(root);
        }finally{leads?.removeFromParent();opaqueScene.remove(root);for(const [o,original]of saved)o.material=original;}
        active.dispose();active=null;
        renderer.renderLists.dispose();onProgress({phase:'rendering',index:i+1,total:snapshot.length,machineId:p.machineId,ratio:1});await tick();
      }
      aborted(signal);opaqueScene.add(transparentRoot);renderer.render(opaqueScene,exportCamera);
      // Render targets hold linear light. Apply the same ACES and sRGB output
      // transform as the on-screen renderer once, after all streamed layers.
      outputTarget=new THREE.WebGLRenderTarget(w,h,{format:THREE.RGBAFormat,type:THREE.UnsignedByteType,depthBuffer:false});outputTarget.texture.colorSpace=THREE.NoColorSpace;
      outputGeometry=new THREE.PlaneGeometry(2,2);
      outputMaterial=new THREE.ShaderMaterial({toneMapped:false,depthTest:false,depthWrite:false,uniforms:{map:{value:target.texture},toneMappingExposure:{value:renderer.toneMappingExposure}},vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}',fragmentShader:'uniform sampler2D map; varying vec2 vUv;\n#include <tonemapping_pars_fragment>\nvoid main(){vec4 color=texture2D(map,vUv);color.rgb=ACESFilmicToneMapping(color.rgb);gl_FragColor=sRGBTransferOETF(color);}'});
      const outputScene=new THREE.Scene();outputScene.add(new THREE.Mesh(outputGeometry,outputMaterial));renderer.setRenderTarget(outputTarget);renderer.autoClear=true;renderer.render(outputScene,new THREE.OrthographicCamera(-1,1,1,-1,0,1));
      const pixels=new Uint8Array(w*h*4);renderer.readRenderTargetPixels(outputTarget,0,0,w,h,pixels);
      const output=document.createElement('canvas');output.width=w;output.height=h;const context=output.getContext('2d'),image=context.createImageData(w,h),row=w*4;
      for(let y=0;y<h;y++)image.data.set(pixels.subarray((h-y-1)*row,(h-y)*row),y*row);context.putImageData(image,0,0);
      const blob=await new Promise(resolve=>output.toBlob(resolve,'image/png'));if(!blob)throw Error('Image export failed');aborted(signal);
      return {blob,width:w,height:h,machines:snapshot.map(p=>p.machineId),projection:'perspective-3d',camera:'current-camera',rendering:previewOnly?'layout-preview':'streamed-browser-raster'};
    }finally{
      active?.dispose();for(const [pane,parent]of openingGlass)parent.attach(pane);disposeTree(transparentRoot);target?.dispose();outputTarget?.dispose();outputGeometry?.dispose();outputMaterial?.dispose();renderer.setRenderTarget(oldTarget);renderer.autoClear=oldAuto;renderer.debug.onShaderError=oldShaderError;scene.background=oldBackground;printersGroup.visible=true;streamedFurniture.forEach((g,i)=>g.visible=furnitureVisibility[i]);placementGroup.visible=previewVisible;placementGuides.visible=guidesVisible;refreshWalls();
      openingFeedback.visible=openingFeedbackWasVisible;exporting=false;exportAbort=null;externalSignal?.removeEventListener('abort',forwardAbort);presentView();if(disposed)releaseResources();else{resize();draw();}
    }
  }
  function releaseResources(){if(resourcesDisposed)return;stationCache.dispose();whalenRackCache.dispose();biquVaultCache.dispose();for(const root of equipmentPreviews.values())disposeTree(root);equipmentPreviews.clear();for(const child of openingFeedback.children)child.geometry.dispose();openingLineMaterial.dispose();resourcesDisposed=true;clearDetail(false);ghostMaterial.dispose();ghostLineMaterial.dispose();ghostFootprint.geometry.dispose();ghostFootprint.material.dispose();placementGuides.geometry.dispose();disposeTree(planGroup);planSelection.geometry.dispose();planSelection.material.dispose();pickedSolid.geometry.dispose();pickedPlan.geometry.dispose();pickedMaterial.dispose();clearRoom();openingRenderer.dispose();clearContacts();surfaces.dispose();matShadow.dispose();matMap.dispose();planFloorMaterial.dispose();contactPlaneGeometry.dispose();boxGeometry.dispose();cylinderGeometry.dispose();for(const g of equipmentTubeGeometries.values())g.dispose();equipmentTubeGeometries.clear();equipmentMeshCache.dispose();popStationFootGeometry?.dispose();popStationFootMaterial?.dispose();printerMeshCache.dispose();printerPreviews.clear();printerMaterial.dispose();printerGlassMaterial.dispose();wireGeometry.dispose();wireMaterial.dispose();for(const m of palette.values())m.dispose();grid.geometry.dispose();grid.material.dispose();selectionBox.geometry.dispose();selectionBox.material.dispose();keyLight.shadow.dispose();environment.dispose();renderer.dispose();canvas.remove();}
  function dispose(){if(disposed)return;resetPointers();disposed=true;
    canvas.removeEventListener('touchend',preventTap);
    for(const type of touchTypes)canvas.removeEventListener(type,touch,true);
    exportAbort?.abort();if(frame)cancelAnimationFrame(frame);if(placementFrame)cancelAnimationFrame(placementFrame);observer.disconnect();perspectiveControls.dispose();planControls.dispose();eventWindow?.removeEventListener('blur',resetPointers);eventWindow?.removeEventListener('keydown',keyCancel);for(const [element,type,handler]of toolListeners)element.removeEventListener(type,handler);clearUnitMarkers();unitLabels.remove();marquee.remove();objectTools.remove();openingHandles.dispose();measurementsCanvas.remove();for(const [type,handler]of [['pointerdown',down],['pointermove',move],['pointerup',up],['pointercancel',cancel],['lostpointercapture',cancel]])canvas.removeEventListener(type,handler,true);if(!exporting)releaseResources();}
  resize();setTool();return {showDetail,clearDetail,detailId:()=>detail?.id??null,beginOpening,configureOpening:options=>openingInteraction.configure(options),setOpeningSelection,cancelOpening:()=>openingInteraction.cancel(),setState,setPickedRoots,cancelGesture:()=>{if(openingInteraction.cancel())return true;if(!drag)return false;cancel();return true;},setTool,setOptions,setPlacement,refreshPlacement:()=>updatePlacement(),view,getView,focusSelected,exportImage,dispose,canvas,getPreviewMetrics:()=>({cache:printerMeshCache.stats(),render:{...renderer.info?.render},memory:{...renderer.info?.memory}})};
}
