import assert from 'node:assert/strict';
import * as THREE from '../../site/viewer/vendor-r180/three.module.js';

export function checkPrinterInterior(root,row){
  root.updateMatrixWorld(true);
  const solids=root.children.filter(o=>o.isMesh&&!o.material.transparent&&!o.material.isMeshBasicMaterial);
  for(const {material} of solids){
    const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <opaque_fragment>'};
    material.onBeforeCompile(shader);
    const {rigPlate,rigHead,rigRim}=shader.uniforms;
    if(row.category!=='printer'){
      assert(!rigPlate&&!rigHead&&!rigRim,row.id);
      continue;
    }
    const {x,y,z,w}=rigPlate.value;
    const head=rigHead.value;
    assert([x,y,z,w,...head.toArray()].every(Number.isFinite)&&w>85&&head.y>y,row.id);
    assert([0,1,2].includes(rigRim.value));
    assert.match(shader.fragmentShader,/uniform vec4 rigPlate;/);
    assert.equal(shader.fragmentShader.split('#include <opaque_fragment>').length,2);
    assert(Math.abs(head.x-root.userData.toolCenter[0]*1000)<.001,row.id);
    // Test the actual sheet, including printers with an offset build area.
    // Near the corners these rays also catch misregistration of the artwork.
    for(const [u,v] of [[0,0],[-1,-1],[1,-1],[-1,1],[1,1]]){
      const origin=new THREE.Vector3(x+u*(w-11),y+12,z+v*(w-22)).multiplyScalar(.001);
      const [hit]=new THREE.Raycaster(origin,new THREE.Vector3(0,-1,0),0,.013).intersectObjects(solids,false);
      assert(hit&&Math.abs(hit.point.y*1000-y)<.001&&hit.face.normal.y>.999,row.id+' print sheet '+[u,v]);
    }
    if(material!==solids[0].material)continue;
    // Probe the shape outside the usable square. Other hardware below the
    // sheet (such as the heater and wiper) must not count as a grip.
    const id=row.boxBase??row.id;
    function edge(dx,dz,present){
      const origin=new THREE.Vector3(x+dx,y+5,z+dz).multiplyScalar(.001);
      const hits=new THREE.Raycaster(origin,new THREE.Vector3(0,-1,0),0,.0051).intersectObjects(solids,false);
      assert.equal(hits.some(h=>Math.abs(h.point.y*1000-y)<.001),present,id+' edge '+[dx,dz]);
    }
    if(id.startsWith('bambu-')){
      edge(-w*.7,w+6,id.startsWith('bambu-h'));
      edge(0,w+6,!id.startsWith('bambu-h'));
      edge(w*.65,w+3,true);
      if(id==='bambu-a1-mini'){
        edge(-40,-w-4,true);edge(40,-w-4,true);edge(0,-w-4,false);
      }
    }else if(/^creality-k2(-pro|-plus)?$/.test(id)){
      edge(0,w+7,false);edge(w-13,w+4,true);edge(-w+13,w+4,true);
      edge(33.5,-w+3,false);edge(0,-w+3,true);
    }else if(id.startsWith('flashforge-')){
      edge(0,w+4,true);edge(w*.74,w+4,false);
    }else if(id.startsWith('axiloop-')){
      edge(0,w+3,false);edge(-w*.74,w+3,true);edge(w*.74,w+3,true);
    }else if(id!=='qidi-smart5'){
      edge(0,w+6,true);edge(-w*.74,w+6,false);
    }
    function front(dx,dy){
      const start=new THREE.Vector3(head.x+dx,head.y+dy,head.z+45).multiplyScalar(.001);
      const [hit]=new THREE.Raycaster(start,new THREE.Vector3(0,0,-1),0,.08).intersectObjects(solids,false);
      assert(hit,id+' head '+[dx,dy]);
      return hit.distance*1000;
    }
    if(/^creality-k2(-pro|-plus)?$|^qidi-q2c?$/.test(id))
      assert(front(0,-26)>front(17,-26)+9,id+' open nozzle arch');
    if(/^bambu-(x1|p[123])/.test(id))
      assert(front(0,-3)>front(20,-3)+2,id+' recessed intake');
    if(/^(flashforge|elegoo)-/.test(id)){
      const intake=id.startsWith('elegoo-')?-9:5;
      assert(front(0,intake)>front(18,intake)+1,id+' inset fan');
    }
  }
  if(root.userData.frontPane){
    const pane=root.getObjectByName('Glazing').material,copy=pane.clone();
    assert.equal(copy.onBeforeCompile,pane.onBeforeCompile,row.id+' export glass');
    assert.equal(copy.customProgramCacheKey(),pane.customProgramCacheKey());
    copy.dispose();
  }
}
