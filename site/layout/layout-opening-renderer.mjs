import * as THREE from '../viewer/vendor-r180/three.module.js';
import {wallFrame,openingFrame,wallPanels,doorPlan} from './layout-openings.mjs?v=d9067043b36a340dd901';
import {wallSurfaceGeometry} from './layout-surfaces.mjs?v=232fce649e3361b51e21';

// Architectural planning geometry, in metres. The room polygon is the clear
// inner wall face; the 50 mm wall and the door hinge are outside that boundary.
const MM=.001,DEPTH=50;
const point=(f,d,n=0)=>[f.startMm[0]+f.along[0]*d+f.inward[0]*n,f.startMm[1]+f.along[1]*d+f.inward[1]*n];
const frameWidth=o=>Math.min(35,o.widthMm*.1,o.heightMm*.1);
// Two parallel tracks stay inside the 50 mm wall. The meeting stiles
// overlap in elevation when closed, and stack exactly at full travel.
function sashes(o){
  const w=frameWidth(o),clear=o.widthMm-2*w;
  if(!o.sash)return [[w,clear,-25]];
  const travel=(clear-w)/2,span=clear-travel,d=o.sash==='left'?0:travel;
  return [[w+d,span,-37],[w+d+(travel-2*d)*(1-o.sashOpen/100),span,-13]];
}
// The same static four-blade motif supplies the wall mesh and plan/PNG symbol.
// This is a generic planning representation, with no airflow or product data.
const fanBlade=[[.16,-.08],[.43,-.23],[.75,-.16],[.81,.1],[.54,.3],[.17,.16]];
const circle=(radius,segments=32)=>Array.from({length:segments},(_,i)=>{const a=i*Math.PI*2/segments;return [Math.cos(a)*radius,Math.sin(a)*radius];});
const rotate=([x,y],angle)=>[x*Math.cos(angle)-y*Math.sin(angle),x*Math.sin(angle)+y*Math.cos(angle)];

export function createLayoutOpeningRenderer({surfaces}){
  const boxGeometry=new THREE.BoxGeometry(1,1,1),geometries=new Set(),ventGeometries=new Map();let disposed=false;
  const frame=new THREE.MeshStandardMaterial({color:'#394354',roughness:.57,metalness:.21});frame.name='layout-opening-frame';
  const satin=new THREE.MeshStandardMaterial({color:'#9ba8af',roughness:.39,metalness:.27});
  const leaf=new THREE.MeshStandardMaterial({color:'#af7959',roughness:.78});leaf.name='layout-door-leaf';
  const glass=new THREE.MeshStandardMaterial({color:'#accff9',emissive:'#8ca6c4',roughness:.24,metalness:0,transparent:true,opacity:.55,depthWrite:false});glass.name='layout-window-glass';
  glass.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float sky=smoothstep(-.5,.5,vGlassHeight);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.32,.54,.8),sky);
      float stripe=vGlassX+.38*vGlassHeight;
      float shine=smoothstep(-.35,-.19,stripe)*(1.-smoothstep(-.19,-.16,stripe));
      totalEmissiveRadiance*=1.-sky*.72;
      totalEmissiveRadiance+=vec3(.12,.14,.15)*shine;`);
    const varying='varying float vGlassHeight,vGlassX;\n';
    shader.fragmentShader=varying+shader.fragmentShader;
    shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvGlassHeight=position.y;vGlassX=position.x;');
  };
  const ventRecess=new THREE.MeshStandardMaterial({color:'#23343d',roughness:.85});ventRecess.name='layout-vent-recess';
  const ventBlade=new THREE.MeshStandardMaterial({color:'#80939d',roughness:.66,metalness:.12});ventBlade.name='layout-vent-blade';
  function box(root,f,offset,bottom,width,height,depth,normal,mat,role,id){
    const mesh=new THREE.Mesh(boxGeometry,mat),p=point(f,offset+width/2,normal);
    mesh.position.set(p[0]*MM,(bottom+height/2)*MM,p[1]*MM);mesh.rotation.y=-Math.atan2(f.along[1],f.along[0]);mesh.scale.set(width*MM,height*MM,depth*MM);
    mesh.userData.openingRole=role;if(id)mesh.userData.openingId=id;mesh.receiveShadow=mat!==glass;root.add(mesh);return mesh;
  }
  function prism(root,polygon,bottom,height,mat,role,id){
    const shape=new THREE.Shape(polygon.map(([x,z])=>new THREE.Vector2(x*MM,-z*MM)));
    const geometry=new THREE.ExtrudeGeometry(shape,{depth:height*MM,bevelEnabled:false,steps:1,curveSegments:1});geometry.rotateX(-Math.PI/2);geometries.add(geometry);
    const mesh=new THREE.Mesh(geometry,mat);mesh.position.y=bottom*MM;mesh.userData.openingId=id;mesh.userData.openingRole=role;mesh.receiveShadow=true;root.add(mesh);return mesh;
  }
  function ventGeometry(role){
    if(!ventGeometries.has(role)){
      const contour=role==='vent-blade'?fanBlade:circle(role==='vent-hub'?.2:1);
      const shape=new THREE.Shape(contour.map(p=>new THREE.Vector2(...p)));
      if(role==='vent-ring')shape.holes.push(new THREE.Path(circle(.89).reverse().map(p=>new THREE.Vector2(...p))));
      const geometry=new THREE.ExtrudeGeometry(shape,{depth:1,bevelEnabled:false,steps:1,curveSegments:1});geometry.translate(0,0,-.5);
      ventGeometries.set(role,geometry);
    }
    return ventGeometries.get(role);
  }
  function vent(root,f,o,w){
    const width=o.widthMm-2*w,height=o.heightMm-2*w,radius=Math.min(width,height)*.44;
    box(root,f,w,o.sillMm+w,width,height,DEPTH,-25,ventRecess,'vent-panel',o.id);
    // Both faces remain recognizable. Symmetric extrusion depth avoids a
    // reflected mesh or negative scale when the room winding is reversed.
    for(const normal of [1,-DEPTH-1]){
      const p=point(f,o.widthMm/2,normal);
      const add=(role,mat,depth,angle=0)=>{
        const mesh=new THREE.Mesh(ventGeometry(role),mat);
        mesh.position.set(p[0]*MM,(o.sillMm+o.heightMm/2)*MM,p[1]*MM);
        mesh.rotation.y=-Math.atan2(f.along[1],f.along[0]);mesh.rotateZ(angle);mesh.scale.set(radius*MM,radius*MM,depth*MM);
        mesh.userData.openingId=o.id;mesh.userData.openingRole=role;mesh.receiveShadow=true;root.add(mesh);
      };
      add('vent-ring',frame,4);
      for(let i=0;i<4;i++)add('vent-blade',ventBlade,3,i*Math.PI/2);
      add('vent-hub',frame,6);
    }
  }
  function windowUnit(root,f,o,w){
    const base=o.sillMm+w,h=o.heightMm-2*w,parts=new Map();
    function bar(x,y,a,b,d,z,mat){
      if(!parts.has(mat))parts.set(mat,{p:[],n:[],ix:[]});
      const {p,n,ix}=parts.get(mat),offset=p.length/3;
      const {position,normal}=boxGeometry.attributes;
      const sign=Math.sign(f.along[0]*f.inward[1]-f.along[1]*f.inward[0]);
      for(let j=0;j<position.count;j++){
        p.push((x+a*(.5+position.getX(j)))*MM,(y-base+b*(.5+position.getY(j)))*MM,(sign*z+d*position.getZ(j))*MM);
        n.push(normal.getX(j),normal.getY(j),normal.getZ(j));
      }
      for(const j of boxGeometry.index.array)ix.push(offset+j);
    }
    const t=w*.84,g=w*.12;
    for(const [i,[x,a,z]]of sashes(o).entries()){
      const depth=o.sash?18:28;
      function surround(r,b,d,mat){
        for(const left of [x+r,x+a-r-b])bar(left,base+r,b,h-2*r,d,z,mat);
        for(const y of [base+r,base+h-r-b])bar(x+r+b,y,a-2*(r+b),b,d,z,mat);
      }
      surround(0,t,depth,satin);surround(t,g,10,frame);
      const inset=t+g;
      box(root,f,x+inset,base+inset,a-2*inset,h-2*inset,6,z,glass,'window-glass',o.id);
      if(i===1){
        const left=x+(o.sash==='left'?a-t:0),b=Math.min(120,h*.28);
        bar(left+.2*t,base+(h-b)/2,t*.6,b,2,z+10,frame);
        bar(left+.4*t,base+(h-b*.74)/2,t*.2,b*.74,1,z+11.5,satin);
      }
    }
    bar(w,o.sillMm,o.widthMm-2*w,w,2,-1,satin);
    for(const [mat,{p,n,ix}]of parts){
      const geo=new THREE.BufferGeometry();geometries.add(geo);
      geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
      geo.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));geo.setIndex(ix);
      const mesh=new THREE.Mesh(geo,mat);mesh.receiveShadow=true;
      mesh.position.set(f.startMm[0]*MM,base*MM,f.startMm[1]*MM);
      mesh.rotation.y=-Math.atan2(f.along[1],f.along[0]);
      mesh.userData.openingId=o.id;mesh.userData.openingRole='window-trim';root.add(mesh);
    }
  }
  function makeWall(room,index,finish){
    if(disposed)throw Error('Layout opening renderer disposed');
    const f=wallFrame(room,index),root=new THREE.Group();root.userData.openingWall=true;root.userData.wallIndex=index;
    root.userData.inward=[...f.inward];root.userData.innerPoint=point(f,f.lengthMm/2).map(v=>v*MM);
    for(const p of wallPanels(room,index)){
      const geometry=wallSurfaceGeometry(p.widthMm*MM,p.heightMm*MM,DEPTH*MM);geometries.add(geometry);
      const mesh=box(root,f,p.offsetMm,p.bottomMm,p.widthMm,p.heightMm,DEPTH,-DEPTH/2,finish,'wall-panel');mesh.geometry=geometry;mesh.userData.wallPanel={...p};
      // No baseboard crosses a floor-level door opening. Windows retain the
      // painted trim beneath their sill; this is borrowed surface material.
      if(p.bottomMm===0){const h=Math.min(75,room.wallHeightMm*.2,p.heightMm);
        const trim=box(root,f,p.offsetMm,0,p.widthMm,h,12,-5.8,surfaces.trim(),'baseboard');trim.userData.baseboard=true;
      }
    }
    for(const o of room.openings??[]){
      if(o.wallIndex!==index)continue;
      const f=openingFrame(room,o),w=frameWidth(o),s=o.sillMm,h=o.heightMm;
      box(root,f,0,s,w,h,DEPTH,-25,frame,'frame-jamb',o.id);
      box(root,f,o.widthMm-w,s,w,h,DEPTH,-25,frame,'frame-jamb',o.id);
      box(root,f,w,s+h-w,o.widthMm-2*w,w,DEPTH,-25,frame,'frame-head',o.id);
      if(o.type==='window'){
        box(root,f,w,s,o.widthMm-2*w,w,48,-26,frame,'frame-sill',o.id);
        windowUnit(root,f,o,w);
      }else if(o.type==='vent'){
        box(root,f,w,s,o.widthMm-2*w,w,DEPTH,-25,frame,'frame-sill',o.id);
        vent(root,f,o,w);
      }else{
        const plan=doorPlan(room,o),mesh=prism(root,plan.leafPolygonMm,0,h-plan.frameMm,leaf,'door-leaf',o.id);
        mesh.userData.doorMotion=plan.motion??'hinged';
        if(plan.motion==='sliding')prism(root,plan.railPolygonMm,s+h-plan.frameMm,plan.frameMm,frame,'door-track',o.id);
        else mesh.userData.hingeMm=[...plan.hingeMm];
      }
    }
    return root;
  }
  function clear(){for(const g of geometries)g.dispose();geometries.clear();}
  return {makeWall,clear,dispose(){if(disposed)return;disposed=true;clear();for(const g of ventGeometries.values())g.dispose();ventGeometries.clear();boxGeometry.dispose();frame.dispose();satin.dispose();leaf.dispose();glass.dispose();ventRecess.dispose();ventBlade.dispose();}};
}

// Both native top view and flat PNG use these same source-mm paths. Symbols
// remain present with 3D walls disabled. Hinged doors use the inward swing;
// sliding doors use their translated leaf, full track and direction arrow.
export function openingPlanPrimitives(room){
  const paths=[];
  const add=(role,pointsMm,openingId,closed=false)=>paths.push({role,pointsMm,openingId,closed});
  for(let i=0;i<room.polygonMm.length;i++){
    const f=wallFrame(room,i),spans=(room.openings??[]).filter(o=>o.wallIndex===i).map(o=>[o.offsetMm,o.offsetMm+o.widthMm]).sort((a,b)=>a[0]-b[0]);
    let end=0;
    for(const [a,b]of spans){if(a>end)add('wall',[point(f,end),point(f,a)]);end=Math.max(end,b);}
    if(end<f.lengthMm)add('wall',[point(f,end),f.endMm]);
  }
  for(const o of room.openings??[]){
    const f=openingFrame(room,o),w=frameWidth(o);
    for(const x of [0,o.widthMm-w])add('frame',[point(f,x),point(f,x+w),point(f,x+w,-DEPTH),point(f,x,-DEPTH)],o.id,true);
    if(o.type==='window'){
      for(const [x,a,z]of sashes(o))for(const n of [z+6,z-6])add('window-line',[point(f,x,n),point(f,x+a,n)],o.id);
    }else if(o.type==='vent'){
      add('vent-panel',[point(f,0),point(f,o.widthMm),point(f,o.widthMm,-DEPTH),point(f,0,-DEPTH)],o.id,true);
      // A conventional face-on fan badge identifies the elevated wall vent in
      // top view. Its centre stays on the opening's selectable wall span.
      const radius=Math.min(100,(o.widthMm-2*w)*.44),at=([x,y])=>point(f,o.widthMm/2+x*radius,-DEPTH/2+y*radius);
      add('vent-ring',circle(1).map(at),o.id,true);
      for(let i=0;i<4;i++)add('vent-blade',fanBlade.map(p=>at(rotate(p,i*Math.PI/2))),o.id,true);
      add('vent-hub',circle(.2).map(at),o.id,true);
    }else{
      const p=doorPlan(room,o);add('door-leaf',p.leafPolygonMm,o.id,true);
      if(p.motion==='sliding'){
        add('door-track',[p.railStartMm,p.railEndMm],o.id);
        const center=p.closedStartMm.map((v,i)=>(v+p.closedEndMm[i])/2),direction=f.along.map(v=>v*(p.slideDirection==='left'?-1:1));
        const length=Math.min(160,p.leafWidthMm*.25),head=length*.3;
        const back=center.map((v,i)=>v-direction[i]*length/2),tip=center.map((v,i)=>v+direction[i]*length/2);
        add('door-slide-direction',[back,tip],o.id);
        add('door-slide-arrow',[tip.map((v,i)=>v-direction[i]*head+f.inward[i]*head*.5),tip,tip.map((v,i)=>v-direction[i]*head-f.inward[i]*head*.5)],o.id);
      }else add('door-arc',p.arcMm,o.id);
    }
  }
  return paths;
}
export function drawOpeningPlan(ctx,{room,project,dark=false,pixelScale=1}){
  const paths=openingPlanPrimitives(room),scale=Math.max(1,Math.min(8,pixelScale));
  ctx.save();
  try{
    for(const p of paths){
      ctx.beginPath();p.pointsMm.forEach((v,i)=>{const xy=project(...v);if(!xy.every(Number.isFinite))throw Error('Invalid opening plan projection');i?ctx.lineTo(...xy):ctx.moveTo(...xy);});if(p.closed)ctx.closePath();
      ctx.strokeStyle=dark?'#d2e2e8':'#344c5a';ctx.lineWidth=(p.role==='wall'?1.5:1)*scale;
      if(p.closed){ctx.fillStyle=p.role==='door-leaf'?'#ad9475':p.role==='vent-ring'?'#23343d':p.role==='vent-blade'?'#80939d':dark?'#69808b':'#deded7';ctx.fill();}ctx.stroke();
    }
    return paths;
  }finally{ctx.restore();}
}
