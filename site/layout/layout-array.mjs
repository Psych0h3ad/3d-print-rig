// A grid is one edit. Persist ordinary objects and support links, never a second plan format.
import {createCatalog,resolvePrinterEquipment,deriveScene, parseLayout, serializeLayout, validatePlacement, LIMITS} from './layout-state.mjs?v=42580aafc20640b30162';
import {bounds,transformPolygon} from './layout-geometry.mjs?v=129e07e8d3e2b008fab6';
import {materializeGroupLabels,nextGroupLabel} from './layout-group-labels.mjs?v=1ff84a0cf5540fd3184b';
import {rootPose} from './layout-group-data.mjs?v=402a86c4c0754fb6e10f';
import {doorPlan} from './layout-openings.mjs?v=d9067043b36a340dd901';

const all=scene=>[...scene.furniture,...scene.printers];
const axisValues=[-1,1];
const invalid=code=>({valid:false,code,blocked:new Set()});

// A table or rack owns its contents. Copying a single machine on a board
// instead uses the board's local axes and keeps the original level.
export function arraySource(state,id,catalog=[]){
  catalog=createCatalog(Array.isArray(catalog)?catalog:catalog.entries);
  const scene=deriveScene(state,catalog), group=state.groups?.find(g=>g.id===id);
  const roots=new Set(group?.memberIds??[id]);
  const furniture=state.furniture.filter(f=>roots.has(f.id));
  const printers=state.printers.filter(p=>roots.has(p.id)||roots.has(p.attachment.parentId));
  if(!furniture.length&&!printers.length)return null;
  const ids=new Set([...furniture,...printers].map(e=>e.id));
  const seat=!group&&!furniture.length?printers[0].attachment:null;
  const board=scene.surfaces.find(s=>s.parentId===(seat?.parentId??null)&&s.surfaceId===(seat?.surfaceId??'floor'));
  if(!board||board.fixedMount||board.capacity===1)return null;
  const mounted=board.parentId!==null;
  // Use support-local coordinates directly. Inverting a world rotation here
  // would introduce a false fraction of a millimetre into repeated spacing.
  const project=(e,layout)=>!mounted?e.worldEnvelopeMm:transformPolygon(
    resolvePrinterEquipment(layout,e.id,catalog).footprintMm,layout.printers.find(p=>p.id===e.id).attachment);
  const shown=e=>!mounted||e.parentId===board.parentId&&e.surfaceId===board.surfaceId;
  const shapes=all(scene).filter(shown).map(e=>({id:e.id,poly:project(e,state)}));
  const footprint=bounds(shapes.filter(e=>ids.has(e.id)).flatMap(e=>e.poly));
  const doors=mounted?[]:(state.room.openings??[]).filter(o=>o.type==='door').flatMap(o=>{
    const p=doorPlan(state.room,o);
    return p.obstructionVolumes?.map(v=>v.polygonMm)??[p.sweepPolygonMm];
  });
  return {state,catalog,group,printers,furniture,ids,shapes,doors,board,project,
    width:footprint.maxX-footprint.minX,depth:footprint.maxZ-footprint.minZ};
}

export function planArray(source,{columns,rows,gapX,gapZ,dx,dz}){
  if(!source)return invalid('UNKNOWN_ENTITY');
  const {state,catalog,group,printers,furniture,width,depth}=source;
  if(![columns,rows].every(n=>Number.isSafeInteger(n)&&n>0)||
     ![gapX,gapZ].every(n=>Number.isFinite(n)&&n>=0&&n<=LIMITS.maxDimensionMm)||
     ![dx,dz].every(n=>axisValues.includes(n)))return invalid('NUMBER_OUT_OF_RANGE');
  const copies=columns*rows-1;
  if(!copies)return invalid('ARRAY_MIN');
  if(state.printers.length+copies*printers.length>LIMITS.maxPrinters)return invalid('PRINTER_COUNT');
  if(state.furniture.length+copies*furniture.length>LIMITS.maxFurniture)return invalid('FURNITURE_COUNT');
  if(group&&state.groups.length+copies>LIMITS.maxGroups)return invalid('GROUP_LIMIT');

  const next={...(group?materializeGroupLabels(state):state),printers:[...state.printers],furniture:[...state.furniture]};
  if(group)next.groups=[...next.groups];
  const used=new Set([...all(state),...state.groups??[],...state.room.openings??[]].map(e=>e.id));
  const created=new Set();
  let serial=0;
  function allocate(){
    let id;do{id='array-'+(++serial);}while(used.has(id));
    used.add(id);created.add(id);return id;
  }
  for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){
    if(!i&&!j)continue;
    const x=dx*i*(width+gapX),z=dz*j*(depth+gapZ);
    const translate=p=>({...p,xMm:p.xMm+x,zMm:p.zMm+z});
    const names=new Map([...source.ids].map(old=>[old,allocate()]));
    for(const f of furniture)next.furniture.push({...f,id:names.get(f.id),pose:translate(f.pose)});
    for(const p of printers){
      const a=p.attachment;
      next.printers.push({...p,id:names.get(p.id),attachment:names.has(a.parentId)?
        {...a,parentId:names.get(a.parentId)}:translate(a)});
    }
    if(group){
      // Rebase once on the actual pose, including any earlier rotations.
      const memberIds=group.memberIds.map(old=>names.get(old)),pose=translate(group.pose);
      next.groups.push({...group,id:allocate(),label:nextGroupLabel(next),pose,originPose:pose,memberIds,
        memberPoses:memberIds.map(id=>({id,pose:rootPose(next,id)}))});
    }
  }
  try{
    const text=serializeLayout(next,catalog);
    if(new TextEncoder().encode(text).length>2*1024*1024)return invalid('FILE_TOO_LARGE');
    const candidate=parseLayout(text,catalog),scene=deriveScene(candidate,catalog);
    const additions=all(scene).filter(e=>created.has(e.id)).map(e=>({id:e.id,poly:source.project(e,candidate)}));
    // Unrelated warnings in an imported plan must not veto a clean copy.
    const issues=validatePlacement(candidate,catalog).filter(w=>w.entityIds.some(id=>created.has(id)));
    const blocked=new Set(issues.flatMap(w=>w.entityIds.filter(id=>created.has(id))));
    return {valid:!issues.length,state:issues.length?null:candidate,code:issues[0]?.code,blocked,additions,copies,
      width:columns*width+(columns-1)*gapX,depth:rows*depth+(rows-1)*gapZ};
  }catch(error){
    if(!error.errors)throw error;
    return invalid(error.errors[0]?.code??'INVALID_ACTION');
  }
}

// Render only registered plan polygons in the dialog. No model or renderer clones.
export function openArrayDialog({state,catalog,id,title,t}){
  const source=arraySource(state,id,catalog);
  if(!source)return Promise.resolve(null);
  const el=(tag,cls,text)=>{
    const node=document.createElement(tag);
    if(cls)node.className=cls;
    if(text!=null)node.textContent=text;
    return node;
  };
  const dialog=el('dialog','layout-array'),form=el('form'),head=el('header');
  const heading=el('h2','',t('layout.array.title'));
  heading.id='layout-array-title';dialog.setAttribute('aria-labelledby',heading.id);
  head.append(heading,el('span','',title));
  const body=el('div','array-body'),preview=el('section','array-preview'),controls=el('div','array-controls');
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('role','img');svg.setAttribute('aria-label',t(source.board.parentId?'layout.array.board':'layout.array.plan'));
  const dimensions=el('strong','array-size'),legend=el('div','array-legend');
  for(const [cls,key] of [['anchor','layout.array.original'],['copy','layout.array.copies'],['bad','layout.array.conflict']])
    legend.append(el('span',cls,t(key)));
  preview.append(el('div','array-caption',svg.getAttribute('aria-label')),svg,dimensions,legend);
  const button=(text,run)=>{
    const b=el('button','',text);b.type='button';b.addEventListener('click',run);return b;
  };
  const presets=el('div','array-presets'),params=el('div','array-params'),fields={};
  function field(name,key,value,spacing=false){
    const label=el('label','',t(key)),input=el('input');
    input.name=name;input.type='number';input.required=true;input.value=value;
    input.min=spacing?'0':'1';input.step=spacing?'any':'1';input.max=spacing?LIMITS.maxDimensionMm:LIMITS.maxPrinters;
    const wrap=el('div','array-input');wrap.append(input);
    if(spacing)wrap.append(el('span','','mm'));
    label.append(wrap);params.append(label);fields[name]=input;
  }
  field('columns','layout.array.columns',2);
  field('rows','layout.array.rows',1);
  field('gapX','layout.array.gapX',50,true);
  field('gapZ','layout.array.gapZ',50,true);
  for(const [c,r] of [[2,1],[3,1],[2,2],[3,2]]){
    const b=button(c+' × '+r,()=>{fields.columns.value=c;fields.rows.value=r;refresh();});
    b.match=p=>p.columns===c&&p.rows===r;
    presets.append(b);
  }

  let dx=1,dz=1,candidate=null;
  const anchors=el('div','array-anchors'),anchorTitle=el('strong','',t('layout.array.anchor'));
  anchors.setAttribute('role','group');anchors.setAttribute('aria-label',anchorTitle.textContent);
  for(const [x,z,key] of [[1,1,'layout.array.tl'],[-1,1,'layout.array.tr'],[1,-1,'layout.array.bl'],[-1,-1,'layout.array.br']]){
    const b=button('',()=>{dx=x;dz=z;refresh();});
    b.title=t(key);b.setAttribute('aria-label',b.title);
    for(const a of [1,-1])for(const bX of [1,-1])b.append(el('i',x===bX&&z===a?'origin':''));
    b.match=()=>dx===x&&dz===z;
    anchors.append(b);
  }
  controls.append(presets,params,anchorTitle,anchors,el('p','',t('layout.array.hint')));
  body.append(preview,controls);
  const foot=el('footer'),notice=el('div','array-result'),apply=el('button','layout-primary',t('layout.array.apply'));
  notice.setAttribute('role','status');notice.setAttribute('aria-live','polite');
  const suggest=button(t('layout.array.find'),()=>{
    const p=readFields();
    for(const [x,z] of [[-dx,dz],[dx,-dz],[-dx,-dz]]){
      if(x!==dx&&p.columns===1||z!==dz&&p.rows===1)continue;
      if(planArray(source,{...p,dx:x,dz:z}).valid){
        dx=x;dz=z;refresh();apply.focus();return;
      }
    }
    suggest.hidden=true;
    notice.textContent=t('layout.array.full');
  });
  const cancel=button(t('layout.cancel'),()=>dialog.close());
  apply.type='submit';foot.append(notice,suggest,cancel,apply);form.append(head,body,foot);dialog.append(form);

  function polygon(poly,cls){
    const shape=document.createElementNS(svg.namespaceURI,'polygon');
    shape.setAttribute('points',poly.map(p=>p.join(',')).join(' '));
    shape.setAttribute('class',cls);svg.append(shape);
  }
  function draw(result){
    svg.replaceChildren();
    const outline=source.board.polygonMm,extra=result.additions??[];
    const b=bounds([...outline,...extra.flatMap(e=>e.poly)]),w=b.maxX-b.minX,h=b.maxZ-b.minZ,pad=Math.max(w,h)*.065;
    svg.setAttribute('viewBox',[b.minX-pad,b.minZ-pad,w+2*pad,h+2*pad].join(' '));
    polygon(outline,'area');
    for(const poly of source.doors)polygon(poly,'door');
    for(const item of source.shapes)if(!source.ids.has(item.id))polygon(item.poly,'other');
    for(const item of source.shapes)if(source.ids.has(item.id))polygon(item.poly,'anchor');
    for(const item of extra)polygon(item.poly,result.blocked.has(item.id)?'bad':'copy');
    dimensions.textContent=extra.length?Number(result.width.toFixed(2))+' × '+Number(result.depth.toFixed(2))+' mm':'';
  }
  const readFields=()=>Object.fromEntries(Object.entries(fields).map(([key,f])=>[key,f.valueAsNumber]));
  function refresh(){
    const p=readFields();
    for(const b of [...presets.children,...anchors.children])b.setAttribute('aria-pressed',String(b.match(p)));
    candidate=null;apply.disabled=true;
    const result=planArray(source,{...p,dx,dz});
    draw(result);
    suggest.hidden=!result.blocked.size;
    notice.dataset.valid=String(result.valid);
    if(!result.valid){
      notice.textContent=result.code==='DOOR_SWING_OBSTRUCTED'?t('layout.warning.DOOR_SWING_OBSTRUCTED'):t('layout.error.'+result.code);
      return;
    }
    candidate=result.state;
    const unit=source.group?'layout.array.summary':source.furniture.length?'layout.array.items':'layout.array.machines';
    notice.textContent=t(unit,{count:result.copies,total:result.copies+1});
    apply.disabled=false;
  }
  form.addEventListener('input',refresh);
  form.addEventListener('submit',event=>{
    event.preventDefault();refresh();
    if(candidate)dialog.close('apply');
  });
  refresh();
  document.body.append(dialog);
  return new Promise(resolve=>{
    dialog.addEventListener('close',()=>{dialog.remove();resolve(dialog.returnValue==='apply'?candidate:null);},{once:true});
    dialog.showModal();fields.columns.focus();fields.columns.select();
  });
}
