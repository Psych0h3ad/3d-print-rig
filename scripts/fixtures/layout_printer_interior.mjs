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
  }
  if(root.userData.frontPane){
    const pane=root.getObjectByName('Glazing').material,copy=pane.clone();
    assert.equal(copy.onBeforeCompile,pane.onBeforeCompile,row.id+' export glass');
    assert.equal(copy.customProgramCacheKey(),pane.customProgramCacheKey());
    copy.dispose();
  }
}
