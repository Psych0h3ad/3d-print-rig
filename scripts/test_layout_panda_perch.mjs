// Layout envelopes and rendered contacts for the two BIQU rack designs.
import assert from 'node:assert/strict';
import * as T from '../site/viewer/vendor-r180/three.module.js';
import {BAMBU,PANDA_PERCH,getBambu} from '../site/layout/layout-bambu.mjs';
import {openLid} from '../site/layout/layout-model-parts.mjs';
import {createLayoutEquipmentLoader} from '../site/layout/layout-machine-loader.mjs';
import {createStation} from '../site/layout/layout-stations.mjs';
import {createDefaultLayout,createDesk,createShelf,applyAction,deriveScene,lidClearance,
  serializeLayout,parseLayout,validatePlacement} from '../site/layout/layout-state.mjs';
import {proposePlacement} from '../site/layout/layout-placement.mjs';

const load=createLayoutEquipmentLoader({delegate(){assert.fail('No remote model');}});
const rows=[...BAMBU,...PANDA_PERCH].map(m=>({...m,widthMm:m.dimensionsMm.width,
  depthMm:m.dimensionsMm.depth,heightMm:m.dimensionsMm.height}));
const close=(a,b)=>assert(Math.abs(a-b)<.001,a+' != '+b+' mm');
const hosts=['p1p','p1s','x1c','x1e','h2s','h2d','h2c'];
const presets=['','-1-ams','-2-ams','-1-ams-2-pro','-2-ams-2-pro'];
assert.deepEqual(PANDA_PERCH.map(p=>p.id).sort(),hosts.flatMap(h=>presets.map(s=>'bambu-'+h+'-perch'+s)).sort());
for(const h of ['a1','h2d-pro','x1','x2d','p2s'])assert.equal(getBambu('bambu-'+h+'-perch'),undefined);
const desk=createStation('station-panda');
const start=createDefaultLayout({furniture:[desk]},rows);
const printer=(machineId,parentId='station')=>({id:'host',machineId,configurationId:null,
  attachment:{parentId,surfaceId:parentId?'top':'floor',xMm:0,zMm:0,yawDeg:0}});
const add=(s,p)=>applyAction(s,{type:'ADD_PRINTER',printer:p},rows);
const change=(s,patch)=>applyAction(s,{type:'UPDATE_PRINTER',id:'host',patch},rows);
const reject=(fn,code)=>assert.throws(fn,e=>e.errors?.some(x=>x.code===code));
let triangles=0,feet=0;
for(const m of PANDA_PERCH){
  const {id,perch:p,dimensionsMm:d}=m;
  const asset=await load(id);
  try{
    const root=asset.root;
    const bounds=node=>new T.Box3().setFromObject(node,true);
    const box=bounds(root);
    close(box.min.x*1000,-d.width/2);close(box.max.x*1000,d.width/2);
    close(box.min.z*1000,-d.depth/2);close(box.max.z*1000,d.depth/2);
    close(box.max.y*1000,d.height);close(box.min.y*1000,0);
    assert.equal(d.width,p.h2?754:p.count===2?750:396);
    const feeders=root.children.filter(g=>g.userData.lid);
    assert.equal(feeders.length,p.count);
    const rack=root.children.find(g=>g.name.startsWith('BIQU Panda Perch'));
    const metal=bounds(rack);
    close((metal.max.y-metal.min.y)*1000,p.h2?145:135.5);
    close((metal.max.z-metal.min.z)*1000,p.h2?460:360.5);
    root.traverse(node=>{
      if(!node.isMesh)return;
      const g=node.geometry;
      assert.equal(g.attributes.normal.count,g.attributes.position.count);
      assert(g.attributes.position.array.every(Number.isFinite)&&g.attributes.normal.array.every(Number.isFinite));
      if(g.index)assert(g.index.array.every(i=>i<g.attributes.position.count));
      triangles+=(g.index?.count??g.attributes.position.count)/3;
    });
    for(const f of feeders){
      close(bounds(f).min.y*1000,metal.max.y*1000);
      const {width,depth}=getBambu('bambu-'+p.ams).dimensionsMm;
      for(const sx of [-1,1])for(const sz of [-1,1]){
        // Cast from just above each centre to the actual solid top of the rail.
        const origin=f.position.clone().add(new T.Vector3(sx*(width/2-25)*.001,.001,sz*(depth/2-25)*.001));
        const hit=new T.Raycaster(origin,new T.Vector3(0,-1,0)).intersectObject(rack)[0];
        assert(hit,id);close(hit.distance*1000,1);feet++;
      }
    }
    if(p.h2){
      const x=[],z=[];
      for(const mesh of root.children.filter(c=>c.isMesh)){
        const a=mesh.geometry.attributes.position;
        for(let i=0;i<a.count;i++)if(a.getY(i)===0){x.push(a.getX(i)*1000);z.push(a.getZ(i)*1000);}
      }
      close(Math.min(...x),-236);close(Math.max(...x),236);close(Math.min(...z),-230);close(Math.max(...z),223);
    }
    const mounted=add(start,printer(id));
    assert.deepEqual(validatePlacement(mounted,rows),[]);
    const placement=deriveScene(mounted,rows).printers[0];
    assert.deepEqual(placement.verticalRangeMm,[761,761+d.height]);
    if(!p.count){assert.equal(lidClearance(id,0),undefined);continue;}
    const opened=change(mounted,{lidAngle:90});
    assert.deepEqual(parseLayout(serializeLayout(opened,rows),rows),opened);
    assert.deepEqual(change(opened,{machineId:p.base}),add(start,printer(p.base)));
    openLid(root,90);
    const raised=bounds(root),[up,rear,front]=lidClearance(id,90);
    assert(raised.max.y>box.max.y&&raised.max.y*1000<=d.height+up+.001);
    assert(raised.min.z*1000>=-d.depth/2-rear-.001&&raised.max.z*1000<=d.depth/2+front+.001);
    assert.deepEqual(deriveScene(opened,rows).printers[0].verticalRangeMm,[761,761+d.height+up]);
  }finally{asset.dispose();}
}
assert.equal(feet,168);
const stack='bambu-h2d-perch-2-ams-2-pro',full=add(start,printer(stack));
const spec={type:'add',kind:'printer',machineId:stack,id:'host',parentId:'station',surfaceId:'top',xMm:0,zMm:0,yawDeg:0,snapMm:0};
for(const key of ['station-panda','station-naked']){
  const state=createDefaultLayout({furniture:[createStation(key)]},rows);
  assert(proposePlacement(state,spec,rows).valid);
  assert(!proposePlacement(state,{...spec,xMm:10},rows).valid);
}
reject(()=>change(full,{attachment:{xMm:10}}),'SURFACE_OVERHANG');
const generic=createDefaultLayout({furniture:[createDesk({id:'station',widthMm:490,depthMm:510,heightMm:761})]},rows);
reject(()=>add(generic,printer(stack)),'SURFACE_OVERHANG');
const low=createDefaultLayout({room:{...start.room,wallHeightMm:1800},furniture:[desk]},rows);
reject(()=>change(add(low,printer(stack)),{lidAngle:90}),'ROOM_HEIGHT_EXCEEDED');
const rack=createShelf({id:'station',depthMm:600,heightMm:950,levels:[{id:'top',topMm:100},{id:'upper',topMm:950}]});
const shelf=createDefaultLayout({furniture:[rack]},rows);
reject(()=>add(shelf,printer(stack)),'SHELF_BOARD_INTERSECTION');
const peer=printer('bambu-p1s',null);peer.id='peer';peer.attachment.xMm=530;
const crowded=createDefaultLayout({printers:[peer,printer('bambu-h2d',null)]},rows);
reject(()=>change(crowded,{machineId:stack}),'ENVELOPE_OVERLAP');
console.log(JSON.stringify({kits:PANDA_PERCH.length,triangles,feet,stations:2}));
