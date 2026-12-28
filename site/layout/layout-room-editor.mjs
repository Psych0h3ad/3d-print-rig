import {createRoomPolygon} from './layout-state.mjs?v=42580aafc20640b30162';
const NS='http://www.w3.org/2000/svg',clone=p=>p.map(q=>q.slice());
const labels={
  en:['Floor area','Perimeter','Corner','Previous corner','Next corner'],
  ja:['床面積','外周','角','前の角','次の角'],
  es:['Superficie','Perímetro','Esquina','Esquina anterior','Esquina siguiente'],
  ko:['바닥 면적','둘레','모서리','이전 모서리','다음 모서리'],
  ru:['Площадь','Периметр','Угол','Предыдущий угол','Следующий угол'],
  de:['Grundfläche','Umfang','Ecke','Vorherige Ecke','Nächste Ecke'],
  'zh-Hans':['地面面积','周长','角点','上一个角点','下一个角点'],
  'zh-Hant':['地板面積','周長','角點','上一個角點','下一個角點'],
};
function measurements(points){
  const [x,z]=points[0];
  let twiceArea=0,perimeter=0;
  for(const [i,[ax,az]]of points.entries()){
    const [bx,bz]=points[(i+1)%points.length];
    twiceArea+=(ax-x)*(bz-z)-(bx-x)*(az-z);
    perimeter+=Math.hypot(bx-ax,bz-az);
  }
  return [Math.abs(twiceArea)/2e6,perimeter/1000];
}
function bounds(points){const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]);return {minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)};}
function closestEdge(points,p){let best={index:points.length-1,distance:Infinity,point:p};for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length],dx=b[0]-a[0],dz=b[1]-a[1],u=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz||1))),q=[a[0]+u*dx,a[1]+u*dz],d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(d<best.distance)best={index:i,distance:d,point:q};}return best;}

export async function openRoomEditor({room,file,t}){
  let imported=null;
  if(file){
    if(file.size>2*1024*1024)throw Object.assign(Error('Floorplan file too large'),{code:'FILE_TOO_LARGE'});
    const {parseFloorplanSVG}=await import('./layout-svg.mjs?v=3adfeddb419a789e2fe4');imported=await parseFloorplanSVG(await file.text());
    if(!imported?.candidates?.length)throw Object.assign(Error('No closed room outline'),{code:'SVG_NO_OUTLINE'});
  }
  if(!document.querySelector('[data-layout-room-editor-style]')){const link=document.createElement('link');link.rel='stylesheet';link.href=new URL('./layout-room-editor.css?v=110b89894669d75dd0bb',import.meta.url).href;link.dataset.layoutRoomEditorStyle='';document.head.append(link);}
  return new Promise(resolve=>{
    const dialog=document.createElement('dialog');dialog.className='layout-room-editor';
    const el=(tag,text,className)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(className)n.className=className;return n;};
    const button=(key,handler)=>{const b=el('button',key?t(key):'');b.type='button';b.addEventListener('click',handler);return b;};
    const title=el('h2',t('layout.roomEditor.title'));title.id='layout-room-editor-title';dialog.setAttribute('aria-labelledby',title.id);
    const intro=el('p',t('layout.roomEditor.intro'),'room-editor-intro');
    const toolbar=el('div',null,'room-editor-toolbar'),buttons={};
    const header=el('div',null,'room-editor-header');
    const icons={
      previous:'M15 6l-6 6 6 6',next:'M9 6l6 6-6 6',
      left:'M20 12H4m7-7-7 7 7 7',right:'M4 12h16m-7-7 7 7-7 7',up:'M12 20V4m-7 7 7-7 7 7',down:'M12 4v16m-7-7 7 7 7-7',
      close:'M6 6l12 12M18 6 6 18',undo:'M9 5 3 11l6 6M4 11h10a6 6 0 0 1 6 6v2',
      redo:'M15 5l6 6-6 6M20 11H10a6 6 0 0 0-6 6v2',
      fit:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5M9 9h6v6H9z',
      remove:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15m-8 4v7m4-7v7',
      edit:'M3 3l6 17 3-7 7-3zM12 13l7 7',add:'M3 6h6m6 0h6M9 3h6v6H9zM12 13v8m-4-4h8',
      pan:'M12 2v20M2 12h20M9 5l3-3 3 3m4 4 3 3-3 3M9 19l3 3 3-3M5 9l-3 3 3 3',
    };
    function tool(name,action,key='layout.roomEditor.'+name,label=t(key)){
      const b=button(null,action),icon=svgNode('svg',{viewBox:'0 0 24 24','aria-hidden':true});
      b.title=label;b.setAttribute('aria-label',b.title);b.dataset.roomTool=name;
      b.className=['edit','add','pan'].includes(name)?'room-mode':'room-icon';
      icon.append(svgNode('path',{d:icons[name]}));b.append(icon,el('span',b.title));
      return b;
    }
    let points=clone(room.polygonMm),mode='edit',selected=-1,drag=null,result=null,closed=false,scaleConfirmed=!file,confirmScaleCheckbox;
    const past=[],future=[],pointers=new Map();
    const snapshot=()=>({points:clone(points),mode,selected,view:{...view},scaleConfirmed});
    const save=(before=snapshot())=>{past.push(before);if(past.length>60)past.shift();future.length=0;error.textContent='';};
    function history(from,to){
      if(hold||!from.length||pointers.size)return;
      to.push(snapshot());({points,selected,mode,view,scaleConfirmed}=from.pop());
      if(confirmScaleCheckbox)confirmScaleCheckbox.checked=scaleConfirmed;
      applyButton.disabled=!scaleConfirmed;
      error.textContent='';draw();
    }
    function commitField(){
      const focused=document.activeElement;
      if(focused===width||focused===xInput||focused===zInput)focused.blur();
    }
    const setMode=value=>{if(!hold&&!pointers.size){mode=value;draw();}};
    const undo=tool('undo',()=>history(past,future)),redo=tool('redo',()=>history(future,past));
    const lang=document.documentElement?.lang||'en';
    const [areaLabel,perimeterLabel,cornerLabel,prevLabel,nextLabel]=labels[lang]||labels.en;
    const number=new Intl.NumberFormat(lang,{maximumFractionDigits:3,useGrouping:false});
    const summary=el('div',null,'room-editor-summary'),nav=el('div',null,'room-editor-nav');
    nav.setAttribute('role','group');nav.setAttribute('aria-label',t('layout.room_points'));
    const reading=(parent,label)=>{
      const box=el('div',null,'room-editor-reading'),value=el('strong');
      box.append(el('span',label),value);parent.append(box);return value;
    };
    const area=reading(summary,areaLabel),perimeter=reading(summary,perimeterLabel);
    const previous=tool('previous',()=>selectCorner(-1),null,prevLabel),next=tool('next',()=>selectCorner(1),null,nextLabel);
    nav.append(previous);
    const counter=reading(nav,cornerLabel);counter.setAttribute('aria-live','polite');
    nav.append(next);summary.append(nav);
    header.append(tool('close',()=>dialog.close(),'common.close'),title,undo,redo,summary);
    buttons.edit=tool('edit',()=>setMode('edit'),'layout.roomEditor.move');
    buttons.add=tool('add',()=>setMode('add'));
    buttons.pan=tool('pan',()=>setMode('pan'));
    const fresh=button('layout.roomEditor.new',()=>{if(hold||pointers.size||!points.length)return;save();points=[];selected=-1;setMode('draw');});
    toolbar.append(buttons.edit,buttons.add,buttons.pan,tool('fit',()=>{frame();draw();}));
    const controls=el('div',null,'room-editor-controls');
    const field=(key,value)=>{const label=el('label'),span=el('span',t(key)),input=el('input');input.type='number';input.inputMode='decimal';input.step='any';input.required=true;input.value=String(value);label.append(span,input);controls.append(label);return input;};
    const currentBounds=bounds(points),width=field('layout.roomEditor.width',currentBounds.maxX-currentBounds.minX);width.min='30';width.max='100000';
    if(file){const label=el('label',null,'room-editor-scale-confirm');confirmScaleCheckbox=el('input');confirmScaleCheckbox.type='checkbox';label.append(confirmScaleCheckbox,el('span',t('layout.roomEditor.confirmScale')));controls.append(label);confirmScaleCheckbox.addEventListener('change',()=>{scaleConfirmed=confirmScaleCheckbox.checked&&width.checkValidity()&&Number.isFinite(width.valueAsNumber);applyButton.disabled=!scaleConfirmed;updateSummary();});}
    const xInput=field('layout.roomEditor.x',0),zInput=field('layout.roomEditor.z',0),remove=tool('remove',()=>{if(hold||pointers.size||selected<0)return;if(points.length<=3){error.textContent=t('layout.roomEditor.minimum');return;}save();points.splice(selected,1);selected=-1;draw();});controls.append(remove);
    for(const input of [xInput,zInput]){input.min='-1000000';input.max='1000000';input.inputMode='text';}
    const hint=el('p',null,'room-editor-hint'),strip=el('div',null,'room-editor-strip');
    const pad=el('div',null,'room-editor-pad');
    pad.setAttribute('role','group');pad.setAttribute('aria-label',t('layout.touch.precision'));
    let increment=10,hold=null;
    const stepButton=el('button');stepButton.type='button';stepButton.dataset.roomTool='step';
    function showStep(){
      stepButton.textContent=increment+' mm';
      stepButton.setAttribute('aria-label',t('layout.touch.distance')+' '+stepButton.textContent);
    }
    showStep();
    stepButton.addEventListener('click',()=>{if(!hold){increment=increment===100?1:increment*10;showStep();}});
    function nudge(axis,sign){
      const point=points[selected],next=point[axis]+sign*increment;
      if(Math.abs(next)>1000000)return;
      point[axis]=next;revealCorner();draw();
    }
    function stopHold(cancel){
      if(!hold)return;
      const {timer,before}=hold;clearTimeout(timer);hold=null;
      if(cancel)({points,mode,selected,view}=before);
      else if(points[selected].some((v,i)=>v!==before.points[selected][i]))save(before);
      draw();
    }
    for(const [name,axis,sign]of [['left',0,-1],['up',1,-1],['down',1,1],['right',0,1]]){
      if(name==='down')pad.append(stepButton);
      const b=tool(name,event=>{
        if(event.detail!==0||hold||pointers.size||selected<0||!readyForCorner())return;
        const before=snapshot();nudge(axis,sign);
        if(points[selected][axis]!==before.points[selected][axis])save(before);
        draw();
      },'layout.touch.'+name);
      b.addEventListener('pointerdown',event=>{
        if(event.button!==0||hold||pointers.size||selected<0||!readyForCorner())return;
        b.setPointerCapture(event.pointerId);
        hold={id:event.pointerId,before:snapshot()};
        nudge(axis,sign);
        const repeat=()=>{if(hold){nudge(axis,sign);hold.timer=setTimeout(repeat,105);}};
        hold.timer=setTimeout(repeat,350);
      });
      for(const kind of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(kind,event=>{
        if(hold?.id===event.pointerId)stopHold(kind!=='pointerup');
      });
      b.addEventListener('contextmenu',event=>event.preventDefault());
      pad.append(b);
    }
    strip.append(hint,pad);
    const svg=document.createElementNS(NS,'svg');svg.classList.add('room-editor-canvas');svg.setAttribute('role','application');svg.setAttribute('aria-label',t('layout.roomEditor.canvas'));svg.tabIndex=0;
    const error=el('p',null,'room-editor-error');error.setAttribute('role','status');
    const notice=el('p',file?t('layout.roomEditor.svgScale'):t('layout.roomEditor.keys'),'room-editor-note');
    const compoundNotice=imported?.candidates.some(c=>c.source?.subpathCount>1)?el('p',t('layout.roomEditor.separateOutlines'),'room-editor-note'):null;
    const candidates=el('div',null,'room-editor-candidates');
    let view;
    const frame=()=>{const b=points.length?bounds(points):{minX:-2000,maxX:2000,minZ:-1500,maxZ:1500},w=Math.max(500,b.maxX-b.minX),h=Math.max(500,b.maxZ-b.minZ);view={x:b.minX-w*.15,z:b.minZ-h*.15,w:w*1.3,h:h*1.3};};
    function svgNode(tag,attrs){const n=document.createElementNS(NS,tag);for(const [key,value]of Object.entries(attrs))n.setAttribute(key,String(value));return n;}
    function updateWidth(){
      if(document.activeElement===width||!points.length)return;
      const b=bounds(points);
      width.value=String(Math.round((b.maxX-b.minX)*10)/10);
    }
    const draftRoom=()=>createRoomPolygon({polygonMm:points,wallHeightMm:room.wallHeightMm});
    const valid=input=>input.checkValidity()&&Number.isFinite(input.valueAsNumber);
    const badCoordinate=()=>[xInput,zInput].find(input=>!input.disabled&&!valid(input));
    let measured;
    function updateSummary(){
      previous.disabled=next.disabled=mode==='draw'||!points.length;
      const position=(selected<0?'—':selected+1)+' / '+points.length;
      if(counter.textContent!==position)counter.textContent=position;
      // Pan, zoom and selection changes reuse the last geometry check.
      const key=mode!=='draw'&&scaleConfirmed&&valid(width)&&!badCoordinate()?points.join(' '):'';
      if(key===measured)return;
      measured=key;
      area.textContent=perimeter.textContent='—';
      if(!key)return;
      try{draftRoom();}catch{return;}
      const [m2,m]=measurements(points);
      area.textContent=(m2<.001?'<'+number.format(.001):number.format(m2))+' m²';
      perimeter.textContent=number.format(m)+' m';
    }
    for(const input of [width,xInput,zInput])input.addEventListener('input',updateSummary);
    function readyForCorner(){
      commitField();
      return !badCoordinate()&&(scaleConfirmed||valid(width));
    }
    function selectCorner(direction){
      if(hold||pointers.size||mode==='draw'||!points.length||!readyForCorner())return;
      selected=selected<0?(direction>0?0:points.length-1):(selected+direction+points.length)%points.length;
      mode='edit';revealCorner();draw();
    }
    function revealCorner(){
      // The SVG may show more than the viewBox on its letterboxed axis.
      const unit=units(),[x,z]=points[selected];
      const shift=(delta,span)=>{
        const limit=span/2-Math.min(32*unit,span/4);
        return delta-Math.max(-limit,Math.min(limit,delta));
      };
      view.x+=shift(x-view.x-view.w/2,svg.clientWidth*unit||view.w);
      view.z+=shift(z-view.z-view.h/2,svg.clientHeight*unit||view.h);
    }
    function draw(repaintOnly=false){
      if(closed)return;svg.replaceChildren();svg.setAttribute('viewBox',`${view.x} ${view.z} ${view.w} ${view.h}`);
      const unit=units(),w=svg.clientWidth*unit||view.w,h=svg.clientHeight*unit||view.h;
      const x0=view.x+(view.w-w)/2,z0=view.z+(view.h-h)/2;
      const step=Math.max(10,10**Math.floor(Math.log10(Math.max(w,h)/16)));
      const grid=svgNode('g',{stroke:'var(--room-grid)','stroke-width':unit*.8});
      for(let i=0;i<=Math.ceil(w/step);i++){
        const x=(Math.ceil(x0/step)+i)*step;
        grid.append(svgNode('line',{x1:x,y1:z0,x2:x,y2:z0+h}));
      }
      for(let i=0;i<=Math.ceil(h/step);i++){
        const z=(Math.ceil(z0/step)+i)*step;
        grid.append(svgNode('line',{x1:x0,y1:z,x2:x0+w,y2:z}));
      }
      svg.append(grid);
      if(points.length){
        const outline=svgNode(mode==='draw'?'polyline':'polygon',{points:points.map(p=>p.join(',')).join(' '),fill:mode==='draw'?'none':'var(--room-fill)',stroke:'var(--room-line)','stroke-width':unit*2,'stroke-linejoin':'round'});
        svg.append(outline);
      }
      const labels=[];
      for(const [i,a] of points.entries()){
        if(mode==='draw'&&i===points.length-1)break;
        const b=points[(i+1)%points.length],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
        const caption=Math.round(length)+' mm',x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;
        if(length/unit<caption.length*7+48||labels.some(p=>Math.hypot(x-p[0],z-p[1])<unit*64))continue;
        if(points.some(p=>Math.hypot(x-p[0],z-p[1])<unit*43))continue;
        labels.push([x,z]);
        const angle=Math.atan2(dz,dx)*180/Math.PI;
        const node=svgNode('text',{class:'room-length',transform:`translate(${x} ${z}) rotate(${angle>90?angle-180:angle< -90?angle+180:angle})`,'font-size':12*unit,'stroke-width':unit*6});
        node.textContent=caption;svg.append(node);
      }
      function drawCorner(i){
        const p=points[i];
        const active=i===selected||mode==='draw'&&i===0;
        if(active)svg.append(svgNode('circle',{cx:p[0],cy:p[1],r:unit*19,fill:'var(--accent)',opacity:.18,'pointer-events':'none'}));
        const c=svgNode('circle',{cx:p[0],cy:p[1],r:unit*12,fill:active?'var(--layout-action)':'var(--paper)',stroke:active?'var(--layout-action)':'var(--room-line)','stroke-width':unit*2});
        c.dataset.vertex=String(i);svg.append(c);
        const label=svgNode('text',{x:p[0],y:p[1],fill:active?'var(--layout-on-action)':'var(--ink)','font-size':unit*12,'pointer-events':'none'});
        label.textContent=String(i+1);svg.append(label);
      }
      // Paint the selected number last, even when two handles overlap.
      for(let i=0;i<points.length;i++)if(i!==selected)drawCorner(i);
      if(selected>=0)drawCorner(selected);
      // A keyboard or error message resizes the canvas. Do not replace
      // in-progress or invalid numbers with the last accepted coordinates.
      if(repaintOnly)return;
      undo.disabled=!past.length;redo.disabled=!future.length;
      dialog.dataset.mode=mode;
      pad.hidden=mode!=='edit'||selected<0;hint.hidden=!pad.hidden;
      const nextHint=t('layout.roomEditor.touch.'+mode);
      if(hint.textContent!==nextHint)hint.textContent=nextHint;
      xInput.disabled=zInput.disabled=remove.disabled=selected<0;
      if(selected<0){xInput.value=zInput.value='';}else{if(document.activeElement!==xInput)xInput.value=String(points[selected][0]);if(document.activeElement!==zInput)zInput.value=String(points[selected][1]);}
      for(const [key,b]of Object.entries(buttons))b.setAttribute('aria-pressed',String(key===mode));
      updateWidth();updateSummary();
    }
    function units(){
      const m=svg.getScreenCTM();
      return m?.a>0?1/m.a:1;
    }
    function world(e){
      const m=svg.getScreenCTM();
      if(!m)return null;
      const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse());
      return [p.x,p.y];
    }
    const snap=v=>Math.round(v/10)*10;
    function nearest(p,radius){
      let best=-1,distance=radius*units();
      points.forEach(([x,z],i)=>{
        const d=Math.hypot(x-p[0],z-p[1]);if(d<distance||d===distance&&i===selected&&mode==='edit'){best=i;distance=d;}
      });
      return best;
    }
    function pickCandidate(index){
      const c=imported.candidates[index],raw=c.points||c.polygonMm;const b=bounds(raw),span=b.maxX-b.minX,w=Number(width.value);
      if(!Number.isFinite(w)||w<30||w>100000||span<=0){error.textContent=t('layout.roomEditor.scaleError');return;}
      save();scaleConfirmed=false;if(confirmScaleCheckbox)confirmScaleCheckbox.checked=false;applyButton.disabled=true;const scale=w/span,cx=(b.minX+b.maxX)/2,cz=(b.minZ+b.maxZ)/2;points=raw.map(p=>[(p[0]-cx)*scale,(p[1]-cz)*scale]);selected=-1;mode='edit';frame();draw();
      const approximate=typeof c.approximation==='object'?c.approximation.applied:Boolean(c.approximation||c.approximated);
      error.textContent=approximate?t('layout.roomEditor.approximate'):'';
    }
    if(imported){const label=el('label',t('layout.roomEditor.outline')),select=el('select');for(const [i,c]of imported.candidates.entries()){const o=el('option',`${i+1}${c.label?' · '+String(c.label).slice(0,100):''}`);o.value=String(i);select.append(o);}select.addEventListener('change',()=>pickCandidate(Number(select.value)));label.append(select);candidates.append(label);}
    width.addEventListener('change',()=>{
      const value=width.valueAsNumber,b=points.length?bounds(points):null,old=b?.maxX-b?.minX;
      if(!Number.isFinite(value)||value<30||value>100000||!old){scaleConfirmed=false;if(confirmScaleCheckbox)confirmScaleCheckbox.checked=false;applyButton.disabled=true;error.textContent=t('layout.roomEditor.scaleError');updateSummary();return;}
      save();scaleConfirmed=true;if(confirmScaleCheckbox)confirmScaleCheckbox.checked=true;applyButton.disabled=false;const cx=(b.minX+b.maxX)/2,cz=(b.minZ+b.maxZ)/2,scale=value/old;points=points.map(p=>[cx+(p[0]-cx)*scale,cz+(p[1]-cz)*scale]);frame();draw();
    });
    for(const [index,input]of [xInput,zInput].entries())input.addEventListener('change',()=>{
      if(selected<0)return;
      if(!valid(input)){
        error.textContent=t('layout.roomEditor.coordinateError');updateSummary();return;
      }
      if(points[selected][index]!==input.valueAsNumber){
        save();points[selected][index]=input.valueAsNumber;
      }
      error.textContent=badCoordinate()?t('layout.roomEditor.coordinateError'):'';
      revealCorner();draw(true);
      undo.disabled=!past.length;redo.disabled=!future.length;
      updateWidth();updateSummary();
    });
    function place(p,vertex){
      if(mode==='draw'&&vertex===0&&points.length>=3){save();mode='edit';selected=0;draw();return;}
      if(points.length>=32){error.textContent=t('layout.roomEditor.maximum');return;}
      if(mode==='add'&&points.length>=2){
        const edge=closestEdge(points,p);
        if(points.some(q=>q[0]===edge.point[0]&&q[1]===edge.point[1]))return;
        save();selected=edge.index+1;points.splice(selected,0,edge.point);mode='edit';
      }else{
        const next=p.map(snap);
        if(points.length&&points[points.length-1].every((v,i)=>v===next[i]))return;
        save();points.push(next);selected=points.length-1;
      }
      draw();
    }
    function pair(){
      const [a,b]=pointers.values();
      return {clientX:(a.clientX+b.clientX)/2,clientY:(a.clientY+b.clientY)/2,
        gap:Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY))};
    }
    // Zoom around the original world point, even if the pinch centre moves.
    function zoom(start,anchor,ratio,dx=0,dz=0){
      const w=Math.min(500000,Math.max(100,start.w*ratio)),k=w/start.w;
      view={x:anchor[0]+(start.x-anchor[0]-dx)*k,z:anchor[1]+(start.z-anchor[1]-dz)*k,w,h:start.h*k};
      draw();
    }
    svg.addEventListener('pointerdown',event=>{
      if(hold||event.button!==0||pointers.size>=2)return;
      commitField();
      const p=world(event);if(!p)return;
      const touch=event.pointerType==='touch',vertex=nearest(p,touch?25:13);
      if(!touch&&(mode==='draw'||mode==='add')){place(p,vertex);return;}
      pointers.set(event.pointerId,event);svg.setPointerCapture(event.pointerId);
      if(pointers.size===2){
        if(drag?.before)({points,selected,mode}=drag.before);
        const start=pair();
        drag={kind:'pinch',start,anchor:world(start),view:{...view},unit:units()};
        draw();return;
      }
      drag={kind:mode,start:event,unit:units(),view:{...view},p,vertex,touch,moved:false};
      if(mode==='edit'){
        drag.before=snapshot();selected=vertex;
        drag.kind=vertex>=0?'corner':touch?'pan':'clear';
        draw();
      }
    });
    svg.addEventListener('pointermove',event=>{
      if(!drag||!pointers.has(event.pointerId))return;
      pointers.set(event.pointerId,event);
      const {kind,start,unit}=drag,at=kind==='pinch'?pair():event;
      const dx=at.clientX-start.clientX,dz=at.clientY-start.clientY;
      if(kind==='pinch'){zoom(drag.view,drag.anchor,start.gap/at.gap,dx*unit,dz*unit);return;}
      if(!drag.moved&&Math.hypot(dx,dz)<(drag.touch?5:1))return;
      drag.moved=true;
      if(kind==='pan'){
        view.x=drag.view.x-dx*unit;view.z=drag.view.z-dz*unit;
      }else if(kind==='corner'){
        const i=drag.vertex,original=drag.before.points[i];
        // Start at the corner, not the finger. Preserve the untouched coordinate.
        points[i]=[dx,dz].map((delta,axis)=>{
          if(Math.abs(delta)<(drag.touch?5:1))return original[axis];
          const value=original[axis]+delta*unit;
          if(drag.touch){
            const adjacent=[(i+1)%points.length,(i+points.length-1)%points.length]
              .map(n=>points[n][axis]).sort((a,b)=>Math.abs(a-value)-Math.abs(b-value));
            if(Math.abs(adjacent[0]-value)<6*unit)return adjacent[0];
          }
          return snap(value);
        });
      }else return;
      draw();
    });
    function finish(event,type){
      if(!pointers.delete(event.pointerId))return;
      const gesture=drag;drag=null;
      if(svg.hasPointerCapture(event.pointerId))svg.releasePointerCapture(event.pointerId);
      if(!gesture)return;
      if(type!=='pointerup'){
        if(gesture.before)({points,selected,mode}=gesture.before);
        view=gesture.view;draw();return;
      }
      if(gesture.kind==='corner'){
        const i=gesture.vertex;
        if(points[i].some((v,a)=>v!==gesture.before.points[i][a]))save(gesture.before);
      }else if(gesture.kind==='draw'||gesture.kind==='add'){
        if(!gesture.moved)place(gesture.p,gesture.vertex);
      }
      draw();
    }
    for(const type of ['pointerup','pointercancel','lostpointercapture'])svg.addEventListener(type,event=>finish(event,type));
    svg.addEventListener('wheel',event=>{
      event.preventDefault();if(pointers.size)return;
      zoom(view,[view.x+view.w/2,view.z+view.h/2],event.deltaY>0?1.12:1/1.12);
    },{passive:false});
    svg.addEventListener('keydown',event=>{if(hold||pointers.size)return;if(event.key==='Delete'||event.key==='Backspace'){event.preventDefault();remove.click();}if(event.key==='Enter'&&mode==='draw'&&points.length>=3){event.preventDefault();save();mode='edit';draw();}});
    const interrupt=()=>{
      stopHold(true);
      if(drag||pointers.size){
        if(drag?.before)({points,selected,mode}=drag.before);
        pointers.clear();drag=null;draw();
      }
    };
    globalThis.addEventListener?.('blur',interrupt);
    dialog.addEventListener('pointerdown',e=>{
      if(hold&&hold.id!==e.pointerId){e.preventDefault();e.stopPropagation();}
    },true);
    const footer=el('div',null,'room-editor-footer');
    const applyButton=button('layout.roomEditor.apply',()=>{
      if(hold||pointers.size)return;
      if(file&&!scaleConfirmed){error.textContent=t('layout.roomEditor.confirmScale');return;}
      if(badCoordinate()){error.textContent=t('layout.roomEditor.coordinateError');return;}
      if(!valid(width)){error.textContent=t('layout.roomEditor.scaleError');return;}
      try{result=draftRoom();dialog.close();}
      catch(e){const code=e.errors?.[0]?.code;try{error.textContent=t(`layout.error.${code}`);}catch{error.textContent=t('layout.roomEditor.invalid');}}
    });applyButton.disabled=!scaleConfirmed;
    footer.append(fresh,applyButton);
    const stage=el('div',null,'room-editor-stage');
    stage.append(svg,strip);
    const panel=el('div',null,'room-editor-panel');
    panel.append(toolbar);
    if(file)panel.append(candidates);
    panel.append(controls);
    if(file)panel.append(notice);
    if(compoundNotice)panel.append(compoundNotice);
    if(file)dialog.dataset.import='true';
    dialog.append(header,intro,stage,panel,error,footer);
    if(!file)dialog.append(notice);
    document.body.append(dialog);
    const observer=globalThis.ResizeObserver?new ResizeObserver(()=>draw(true)):null;
    const viewport=globalThis.visualViewport;
    function fitViewport(){
      const small=viewport.scale===1&&globalThis.matchMedia('(max-width: 760px), (pointer: coarse)').matches;
      dialog.style.setProperty('--editor-height',small?viewport.height+'px':'100dvh');
      dialog.style.setProperty('--editor-top',small?viewport.offsetTop+'px':'0px');
      dialog.dataset.keyboard=String(small&&innerHeight-viewport.height>95);
    }
    if(viewport){
      fitViewport();viewport.addEventListener('resize',fitViewport);viewport.addEventListener('scroll',fitViewport);
    }
    dialog.addEventListener('close',()=>{
      closed=true;stopHold(true);observer?.disconnect();pointers.clear();
      globalThis.removeEventListener?.('blur',interrupt);
      viewport?.removeEventListener('resize',fitViewport);viewport?.removeEventListener('scroll',fitViewport);
      dialog.remove();resolve(result);
    },{once:true});
    frame();if(imported)pickCandidate(0);else draw();
    dialog.showModal();observer?.observe(svg);svg.focus({preventScroll:true});
  });
}
