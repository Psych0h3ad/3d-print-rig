import * as THREE from '../viewer/vendor-r180/three.module.js';
import {DEFAULT_ROOM_APPEARANCE, WALL_FINISHES, FLOOR_FINISHES} from './layout-finishes.mjs?v=001b62f9728770a12303';

// UVs are metres, independent of room size. These are small, deterministic
// procedural swatches, not external images or measurements of building materials.
const SWATCHES = {
  paint: {metres:[.4,.4], color:[223,225,229], roughness:.94, relief:.00025},
  linen: {metres:[.16,.16], color:[203,193,177], roughness:.97, relief:.00045},
  stripe: {metres:[.12,.32], color:[178,187,198], roughness:.93, relief:.0002},
  oak: {metres:[1.8,1.08], color:[174,143,124], roughness:.82, relief:.0003},
  concrete: {metres:[.8,.8], color:[164,168,173], roughness:.96, relief:.0004},
  tile: {metres:[.6,.6], color:[205,208,212], roughness:.81, relief:.00025},
};
export function resolveSurfaceAppearance(value) {
  return {wall:WALL_FINISHES.includes(value?.wall)?value.wall:DEFAULT_ROOM_APPEARANCE.wall,
    floor:FLOOR_FINISHES.includes(value?.floor)?value.floor:DEFAULT_ROOM_APPEARANCE.floor};
}
const TAU = Math.PI*2;
const noise = (x,y) => {
  let n=Math.imul(x+11,374761393)^Math.imul(y+19,668265263);
  n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295-.5;
};
function swatch(key,anisotropy) {
  const spec=SWATCHES[key],size=256,data=new Uint8Array(size*size*4);
  const colors=spec.color,lower=99-Math.min(...colors);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=x/size,v=y/size,grain=noise(x,y);
    const cloud=Math.sin(TAU*u)*Math.cos(TAU*v)+.4*Math.sin(TAU*(3*u+2*v));
    let shade=cloud*1.3+grain*5;
    if(key==='linen')shade+=((x%4<2?1:-1)+(y%4<2?1:-1))*5+grain*6;
    if(key==='stripe')shade+=(x<size/2?1:-1)*15;
    if(key==='concrete')shade=cloud*5+grain*12+noise(x>>2,y>>2)*4;
    if(key==='oak'){
      const board=Math.floor(v*6),t=v*6-board,along=(u+[0,.44,.17,.7,.29,.81][board])%1;
      const grainLine=t*9+Math.sin(TAU*along)*(.34+.25*Math.sin(t*9))+board*4.66;
      shade=noise(board,4)*24+Math.sin(TAU*grainLine)*4+Math.cos(TAU*grainLine*1.73)*2
        +grain*6+noise(x>>4,y)*4+Math.cos(TAU*(along+board/9))*3;
      if(t<.018||along<.004)shade-=28;
      else if(t>.97)shade+=6;
    }
    if(key==='tile'){
      const edge=Math.min(u,v,1-u,1-v);
      shade=edge<.005?-44:cloud*3+grain*3;
    }
    shade=Math.max(shade,lower);
    const i=(y*size+x)*4;
    for(let c=0;c<3;c++)data[i+c]=Math.max(0,Math.min(255,Math.round(colors[c]+shade)));
    data[i+3]=255;
  }
  const texture=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);
  texture.name=`layout-swatch-${key}`;texture.colorSpace=THREE.SRGBColorSpace;
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(1/spec.metres[0],1/spec.metres[1]);
  texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps=true;texture.anisotropy=anisotropy;texture.needsUpdate=true;
  return texture;
}
function contactTexture() {
  const size=128,data=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=Math.abs((x+.5)/size*2-1),v=Math.abs((y+.5)/size*2-1);
    const fade=Math.max(0,Math.min(1,(1-Math.max(u,v))*7));
    const i=(y*size+x)*4;data[i]=data[i+1]=data[i+2]=255;
    data[i+3]=Math.round(255*Math.exp(-2.8*(u**4+v**4))*fade*fade);
  }
  const texture=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);
  texture.name='layout-envelope-contact';texture.colorSpace=THREE.SRGBColorSpace;
  texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps=true;texture.needsUpdate=true;return texture;
}

// One owner per renderer. Dragging or rebuilding meshes borrows these resources;
// only renderer teardown disposes them, including after a cancelled export.
export function createLayoutSurfaces({anisotropy=1}={}) {
  const cache=new Map(),textures=new Set();let disposed=false,contact;
  const own=material=>{material.userData.layoutSurfaceOwned=true;return material;};
  // Studio shading only. The room outline, wall openings, hit tests and
  // equipment dimensions stay in model space. Share one uniform per view.
  const edges={value:Array.from({length:32},()=>new THREE.Vector4())},count={value:0};
  // Soft highlights from the visible windows, independent of time and location.
  // At most 32 walls and 64 openings are accepted by the layout format.
  const panes={value:Array.from({length:64},()=>new THREE.Vector4())};
  const frames={value:Array.from({length:64},()=>new THREE.Vector3())},lights={value:0};
  function shadeEdges(walls){
    count.value=0;lights.value=0;
    for(const wall of walls){
      if(!wall.visible||!wall.userData.inward)continue;
      const [x,z]=wall.userData.innerPoint,[dx,dz]=wall.userData.along;
      edges.value[count.value++].set(x-dx/2,z-dz/2,dx,dz);
      if(!wall.userData.openingWall)continue;
      const [nx,nz]=wall.userData.inward;
      for(const pane of wall.children){
        if(pane.userData.openingRole!=='window-glass')continue;
        const i=lights.value++;
        panes.value[i].set(pane.position.x,pane.position.z,pane.scale.x*.5,pane.scale.y*.5);
        frames.value[i].set(nx,nz,pane.position.y);
      }
    }
  }
  function studio(material,floor){
    material.customProgramCacheKey=()=>floor?'layout-floor-1':'layout-wall-1';
    material.onBeforeCompile=shader=>{
      const v='varying vec3 roomPos; varying vec3 roomFace;\n';
      shader.vertexShader=v+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        roomPos=(modelMatrix*vec4(position,1.)).xyz;
        roomFace=normalize(mat3(modelMatrix)*normal);`);
      shader.uniforms.roomWalls=edges;
      shader.uniforms.wallCount=count;
      if(floor)Object.assign(shader.uniforms,{panes,frames,lights});
      const nearWall=`float d2=9.;
        for(int i=0;i<32;i++){
          if(i>=wallCount)break;
          vec2 ap=roomPos.xz-roomWalls[i].xy, ab=roomWalls[i].zw;
          if(abs(roomFace.y)<.5&&abs(dot(roomFace.xz,ab))<.001)continue;
          vec2 q=ap-ab*clamp(dot(ap,ab)/max(dot(ab,ab),1e-10),0.,1.);
          d2=min(d2,dot(q,q));
        }
        float d=sqrt(d2);`;
      const floorLight=nearWall+`diffuseColor.rgb*=1.-.35*exp(-6.*d)-.32*exp(-48.*d);
        float lightFalloff=0.;
        for(int i=0;i<64;i++){
          if(i>=lights)break;
          vec2 v=roomPos.xz-panes[i].xy,n=frames[i].xy;
          float across=dot(v,vec2(n.y,-n.x)),height=dot(v,n)*.92;
          vec2 span=panes[i].zw-abs(vec2(across-.45*height,height-frames[i].z));
          lightFalloff=max(lightFalloff,smoothstep(-.17,.17,min(span.x,span.y)));
        }
        diffuseColor.rgb*=1.+lightFalloff*vec3(.62,.52,.36);`;
      const wallLight=nearWall+`float h=max(0.,roomPos.y);
        float fade=1.-.32*exp(-3.8*h)-.26*exp(-19.*h)-.19*exp(-8.*d);
        vec3 paint=mix(vec3(.48,.56,.68),vec3(.99,1.,1.),abs(roomFace.z));
        diffuseColor.rgb*=paint*fade*(.89+.14*smoothstep(.1,2.5,h));
        if(abs(roomFace.y)>.8)diffuseColor.rgb=vec3(.075,.092,.132);`;
      const panesGL=floor?'uniform vec4 panes[64]; uniform vec3 frames[64]; uniform int lights;':'';
      shader.fragmentShader=v+panesGL+'uniform vec4 roomWalls[32]; uniform int wallCount;\n'+shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+(floor?floorLight:wallLight));
    };
  }
  function finish(key) {
    if(disposed)throw Error('Layout surfaces disposed');
    if(!Object.hasOwn(SWATCHES,key))throw Error('Unknown layout finish');
    if(!cache.has(key)){
      const map=swatch(key,anisotropy),spec=SWATCHES[key];textures.add(map);
      const m=own(new THREE.MeshStandardMaterial({map,bumpMap:map,bumpScale:spec.relief,
        roughness:spec.roughness,metalness:0,side:THREE.DoubleSide}));
      studio(m,FLOOR_FINISHES.includes(key));m.name=`layout-finish-${key}`;cache.set(key,m);
    }
    return cache.get(key);
  }
  function trim() {
    if(disposed)throw Error('Layout surfaces disposed');
    if(!cache.has('trim')){const m=own(new THREE.MeshStandardMaterial({color:'#495160',side:THREE.DoubleSide,roughness:.83,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));m.name='layout-baseboard';cache.set('trim',m);}
    return cache.get('trim');
  }
  function occlusion(kind='printer') {
    if(disposed)throw Error('Layout surfaces disposed');
    if(!['printer','furniture','foot'].includes(kind))throw Error('Unknown layout contact');
    const key=`contact-${kind}`;
    if(!cache.has(key)){
      if(!contact){contact=contactTexture();textures.add(contact);}
      const m=own(new THREE.MeshBasicMaterial({map:contact,color:'#161c29',transparent:true,
        opacity:kind==='furniture'?.23:kind==='foot'?.39:.36,depthWrite:false,
        polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
      m.name=`layout-envelope-${kind}`;cache.set(key,m);
    }
    return cache.get(key);
  }
  return {finish,trim,occlusion,shadeEdges,dispose(){if(disposed)return;disposed=true;
    for(const t of textures)t.dispose();for(const m of cache.values())m.dispose();textures.clear();cache.clear();}};
}

// Keep unit-box transforms (and the literal clear-room boundary) intact while
// mapping each face at its physical length. The wall owns this geometry only.
export function wallSurfaceGeometry(length,height,thickness) {
  const geometry=new THREE.BoxGeometry(1,1,1),uv=geometry.attributes.uv,n=geometry.attributes.normal;
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*(Math.abs(n.getX(i))>.5?thickness:length),
    uv.getY(i)*(Math.abs(n.getY(i))>.5?thickness:height));
  return geometry;
}
