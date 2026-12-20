import assert from 'node:assert/strict';
import * as S from '../site/layout/layout-state.mjs';
import * as G from '../site/layout/layout-groups.mjs';
import {arraySource,planArray} from '../site/layout/layout-array.mjs';
import {VAULT_SOLO_SLOTS,VAULT_SOLO_MACHINE_ID} from '../site/layout/layout-biqu-vault.mjs';

const catalog=S.createCatalog([
  {id:'printer',widthMm:200,depthMm:160,heightMm:300},
  {id:'bambu-ams',widthMm:368,depthMm:283,heightMm:224},
  {id:VAULT_SOLO_MACHINE_ID,widthMm:127,depthMm:258,heightMm:290}
]);
const pose=(xMm=0,zMm=0,yawDeg=0)=>({xMm,zMm,yawDeg});
const printer=(id,x,z,parentId=null,surfaceId=parentId?'top':'floor',yaw=0)=>({
  id,machineId:'printer',configurationId:'saved-print-profile',attachment:{parentId,surfaceId,...pose(x,z,yaw)}
});
const layout=(printers,furniture=[],room=S.createRoomRect())=>S.createDefaultLayout({printers,furniture,room},catalog);
const plan=(s,id,options={})=>planArray(arraySource(s,id,catalog),{columns:2,rows:1,gapX:50,gapZ:75,dx:1,dz:1,...options});
const check=(result)=>{
  assert(result.valid,result.code);
  assert.deepEqual(S.parseLayout(S.serializeLayout(result.state,catalog),catalog),result.state);
  assert.deepEqual(S.validatePlacement(result.state,catalog),[]);
  return result.state;
};
const reject=(result,code)=>{
  assert.equal(result.code,code);assert.equal(result.valid,false);assert(!result.state);
};
const single=layout([printer('array-1',0,0,null,'floor',90)]);
const original=S.serializeLayout(single,catalog);
for(const dx of [-1,1])for(const dz of [-1,1]){
  const r=plan(single,'array-1',{columns:3,rows:2,dx,dz});
  const s=check(r);
  assert.deepEqual([r.width,r.depth,r.copies],[580,475,5]);
  assert.equal(s.printers.length,6);
  assert.equal(new Set(s.printers.map(p=>p.id)).size,6);
  assert.deepEqual(s.printers.at(-1).attachment,{parentId:null,surfaceId:'floor',...pose(dx*420,dz*275,90)});
  assert(s.printers.every(p=>p.configurationId==='saved-print-profile'));
}
assert.equal(S.serializeLayout(single,catalog),original);
for(const opts of [{gapX:-1},{gapZ:NaN},{columns:1.5},{rows:0},{dx:0},{dz:Infinity}]){
  reject(plan(single,'array-1',opts),'NUMBER_OUT_OF_RANGE');
}
reject(plan(single,'array-1',{columns:1}),'ARRAY_MIN');
reject(plan(single,'array-1',{columns:1001}),'PRINTER_COUNT');
reject(plan(single,'array-1',{columns:20}),'ROOM_OUT_OF_BOUNDS');
reject(plan(layout([printer('p',0,0),printer('q',250,0)]),'p'),'ENVELOPE_OVERLAP');
const notch=layout([printer('p',-180,550)],[],S.createRoomL());
reject(plan(notch,'p',{gapX:160}),'ROOM_OUT_OF_BOUNDS');
const door={id:'door-1',type:'door',wallIndex:1,offsetMm:600,widthMm:900,heightMm:2100,sillMm:0,hinge:'left',openAngleDeg:90};
reject(plan(layout([printer('p',900,-600)],[],S.createRoomRect({openings:[door]})),'p',{gapX:450}),'DOOR_SWING_OBSTRUCTED');
const distant=layout([printer('p',0,0),printer('a',1000,500),printer('b',1000,500)]);
assert(plan(distant,'p').valid);
const shelf=S.createShelf({id:'rack',pose:pose(0,0,90)});
const onBoard=layout([printer('p',-300,0,'rack','level-2')],[shelf]);
const three=check(plan(onBoard,'p',{columns:3,gapX:100}));
assert(three.printers.every(p=>p.attachment.parentId==='rack'&&p.attachment.surfaceId==='level-2'));
assert.deepEqual(S.deriveScene(three,catalog).printers.map(p=>p.zMm),[300,0,-300]);
reject(plan(onBoard,'p',{columns:4,gapX:100}),'SURFACE_OVERHANG');
const racks=check(plan(onBoard,'rack'));
assert.equal(racks.printers[1].attachment.parentId,racks.furniture[1].id);
assert.equal(racks.printers[1].attachment.surfaceId,'level-2');
assert.equal(racks.furniture[1].pose.xMm,500);
reject(plan(onBoard,'rack',{columns:65}),'FURNITURE_COUNT');
const board=S.createDesk({id:'table',pose:pose(-400,-200,33)});
const unit=layout([printer('p',-200,0,'table')],[board]);
const local=arraySource(unit,'p',catalog);
assert.deepEqual([local.width,local.depth],[200,160]);
check(plan(unit,'p',{columns:3,gapX:10}));
const box={...printer('ams',-500,-550),machineId:'bambu-ams',lidAngle:90};
const lids=check(plan(layout([box]),'ams',{columns:1,rows:2}));
assert.equal(lids.printers[1].lidAngle,90);
assert.equal(lids.printers[1].attachment.zMm,-550+283+109+75);
const vault=S.createBiquVault('biqu-vault-main'),slot=VAULT_SOLO_SLOTS[0];
const solo={...printer('solo',slot.xMm,slot.zMm,vault.id,slot.id),machineId:VAULT_SOLO_MACHINE_ID};
const locked=layout([solo],[vault]);
assert.equal(arraySource(locked,'solo',catalog),null);
assert.equal(check(plan(locked,vault.id)).printers[1].attachment.surfaceId,slot.id);

const large=S.createRoomRect({widthMm:30000,depthMm:20000});
const group=G.createGroup(layout([printer('p',-100,0,'desk'),printer('other',900,20)],
  [S.createDesk({id:'desk'})],large),{id:'unit',name:'Row',memberIds:['desk','other']},catalog);
const rotated=G.transformGroup(group,'unit',{yawDeg:45},catalog);
const result=check(plan(rotated,'unit',{columns:2,rows:2}));
assert.equal(result.furniture.length,4);assert.equal(result.printers.length,8);
assert.deepEqual(result.groups.map(g=>g.label),['A','B','C','D']);
for(const [i,g] of result.groups.entries()){
  assert.equal(g.pose.yawDeg,45);
  assert(g.memberIds.includes(result.furniture[i].id));
  assert.equal(result.printers[2*i].attachment.parentId,result.furniture[i].id);
}
const max=layout([printer('p',-6000,-6000)],[],large);
assert.equal(check(plan(max,'p',{columns:40,rows:25})).printers.length,1000);
console.log('Grid placement passed: four corners, spacing, ownership, rotated unit, lids, blockers, serialization and 1,000 printers.');
