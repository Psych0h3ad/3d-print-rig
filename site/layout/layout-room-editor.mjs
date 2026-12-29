import {createRoomPolygon} from './layout-state.mjs?v=713c44831e8acdfad1d7';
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
  if(!document.querySelector('[data-layout-room-editor-style]')){const link=document.createElement('link');link.rel='stylesheet';link.href=new URL('./layout-room-editor.css?v=f45653198d7a6e50faa9',import.meta.url).href;link.dataset.layoutRoomEditorStyle='';document.head.append(link);}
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
      if(hold||pointers.size)return;
      commitField();
      // Give touch keyboards without Escape a way to discard a bad entry
      // without undoing the drag that preceded it.
      if(invalidEntry()){
        if(from===past){
          for(const input of coordinates)if(!valid(input))restoreCoordinate(input);
        }
        return;
      }
      if(!from.length)return;
      to.push(snapshot());({points,selected,mode,view,scaleConfirmed}=from.pop());
      if(confirmScaleCheckbox)confirmScaleCheckbox.checked=scaleConfirmed;
      applyButton.disabled=!scaleConfirmed;
      error.textContent='';draw();
    }
    function commitField(){
      const focused=document.activeElement;
      if(focused===width||focused===xInput||focused===zInput)focused.blur();
    }
    const setMode=value=>{if(!hold&&!pointers.size&&readyForCorner()){mode=value;draw();}};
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
    const previous=tool('previous',()=>stepCorner(-1),null,prevLabel),next=tool('next',()=>stepCorner(1),null,nextLabel);
    nav.append(previous);
    const cornerField=el('div',null,'room-editor-reading'),counter=el('strong');
    counter.setAttribute('aria-live','polite');
    const picker=el('select');picker.setAttribute('aria-label',cornerLabel);
    picker.addEventListener('change',()=>{
      selectCorner(Number(picker.value));
      picker.value=String(selected);
    });
    cornerField.append(el('span',cornerLabel),counter,picker);
    nav.append(cornerField,next);summary.append(nav);
    header.append(tool('close',()=>dialog.close(),'common.close'),title,undo,redo,summary);
    buttons.edit=tool('edit',()=>setMode('edit'),'layout.roomEditor.move');
    buttons.add=tool('add',()=>setMode('add'));
    buttons.pan=tool('pan',()=>setMode('pan'));
    const fresh=button('layout.roomEditor.new',()=>{if(hold||pointers.size||!points.length||!readyForCorner())return;save();points=[];selected=-1;mode='draw';draw();});
    toolbar.append(buttons.edit,buttons.add,buttons.pan,tool('fit',()=>{if(hold||pointers.size)return;frame();draw(true);}));
    const controls=el('div',null,'room-editor-controls');
    const field=(key,value)=>{const label=el('label'),span=el('span',t(key)),input=el('input');input.type='number';input.inputMode='decimal';input.step='any';input.required=true;input.value=String(value);label.append(span,input);controls.append(label);return input;};
    const currentBounds=bounds(points),width=field('layout.roomEditor.width',currentBounds.maxX-currentBounds.minX);width.min='30';width.max='100000';
    if(file){const label=el('label',null,'room-editor-scale-confirm');confirmScaleCheckbox=el('input');confirmScaleCheckbox.type='checkbox';label.append(confirmScaleCheckbox,el('span',t('layout.roomEditor.confirmScale')));controls.append(label);confirmScaleCheckbox.addEventListener('change',()=>{scaleConfirmed=confirmScaleCheckbox.checked&&width.checkValidity()&&Number.isFinite(width.valueAsNumber);applyButton.disabled=!scaleConfirmed;updateSummary();});}
    const xInput=field('layout.roomEditor.x',0),zInput=field('layout.roomEditor.z',0),remove=tool('remove',()=>{if(hold||pointers.size||selected<0||!readyForCorner())return;if(points.length<=3){error.textContent=t('layout.roomEditor.minimum');return;}save();points.splice(selected,1);selected=-1;draw();});controls.append(remove);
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
    stepButton.addEventListener('click',()=>{if(!hold&&!pointers.size){increment=increment===100?1:increment*10;showStep();}});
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
    for(const [name,axis,sign]of [['left',0,-1],['right',0,1],['up',1,-1],['down',1,1]]){
      if(name==='up')pad.append(stepButton);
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
      // Capture keeps repeating even off the button. Allow a little finger drift,
      // then roll back the whole press, including any scrolling of the view.
      function slipped(event){
        if(event.pointerType!=='touch')return false;
        const r=b.getBoundingClientRect(),margin=12;
        return event.clientX<r.left-margin||event.clientX>r.right+margin||
          event.clientY<r.top-margin||event.clientY>r.bottom+margin;
      }
      b.addEventListener('pointermove',event=>{
        if(hold?.id===event.pointerId&&slipped(event))stopHold(true);
      });
      for(const kind of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(kind,event=>{
        if(hold?.id===event.pointerId)stopHold(kind!=='pointerup'||slipped(event));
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
    const coordinates=[xInput,zInput];
    const badCoordinate=()=>coordinates.find(input=>!input.disabled&&!valid(input));
    const invalidEntry=()=>selected>=0&&coordinates.some((input,i)=>input.valueAsNumber!==points[selected][i]&&!valid(input));
    function restoreCoordinate(input){
      input.value=String(points[selected][coordinates.indexOf(input)]);
      if(!badCoordinate()&&error.textContent===t('layout.roomEditor.coordinateError'))error.textContent='';
      updateSummary();
    }
    let measured,pickerCount=-1;
    function updateSummary(){
      const pending=invalidEntry();
      undo.disabled=!past.length&&!pending;redo.disabled=!future.length||pending;
      previous.disabled=next.disabled=picker.disabled=mode==='draw'||!points.length;
      if(pickerCount!==points.length){
        pickerCount=points.length;
        const blank=el('option','—');blank.value='-1';blank.disabled=true;
        picker.replaceChildren(blank);
        for(let i=0;i<pickerCount;i++){
          const option=el('option',cornerLabel+' '+(i+1));option.value=String(i);picker.append(option);
        }
      }
      if(picker.value!==String(selected))picker.value=String(selected);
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
      if(badCoordinate()){error.textContent=t('layout.roomEditor.coordinateError');return false;}
      // A new outline can still have zero width after the first point.
      return mode==='draw'||scaleConfirmed||valid(width);
    }
    function stepCorner(direction){
      const start=selected<0?(direction>0?-1:0):selected;
      selectCorner((start+direction+points.length)%points.length);
    }
    function selectCorner(index){
      if(hold||pointers.size||mode==='draw'||!Number.isInteger(index)||index<0||index>=points.length||!readyForCorner())return;
      selected=index;mode='edit';revealCorner();draw();
    }
    function revealCorner(){
      // The SVG may show more than the viewBox on its letterboxed axis.
      const unit=units(),[x,z]=points[selected];
      const shift=(delta,span)=>{
        const margin=Math.min(32*unit,Math.max(19*unit,span/4));
        const limit=Math.max(0,span/2-margin);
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
    function nearest(p,touch){
      const unit=units();
      // A crowded handle painted on top must also receive the drag.
      if(touch&&mode==='edit'&&selected>=0){
        const [x,z]=points[selected];
        if(Math.hypot(x-p[0],z-p[1])<=12*unit)return selected;
      }
      let best=-1,distance=(touch?25:13)*unit;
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
      if(invalidEntry()){
        width.value=String(Math.round(old*10)/10);
        error.textContent=t('layout.roomEditor.coordinateError');updateSummary();return;
      }
      save();scaleConfirmed=true;if(confirmScaleCheckbox)confirmScaleCheckbox.checked=true;applyButton.disabled=false;const cx=(b.minX+b.maxX)/2,cz=(b.minZ+b.maxZ)/2,scale=value/old;points=points.map(p=>[cx+(p[0]-cx)*scale,cz+(p[1]-cz)*scale]);frame();draw();
    });
    for(const [index,input]of coordinates.entries()){
      input.min='-1000000';input.max='1000000';input.inputMode='text';
      input.enterKeyHint=index===0?'next':'done';
      function commitCoordinate(){
        if(selected<0)return false;
        if(!valid(input)){
          error.textContent=t('layout.roomEditor.coordinateError');updateSummary();return false;
        }
        if(points[selected][index]!==input.valueAsNumber){
          save();points[selected][index]=input.valueAsNumber;
        }
        error.textContent=badCoordinate()?t('layout.roomEditor.coordinateError'):'';
        revealCorner();draw(true);
        updateWidth();updateSummary();
        return true;
      }
      input.addEventListener('change',commitCoordinate);
      input.addEventListener('focus',()=>{
        if(selected>=0&&!drag&&!hold){revealCorner();draw(true);}
      });
      input.addEventListener('keydown',event=>{
        if(event.isComposing||selected<0||!['Enter','Escape'].includes(event.key))return;
        event.preventDefault();event.stopPropagation();
        if(event.key==='Escape'){
          restoreCoordinate(input);input.blur();
        }else if(commitCoordinate()){
          if(index===0)zInput.focus();else input.blur();
        }
      });
    }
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
      draw(true);
    }
    svg.addEventListener('pointerdown',event=>{
      if(hold||event.button!==0||pointers.size>=2)return;
      const editable=!pointers.size&&readyForCorner(),touch=event.pointerType==='touch';
      if(!editable&&!touch)return;
      const p=world(event);if(!p)return;
      const vertex=nearest(p,touch);
      if(!touch&&(mode==='draw'||mode==='add')){place(p,vertex);return;}
      pointers.set(event.pointerId,event);svg.setPointerCapture(event.pointerId);
      if(pointers.size===2){
        const rollback=drag?.view||{...view},before=drag?.before;
        if(before)({points,selected,mode}=before);
        const start=pair();
        drag={kind:'pinch',start,anchor:world(start),view:{...view},unit:units(),rollback};
        draw(!before);return;
      }
      drag={kind:editable?mode:'pan',start:event,unit:units(),view:{...view},p,vertex,touch,moved:false};
      if(editable&&mode==='edit'){
        if(vertex>=0){
          drag.before=snapshot();drag.kind='corner';selected=vertex;draw();
        }else{
          // Defer clearing the selection until a background tap is confirmed.
          drag.kind=touch?'pan':'clear';drag.clear=true;
        }
      }
    });
    svg.addEventListener('pointermove',event=>{
      if(!pointers.has(event.pointerId))return;
      pointers.set(event.pointerId,event);
      if(!drag)return;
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
      draw(kind==='pan');
    });
    function rollbackGesture(gesture){
      if(!gesture)return;
      if(gesture.before)({points,selected,mode}=gesture.before);
      view=gesture.rollback||gesture.view;
      draw(!gesture.before);
    }
    function finish(event,type){
      if(!pointers.delete(event.pointerId))return;
      const gesture=drag;drag=null;
      if(svg.hasPointerCapture(event.pointerId))svg.releasePointerCapture(event.pointerId);
      if(!gesture)return;
      if(type!=='pointerup'){rollbackGesture(gesture);return;}
      if(gesture.kind==='corner'){
        const i=gesture.vertex;
        if(points[i].some((v,a)=>v!==gesture.before.points[i][a]))save(gesture.before);
        revealCorner();draw();
      }else if(gesture.clear&&!gesture.moved){
        selected=-1;draw();
      }else if(gesture.kind==='draw'||gesture.kind==='add'){
        if(!gesture.moved)place(gesture.p,gesture.vertex);
      }
    }
    for(const type of ['pointerup','pointercancel','lostpointercapture'])svg.addEventListener(type,event=>finish(event,type));
    svg.addEventListener('wheel',event=>{
      event.preventDefault();if(hold||pointers.size)return;
      zoom(view,[view.x+view.w/2,view.z+view.h/2],event.deltaY>0?1.12:1/1.12);
    },{passive:false});
    svg.addEventListener('keydown',event=>{if(hold||pointers.size)return;if(event.key==='Delete'||event.key==='Backspace'){event.preventDefault();remove.click();}if(event.key==='Enter'&&mode==='draw'&&points.length>=3){event.preventDefault();save();mode='edit';draw();}});
    const interrupt=()=>{
      stopHold(true);
      const gesture=drag;drag=null;
      for(const id of pointers.keys())if(svg.hasPointerCapture(id))svg.releasePointerCapture(id);
      pointers.clear();rollbackGesture(gesture);
    };
    globalThis.addEventListener?.('blur',interrupt);
    dialog.addEventListener('pointerdown',e=>{
      if((hold&&hold.id!==e.pointerId)||(pointers.size&&!svg.contains(e.target))){
        e.preventDefault();e.stopPropagation();
        dialog.setPointerCapture(e.pointerId);
        interrupt();
      }
    },true);
    const footer=el('div',null,'room-editor-footer');
    const applyButton=button('layout.roomEditor.apply',()=>{
      if(hold||pointers.size)return;
      commitField();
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
    const observer=globalThis.ResizeObserver?new ResizeObserver(()=>{
      if(!drag&&!hold&&selected>=0&&(mode==='edit'||coordinates.includes(document.activeElement)))revealCorner();
      draw(true);
    }):null;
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
