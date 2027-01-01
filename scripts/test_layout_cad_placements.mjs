// Static room-planning contracts. No GLB, network, browser or native CAD step.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from '../site/viewer/vendor-r180/three.module.js';
import {CAD_PLACEMENTS,DESKTOP_PRINTERS,getDesktopPrinter} from '../site/layout/layout-desktop-printers.mjs';
import {createLayoutEquipmentLoader} from '../site/layout/layout-machine-loader.mjs';
import {needsEquipmentPreview} from '../site/layout/layout-equipment-preview.mjs';
import {createDefaultLayout,createDesk,createCatalog,deriveScene,parseLayout,serializeLayout} from '../site/layout/layout-state.mjs';
import {proposePlacement} from '../site/layout/layout-placement.mjs';
import {createLayoutUI} from '../site/layout/layout-ui.mjs';
import {createLayoutTranslator,supportedLanguages} from '../site/layout/layout-i18n.mjs';
import {TestDocument} from './fixtures/layout_ui_dom.mjs';

const read=file=>readFileSync(new URL('../site/'+file,import.meta.url),'utf8');
const references=JSON.parse(read('references/index.json')).machines;
const existing=JSON.parse(read('layout/layout-catalog.json')).machines;
const expected=['tridex','legacy','salad180','tri120','velta'];
assert.deepEqual(CAD_PLACEMENTS.map(row=>row.variant),expected);
const app=read('layout/layout-app.mjs');
assert.match(app,/\.\.\.DESKTOP_PRINTERS,\.\.\.CAD_PLACEMENTS/);
const link=app.slice(app.indexOf('const requested=new URLSearchParams('),app.indexOf("document.body.dataset.layoutReady='true'"));
assert.ok(link.includes('ui.openPrinterCatalog('));
const open=new Function('window','raw','equipmentRows','ui',link);
const requested=[];
for(const id of [...CAD_PLACEMENTS.map(r=>r.id),existing[0].id,'reference_missing','qidi-q2','reference_velta&catalog=reference_legacy']){
  open({location:{search:'?catalog='+id}},{machines:existing},[...DESKTOP_PRINTERS,...CAD_PLACEMENTS],
    {openPrinterCatalog:key=>requested.push(key)});
}
assert.deepEqual(requested,[...CAD_PLACEMENTS.map(r=>r.id),existing[0].id]);

const sized=row=>({...row,widthMm:row.dimensionsMm.width,depthMm:row.dimensionsMm.depth,heightMm:row.dimensionsMm.height});
const rows=CAD_PLACEMENTS.map(sized);
const catalog=createCatalog([...existing.map(sized),...DESKTOP_PRINTERS.map(sized),...rows]);
const room=createDefaultLayout({furniture:[createDesk({id:'desk',widthMm:1200,depthMm:800,heightMm:750})]},catalog);
const fail=()=>assert.fail('Static preview attempted an external model load');
const load=createLayoutEquipmentLoader({delegate:fail,download:fail,parse:fail});
const plans=new Map(),triangles={};
const near=(a,b,what)=>assert(Math.abs(a-b)<.002,what+' '+a+' vs '+b);

for(const row of rows){
  const source=references.find(m=>m.rig===row.id);
  assert(source);
  assert.equal(getDesktopPrinter(row.id).id,source.rig);
  assert.equal(row.label,source.label);
  assert.equal(row.source,source.source);
  assert.equal(row.sourceURL,source.url);
  assert.equal(row.licenseURL,source.licenseUrl);
  assert.equal(row.license,source.license);
  assert.equal(row.frameOnly,row.variant==='velta');
  assert(!row.fullScene&&!row.model&&!row.configurationId);
  const [w,d,h]=source.dimensionsMM;
  for(const [actual,ref] of [[row.widthMm,w],[row.depthMm,d],[row.heightMm,h]])near(actual,ref,row.id);
  const request={kind:'printer',id:'placed',machineId:row.id,xMm:0,zMm:0,yawDeg:90,snapMm:0};
  assert(!needsEquipmentPreview(request));
  for(const onDesk of [false,true]){
    const spec=onDesk?{...request,parentId:'desk',surfaceId:'top',fromSurface:true}:request;
    const initial=onDesk?room:createDefaultLayout();
    const result=proposePlacement(initial,spec,catalog);
    assert(result.valid,JSON.stringify(result.issues));
    const saved=serializeLayout(result.state,catalog);
    assert(!saved.includes('github.com'));
    const restored=parseLayout(saved,catalog);
    assert.equal(serializeLayout(restored,catalog),saved);
    assert(!needsEquipmentPreview(restored));
    assert.equal(restored.printers[0].machineId,row.id);
    assert.equal(restored.printers[0].configurationId,null);
    const item=deriveScene(restored,catalog).printers[0];
    assert.equal(item.positionM.y,onDesk?.75:0);
    assert.equal(item.yawRad,Math.PI/2);
    if(onDesk){
      plans.set(row.id,restored);
      assert(!proposePlacement(room,{...spec,fromSurface:false,zMm:401-w/2},catalog).valid);
    }
  }

  const model=await load(row.id);
  try{
    assert.equal(model.source.manufacturerCAD,false);
    assert.equal(model.profile,null);
    const box=new THREE.Box3().setFromObject(model.root);
    for(const [corner,coords] of [[box.min,[-w/2,0,-d/2]],[box.max,[w/2,h,d/2]]])
      corner.toArray().forEach((v,i)=>near(v*1000,coords[i],row.id+' axis '+i));
    assert(model.root.children.length<=3);
    assert.equal(!!model.root.getObjectByName('Glazing'),row.variant!=='legacy');
    let count=0;
    const colors=new Set();
    const center=new THREE.Box3(new THREE.Vector3(-.013,.22,.037),new THREE.Vector3(.023,.315,.068));
    for(const mesh of model.root.children){
      const {index,attributes:{position,color}}=mesh.geometry;
      assert(index&&position.count===color.count);
      count+=index.count/3;
      for(let i=0;i<position.count;i++){
        colors.add(new THREE.Color().fromBufferAttribute(color,i).getHex());
        if(row.frameOnly)assert(!center.containsPoint(new THREE.Vector3().fromBufferAttribute(position,i)));
      }
    }
    assert(count>200&&count<12000,row.id+' triangle budget '+count);
    triangles[row.variant]=count;
    const color={tridex:0xd60e00,legacy:0xc69f4a,salad180:0x99e98d,tri120:0x008000,velta:0xc00000}[row.variant];
    assert(colors.has(color));
    // Front (+Z) handle or LCD knob, including the offset on asymmetric cases.
    const [x,y]={tridex:[-20,567.5],legacy:[103,70],salad180:[17.58,46.35],tri120:[-95.5,177.04],velta:[-117,319.6]}[row.variant];
    const front=(x,y)=>new THREE.Raycaster(new THREE.Vector3(x/1000,y/1000,1),new THREE.Vector3(0,0,-1))
      .intersectObject(model.root,true)[0]?.point.z*1000;
    near(front(x,y),d/2,row.id+' front');
    if(row.variant==='tridex'){
      const shell=model.root.getObjectByName('Housing');
      for(const x of [-100,100]){
        const hit=new THREE.Raycaster(new THREE.Vector3(x/1000,.456,.10),new THREE.Vector3(0,0,-1))
          .intersectObject(shell)[0];
        near(hit.point.z*1000,35.2,'Tridex cowling');
      }
    }
  }finally{model.dispose();}
}

const searches=['IDEX','VORON Legacy','Salad Fork 180','Tri Zero 120','Doron Velta'];
for(const lang of supportedLanguages){
  const doc=new TestDocument(),container=doc.createElement('aside'),actions=[];
  doc.body.append(container);
  const t=createLayoutTranslator(lang);
  const ui=createLayoutUI({container,catalog:rows,t,onAction:a=>actions.push(a)});
  ui.update(room,null);
  const selector=container.querySelector('#layout-cad'),search=container.querySelector('#layout-catalog-search');
  assert.deepEqual(selector.options.map(o=>o.value),rows.map(r=>r.id));
  for(const [i,row] of rows.entries()){
    const expectedAction={kind:'printer',type:'add',machineId:row.id};
    selector.value=row.id;
    container.querySelector('[data-layout-command="layout.cad.add"]').click();
    assert.deepEqual(actions.pop(),expectedAction);
    assert(ui.openPrinterCatalog(row.id));
    assert.equal(actions.length,0);
    assert.equal(search.value,ui.catalogName(row.id));
    if(row.frameOnly)assert(search.value.includes(t('layout.cad.frame')));
    search.value=searches[i];search.dispatch('input');
    const matches=container.querySelectorAll('[data-catalog-id]').filter(b=>!b.hidden);
    assert.deepEqual(matches.map(b=>b.dataset.catalogId),[row.id]);
    matches[0].click();assert.deepEqual(actions.pop(),expectedAction);
    search.value='';search.dispatch('input');
    ui.update(plans.get(row.id),'placed');
    assert.equal(container.querySelector('[data-layout-source-link]').href,row.sourceURL);
    assert(container.querySelectorAll('a').some(a=>a.href===row.licenseURL));
    assert(container.textContent.includes(t(row.frameOnly?'layout.cad.velta':'layout.cad.notice')));
    assert(!container.querySelector('[data-layout-command="layout.detailed_view"]'));
    ui.update(room,null);
  }
  ui.dispose();
}
console.log(JSON.stringify({status:'PASS',scope:'Static CAD layout geometry, catalog, placement and save/load',triangles,languages:supportedLanguages.length}));
