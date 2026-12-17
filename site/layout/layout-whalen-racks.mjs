import data from './layout-whalen-data.mjs?v=ce1e20dc666619aa69ad';
const freeze=v=>{if(v&&typeof v==='object'){Object.values(v).forEach(freeze);Object.freeze(v)}return v};
export const WHALEN_RACKS=freeze(data);
// CUS48ZB-SV manual page 5, option 2. Each low bay uses one post
// section and two end caps, without the joiners or the upper posts.
const solid=WHALEN_RACKS.find(r=>r.model==='CUS48ZB-SV');
const section=solid.frame[0][1][0][2],lowHeight=section+6;
const lowFrame=solid.frame.map(([m,ops])=>[m,m===0
  ?ops.filter(([type,,,,center])=>type==='pierced'&&center[1]<solid.heightMm/2)
  :ops.map(([type,dims,[x,y,z]])=>[type,dims,[x,y>solid.heightMm/2?lowHeight-1.5:y,z]])]);
const variants=freeze([[72,491,910],[260,910]].map(tops=>({
  ...solid,id:solid.id+'-low-'+tops.length,label:solid.label+' · '+tops.length,
  heightMm:lowHeight,frame:lowFrame,shelfTopsMm:tops,low:true
})));
export const getWhalenRack=id=>WHALEN_RACKS.find(r=>r.id===id)??variants.find(r=>r.id===id);
export const canSplitWhalen=f=>f?.modelId===solid.id&&f.levels.length>=2;
export const whalenLimits=r=>({min:r.model==='CUS77IR4S-BS'?67:60,max:r.heightMm-(r.low?5:35),
  drop:r.model==='CUS77IR4S-BS'?67:44,gap:r.minGapMm});
export function lowWhalenRows(f){
 if(!canSplitWhalen(f))throw Error('Unknown split configuration');
 const index=Math.ceil(f.levels.length/2);
 return variants.map((rack,i)=>({rack,levels:i?f.levels.slice(index):f.levels.slice(0,index)}));
}
// Outer wire extents of the modeled CUS77 deck. The 14 mm side braces
// start at |x| = 948.9 mm and reach just past |z| = 266 mm diagonally.
export const WHALEN_LINER=freeze({modelId:'whalen-cus77ir4s-bs',widthMm:1904.8,depthMm:571,
  clearWidthMm:1897.6,min:1,max:50,defaults:{thicknessMm:12,color:'#cfaa78'}});
export const shelfSurfaceMm=level=>level.topMm+(level.liner?.thicknessMm??0);
function linerGeometry(THREE){
 const w=WHALEN_LINER.widthMm/2,d=WHALEN_LINER.depthMm/2,x=WHALEN_LINER.clearWidthMm/2,z=267;
 const path=new THREE.Shape();
 path.moveTo(-w,-d);
 for(const [a,b] of [[w,-d],[w,-z],[x,-z],[x,z],[w,z],[w,d],[-w,d],[-w,z],[-x,z],[-x,-z],[-w,-z]])path.lineTo(a,b);
 path.closePath();
 return new THREE.ExtrudeGeometry(path,{depth:1,bevelEnabled:false}).rotateX(-Math.PI/2).scale(.001,.001,.001);
}
export function whalenShelfProblems(f){
 const r=getWhalenRack(f.modelId);if(!r)return ['UNKNOWN_FURNITURE_MODEL'];
 if(f.type!=='shelf'||['widthMm','depthMm','heightMm','boardThicknessMm'].some(k=>f[k]!==r[k])||!Array.isArray(f.levels)||!f.levels.length||f.levels.length>r.shelfTopsMm.length)return ['WHALEN_FIXED_REFERENCE'];
 for(const [i,l]of f.levels.entries()){
  if(!l||!Object.hasOwn(l,'liner'))continue;
  const panel=l.liner,t=panel?.thicknessMm;
  if(r.id!==WHALEN_LINER.modelId||!Number.isFinite(t)||t<WHALEN_LINER.min||t>WHALEN_LINER.max||
     typeof panel.color!=='string'||!/^#[0-9a-f]{6}$/i.test(panel.color))return ['WHALEN_LINER'];
  const ceiling=i+1<f.levels.length?f.levels[i+1]?.topMm-whalenLimits(r).drop:r.heightMm;
  if(l.topMm+t>ceiling)return ['WHALEN_CLEARANCE'];
 }
 return f.levels.some((l,i)=>!Number.isFinite(l?.topMm)||l.topMm<60||l.topMm>whalenLimits(r).max||(i&&l.topMm-f.levels[i-1].topMm<r.minGapMm))?['WHALEN_SHELF_POSITION']:[];
}
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),scale=(a,s)=>a.map(x=>x*s);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>scale(a,1/Math.hypot(...a));
const boxFaces=[[0,3,2],[0,2,1],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7]];
function geometry(THREE,ops){
 const positions=[],normals=[];
 function write(v,faces){for(const ids of faces){const tri=ids.map(i=>scale(v[i],.001)),n=unit(cross(sub(tri[1],tri[0]),sub(tri[2],tri[0])));if(!n.every(Number.isFinite))throw Error('Invalid authored rack face');for(const p of tri){positions.push(...p);normals.push(...n)}}}
 const point=(c,u,v,n,x,y,z)=>add(c,add(scale(u,x),add(scale(v,y),scale(n,z))));
 function sheet(w,h,t,c,u,v){const n=cross(u,v),vtx=[];for(const z of [-t/2,t/2])for(const [x,y]of [[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]])vtx.push(point(c,u,v,n,x,y,z));write(vtx,[[0,2,1],[0,3,2],...boxFaces.slice(2)])}
 function cell(w,h,t,c,u,v,hw,hh){
  const angles=Array.from({length:8},(_,i)=>i*Math.PI/4);for(const [sx,sy]of [[1,1],[-1,1],[-1,-1],[1,-1]])angles.push((Math.atan2(sy*h,sx*w)+2*Math.PI)%(2*Math.PI));
  const sorted=[...new Set(angles.map(a=>Number(a.toFixed(14))))].sort((a,b)=>a-b),outer=[],inner=[],n=cross(u,v);
  for(const a of sorted){const x=Math.cos(a),y=Math.sin(a),s=Math.min(Math.abs(x)>1e-12?w/(2*Math.abs(x)):Infinity,Math.abs(y)>1e-12?h/(2*Math.abs(y)):Infinity),r=1/Math.sqrt((x/(hw/2))**2+(y/(hh/2))**2);outer.push([x*s,y*s]);inner.push([x*r,y*r])}
  const N=outer.length,points=[],faces=[];for(const z of [-t/2,t/2])for(const loop of [outer,inner])for(const [x,y]of loop)points.push(point(c,u,v,n,x,y,z));
  for(let i=0;i<N;i++){const j=(i+1)%N;faces.push([i,N+j,j],[i,N+i,N+j],[2*N+i,2*N+j,3*N+j],[2*N+i,3*N+j,3*N+i],[i,j,2*N+j],[i,2*N+j,2*N+i],[N+i,3*N+j,N+j],[N+i,3*N+i,3*N+j])}write(points,faces);
 }
 function pierced(w,h,t,c,u,v,pitch,columns=1){const count=Math.max(1,Math.floor((h-30)/pitch)),margin=(h-count*pitch)/2;if(margin>0)for(const sign of [-1,1])sheet(w,margin,t,add(c,scale(v,sign*(h-margin)/2)),u,v);for(let j=0;j<count;j++)for(let k=0;k<columns;k++)cell(w/columns,pitch,t,add(c,add(scale(u,(k-(columns-1)/2)*w/columns),scale(v,-h/2+margin+(j+.5)*pitch))),u,v,columns===1?7:8,columns===1?18:25)}
 for(const [kind,...a]of ops){
  if(kind==='box'){const [size,c]=a,[x,y,z]=scale(size,.5);write([[-x,-y,-z],[x,-y,-z],[x,y,-z],[-x,y,-z],[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]].map(p=>add(p,c)),boxFaces)}
  else if(kind==='rod'){const [a0,b,width,depth=width]=a,delta=sub(b,a0),n=unit(delta),u=unit(cross(n,Math.abs(n[0])<.9?[1,0,0]:[0,0,1])),v=cross(n,u),length=Math.hypot(...delta);write([[-1,-1,0],[1,-1,0],[1,1,0],[-1,1,0],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]].map(([x,y,z])=>point(a0,u,v,n,x*width/2,y*depth/2,z*length)),[[0,2,1],[0,3,2],...boxFaces.slice(2)])}
  else if(kind==='pierced')pierced(...a);else throw Error('Unknown rack authoring operation');
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));g.computeBoundingBox();g.computeBoundingSphere();return g;
}
/** Shared, immutable mesh buffers; per-instance shelf groups retain their own poses. */
export function createWhalenRackCache(THREE){
 const cached=new Map(),materials=[['#343b40',.42,.66],['#282c30',.04,.88],['#949da0',.68,.43],['#1c2023',0,.8]].map(([color,metalness,roughness])=>new THREE.MeshStandardMaterial({color,metalness,roughness}));
 function prepare(r){if(!cached.has(r.id))cached.set(r.id,[r.frame,r.shelf].map(group=>group.map(([material,ops])=>({material,geometry:geometry(THREE,ops)}))));return cached.get(r.id)}
 let panel;
 const finishes=new Map();
 function finish(color){
  if(!finishes.has(color))finishes.set(color,new THREE.MeshStandardMaterial({color,roughness:.76}));
  return finishes.get(color);
 }
 function retainFinishes(colors){
  for(const [key,mat]of finishes)if(!colors.has(key)){mat.dispose();finishes.delete(key);}
 }
 return {retainFinishes,create(id,heights,override){
  const r=getWhalenRack(id);if(!r)throw Error('Unknown rack');
  const levels=(heights??r.shelfTopsMm).map(l=>typeof l==='number'?{topMm:l}:l);
  if(whalenShelfProblems({...r,type:'shelf',modelId:id,levels}).length)throw Error('Invalid rack shelf positions');
  const templates=prepare(r),root=new THREE.Group();root.userData.whalenRack=id;
  for(let i=-1;i<levels.length;i++){
   const group=new THREE.Group(),level=levels[i];
   group.name=i<0?'frame':'shelf-'+(i+1);group.position.y=(level?.topMm??0)*.001;group.userData.role=i<0?'frame':'shelf';
   for(const part of templates[i<0?0:1]){
    const m=new THREE.Mesh(part.geometry,override??materials[part.material]);m.castShadow=m.receiveShadow=!override;group.add(m);
   }
   if(level?.liner){
    panel??=linerGeometry(THREE);
    const m=new THREE.Mesh(panel,override??finish(level.liner.color));
    m.name='liner';m.userData.role='liner';m.scale.y=level.liner.thicknessMm;
    m.castShadow=m.receiveShadow=!override;group.add(m);
   }
   root.add(group);
  }
  return root;
 },dispose(){
  for(const groups of cached.values())for(const parts of groups)for(const p of parts)p.geometry.dispose();
  cached.clear();materials.forEach(m=>m.dispose());retainFinishes(new Set());panel?.dispose();panel=null;
 }};
}
