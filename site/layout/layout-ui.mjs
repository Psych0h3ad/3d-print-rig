import {BIQU_VAULTS,getBiquVault,getVaultSoloSlot,VAULT_SOLO_MACHINE_ID,VAULT_SOLO_SLOTS} from './layout-biqu-vault.mjs?v=81d1f88f5c62c6b9902e';
import {planGaps, gapDirections, gapMove} from './layout-gaps.mjs?v=d9f0ff06b32691b3686b';
import {LIMITS,catalogSurface,createBiquVault,createDesk,createShelf,createPopStation,standaloneEnvelope,lidAngles,lidClearance} from './layout-state.mjs?v=2e866a959c6a9496e061';
// Presentation only. The application owns state, history, files and model loading.
import {createRoomRect,createRoomL,createRoomPolygon,resolvePrinterEquipment,createWhalenRack} from './layout-state.mjs?v=2e866a959c6a9496e061';
import {STATIONS,getStation,createStation} from './layout-stations.mjs?v=335a844135abf6961846';
import {WHALEN_RACKS,getWhalenRack,canSplitWhalen,WHALEN_LINER} from './layout-whalen-racks.mjs?v=6b81acfba415a2ff19c5';
import {WALL_FINISHES,FLOOR_FINISHES,DEFAULT_ROOM_APPEARANCE} from './layout-finishes.mjs?v=001b62f9728770a12303';
import {groupLabel} from './layout-group-labels.mjs?v=1ff84a0cf5540fd3184b';
import {alignmentTargets} from './layout-groups.mjs?v=0a2f13ff80cc207545b0';
const PRINTER_VIEWER_PAGES=new Set(['','index.html','annex.html','community.html','crossant.html','custom-voron.html','kit-reference.html','micron.html','positron.html','ratrig.html','remorph.html','trident.html','v0.html','v24-reference.html','v24.html']);
// Keep the user's affiliate URL exact; imported plan fields never supply this URL.
const POPSTATION_AFFILIATE_URL='https://psych0h3ad.link/lxbhIoR';
// Only a registered catalog destination is eligible; saved plan fields never supply URLs.
export function printerSourcesURL(row,href,language='en'){
  try{
    if(!row||!Object.hasOwn(row,'id')||typeof row.id!=='string'||['__proto__','prototype','constructor'].includes(row.id)||!/^[A-Za-z0-9][A-Za-z0-9._:/-]{0,127}$/.test(row.id)||!Object.hasOwn(row,'fullScene'))return null;
    const full=row.fullScene;
    if(!full||!Object.hasOwn(full,'page')||typeof full.page!=='string'||!full.page.trim()||!Object.hasOwn(full,'machineId')||full.machineId!==row.id)return null;
    const current=new URL(href),base=new URL('../viewer/',current),url=new URL(full.page,base);
    if(!['http:','https:'].includes(current.protocol)||url.origin!==current.origin||url.username||url.password||url.search||url.hash||!url.pathname.startsWith(base.pathname))return null;
    if(!PRINTER_VIEWER_PAGES.has(url.pathname.slice(base.pathname.length)))return null;
    url.searchParams.set('machine',row.id);url.searchParams.set('lang',language||'en');
    if(current.searchParams.getAll('analytics').includes('off'))url.searchParams.set('analytics','off');
    return url.href;
  }catch{return null;}
}
const PATHS = {
  bookmark:'M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4Z',
  measure:'M3 7h18v10H3zM7 7v5m5-5v3m5-3v5',
  frame:'M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5M8 9h8v6H8z',
  alignxmin:'M3 3v18M6 6h14v4H6zM6 14h9v4H6z',
  alignxcenter:'M12 2v4m0 4v4m0 4v4M3 6h18v4H3zM7 14h10v4H7z',
  alignxmax:'M21 3v18M4 6h14v4H4zM9 14h9v4H9z',
  alignzmin:'M3 3h18M6 6h4v14H6zM14 6h4v9h-4z',
  alignzcenter:'M2 12h4m4 0h4m4 0h4M6 3h4v18H6zM14 7h4v10h-4z',
  alignzmax:'M3 21h18M6 4h4v14H6zM14 9h4v9h-4z',
  spacex:'M3 4v16M21 4v16M6 12h12m-9-3-3 3 3 3m6-6 3 3-3 3',
  spacez:'M4 3h16M4 21h16M12 6v12m-3-9 3-3 3 3m-6 6 3 3 3-3',
  selection:'M5 3l15 10-7 1-3 7Z',add:'M12 4v16M4 12h16',room:'M3 3h18v18H3zM12 3v8H3M15 16h6',output:'M12 16V3m-5 5 5-5 5 5M4 14v7h16v-7',
  storage:'M3 21V3h18v18M3 10h18M3 17h18M7 6v4M12 6v4M17 6v4',
  more:'M5 11a1 1 0 1 0 0 2 1 1 0 1 0 0-2M12 11a1 1 0 1 0 0 2 1 1 0 1 0 0-2M19 11a1 1 0 1 0 0 2 1 1 0 1 0 0-2',
  undo: 'M9 5 4 10l5 5M4 10h10a6 6 0 0 1 0 12',
  redo: 'm15 5 5 5-5 5m5-5H10a6 6 0 0 0 0 12',
  import: 'M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5',
  export: 'M12 16V4m-4 4 4-4 4 4M4 16v5h16v-5',
  reset: 'M4 4v6h6M4 10a8 8 0 1 1 1 8',
  desk: 'M3 9h18M4 9V6h16v3M5 9v12M19 9v12',
  shelf: 'M4 3h16v18H4ZM4 9h16M4 15h16',
  popstation_mini: 'M4 4h16v17H4ZM4 7h16M7 10v7m10-7v7M12 7v14',
  dryer: 'M6 3h12l2 4v13H4V7Zm-2 13h16M10 18h4M4 7h16',
  printer: 'M5 3h14v18H5ZM5 7h14M8 17h8M12 7v6m-2 0h4l-2 3Z',
  plus: 'M12 5v14M5 12h14',
  array: 'M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z',
  duplicate: 'M8 8h13v13H8ZM4 16H3V3h13v1',
  paste: 'M9 4h6v4H9ZM9 6H5v15h14V6h-4M8 12h8M8 16h8',
  trash: 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
  render: 'M4 5h16v14H4ZM4 15l5-5 4 4 3-3 4 4M16 8h.01',
  minus: 'M5 12h14',
  source:'M14 3h7v7M21 3l-9 9M10 3H3v18h18v-7',
  window:'M4 4h16v16H4ZM12 4v16M4 12h16',
  vent:'M3 3h18v18H3ZM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM12 10C7 5 17 4 14 10M14 12c5-5 6 5 0 2M12 14c5 5-5 6-2 0M10 12c-5 5-6-5 0-2',
  door:'M5 21V3h14v18M5 3l10 3v15M11 12h1',
  edit:'m15 4 5 5M4 15l-1 6 6-1L21 8l-5-5Z',
  group:'M3 3h7v7H3Zm11 0h7v7h-7ZM3 14h7v7H3Zm11 0h7v7h-7Z',
  save:'M4 3h13l4 4v14H3V3Zm3 0v7h10V3M7 21v-7h10v7',
  ungroup:'M3 8V3h5m8 0h5v5M3 16v5h5m8 0h5v-5M8 8h8v8H8Z'
};

export function createLayoutUI({sceneFor,container, onAction, t, catalog = [], onReveal = () => {}, onObjectSearchEscape = () => {}, onPickedChange = (ids) => {}, onOpeningSelect = () => {}, onToolsRefresh = () => {}, onBuildToolKey = () => false}) {
  if (!container?.ownerDocument || typeof onAction !== 'function' || typeof t !== 'function') {
    throw new TypeError('createLayoutUI requires container, onAction and t');
  }
  const doc = container.ownerDocument;
  const previewBadge=doc.querySelector?.('.layout-preview-badge');
  let translate = t, state = null, selectedId = null, disposed = false, floorplan = false;
  let status = {canUndo: false, canRedo: false, busy: false};
  let currentIssues = [], editorKey = null, listKey = '';
  let roomMode='rectangle', roomAcceptedMode='rectangle', roomDraft=false, roomSignature=null;
  let openingId=null,openingListKey='',openingEditorKey=null,openingWallsKey='',pendingOpeningAdd=null;
  let openingTool=null,browserExpanded=false,openingPaletteKey=null;
  let openingWalls=[];
  let farmKey='', libraryKey='', groupLibrary=[];
  let activePanel='selection', objectType='all', pendingSelectionPanel=false;
  const browserRows=new Map(), filterButtons=new Map(), panels=new Map(), tabButtons=new Map(), panelScrolls=new Map();
  const pickedRoots=new Set(), memberChecks=new Map();
  let notifiedPickedRoots=new Set();
  const cleanups = new Set(), fields = new Map();
  const entries = Array.isArray(catalog) ? catalog : catalog instanceof Map ? [...catalog.values()] : Array.isArray(catalog.entries) ? catalog.entries : Object.values(catalog);
  const machines = entries.filter(e => e && typeof e.id === 'string'&&!e.boxBase&&!e.perch);
  const perches=entries.filter(e=>e?.perch?.count===0);
  const byMachine = new Map(entries.filter(e=>e?.id).map(e => [e.id, e]));
  const tr = (key, values = {}) => String(translate(key, values));
  const el = (tag, className, text) => {
    const n = doc.createElement(tag);
    if (className) n.className = className;
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const copy = (node, key, values = {}) => {
    node.dataset.layoutI18n = key;
    node._layoutValues = values;
    node.textContent = tr(key, values);
    return node;
  };
  const listen = (node, event, fn) => {
    node.addEventListener(event, fn);
    const remove=()=>node.removeEventListener(event,fn);remove.node=node;cleanups.add(remove);
  };
  const icon = name => {
    const n = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
    n.setAttribute('viewBox', '0 0 24 24'); n.setAttribute('aria-hidden', 'true');
    const p = doc.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', PATHS[name] || PATHS.plus); n.append(p); return n;
  };
  const feedback = el('p', 'layout-feedback');
  feedback.setAttribute('role', 'status'); feedback.setAttribute('aria-live', 'polite'); feedback.hidden = true;
  const showError = message => {
    if (disposed) return;
    feedback.textContent = message || tr('layout.actionFailed');
    feedback.dataset.error = 'true'; feedback.hidden = false;
  };
  function emit(action) {
    if (disposed || (status.busy && action.type !== 'cancel')) return;
    try {
      const result = onAction(action);
      if (result?.then) result.catch(error => showError(error?.message));
    } catch (error) { showError(error?.message); }
  }
  function button(key, action, image, {small = false, titleOnly = false} = {}) {
    const b = el('button', titleOnly ? 'layout-icon-button' : 'layout-button-label');
    b.type = 'button'; b.dataset.layoutCommand = typeof action === 'string' ? action : key;
    if (image) b.append(icon(image));
    b.append(copy(el('span', titleOnly ? 'layout-sr-only' : ''), key));
    b.setAttribute('aria-label', tr(key)); b.dataset.layoutLabel = key;
    if(titleOnly){b.title=tr(key);b.dataset.layoutTooltip=key;}
    if (small) b.classList.add('layout-small');
    listen(b, 'click', () => typeof action === 'function' ? action() : emit({type: action}));
    return b;
  }
  const root = el('div', 'layout-ui');
  root.append(feedback);
  const boundsNotice=copy(el('p','layout-feedback layout-bounds-notice'),'layout.repairBounds');boundsNotice.id='layout-bounds-notice';boundsNotice.hidden=true;boundsNotice.setAttribute('role','status');root.append(boundsNotice);
  const touchUndo=doc.querySelector?.('#layout-touch-undo'),touchRedo=doc.querySelector?.('#layout-touch-redo');
  const actions = el('div', 'layout-plan-actions');
  actions.id='layout-file-actions';
  actions.setAttribute('role', 'toolbar'); actions.setAttribute('aria-label', tr('layout.planActions'));
  const undo = button('layout.undo', 'undo', 'undo', {titleOnly: true});
  const redo = button('layout.redo', 'redo', 'redo', {titleOnly: true});
  const file = el('input'); file.type = 'file'; file.accept = '.json,application/json'; file.hidden = true;
  const importButton = button('layout.import', () => { if (!status.busy) file.click(); }, 'import',{titleOnly:true});
  listen(file, 'change', () => {
    const chosen = file.files?.[0]; file.value = '';
    if (chosen) emit({type: 'import', file: chosen});
  });
  const copySelectionButton=button('layout.clipboard.copy','copy','duplicate',{titleOnly:true});
  const pasteSelectionButton=button('layout.clipboard.paste','paste','paste',{titleOnly:true});
  copySelectionButton.setAttribute('aria-keyshortcuts','Control+C Meta+C');pasteSelectionButton.setAttribute('aria-keyshortcuts','Control+V Meta+V');
  actions.append(undo, redo, copySelectionButton, pasteSelectionButton, el('span', 'layout-action-spacer'), importButton,
    button('layout.exportPlan', 'export', 'export', {titleOnly: true}),
    button('layout.reset', 'reset', 'reset', {titleOnly: true}), file);
  root.append(actions);
  const section = (key, parent = root) => {
    const n = el('section', 'layout-section'); n.append(copy(el('h2'), key)); parent.append(n); return n;
  };
  const roomSection = section('layout.room');
  const roomTools=el('div','layout-room-tools');
  const svgFile=el('input');svgFile.type='file';svgFile.accept='.svg,image/svg+xml';svgFile.hidden=true;svgFile.id='layout-svg-file';
  listen(svgFile,'change',()=>{const chosen=svgFile.files?.[0];svgFile.value='';if(chosen)emit({type:'import-svg',file:chosen});});
  roomTools.append(button('layout.editRoomOutline','edit-room','edit'),button('layout.importFloorplanSVG',()=>{if(!status.busy)svgFile.click();},'import'),svgFile);
  const shapeLabel=el('label','layout-field layout-room-shape');shapeLabel.append(copy(el('span'),'layout.room_shape'));
  const shapeSelect=el('select');shapeSelect.id='layout-room-shape';
  for(const [value,key]of [['rectangle','layout.rectangle'],['l','layout.l_shape'],['custom','layout.custom_shape']]){const o=copy(el('option'),key);o.value=value;shapeSelect.append(o);}
  shapeLabel.append(shapeSelect);roomSection.append(shapeLabel);
  const roomFields = el('div', 'layout-fields'); roomSection.append(roomFields);
  const roomNote = copy(el('p', 'layout-help'), 'layout.roomHelp'); roomSection.append(roomNote);

  function numberField(parent, key, name, {min, max, unit = 'mm', action} = {}) {
    const label = el('label', 'layout-field');
    label.append(copy(el('span'), key));
    const wrap = el('span', 'layout-input-unit'), n = el('input');
    n.type = 'number'; n.step = 'any'; n.inputMode = 'decimal'; n.id = `layout-field-${name}`;
    n.dataset.layoutField = name; n.dataset.mutable = 'true';n.dataset.rounded='true';
    if (min !== undefined) n.min = String(min);
    if (max !== undefined) n.max = String(max);
    n.required = true;
    const u = el('span', 'layout-unit', unit); u.setAttribute('aria-hidden', 'true');
    wrap.append(n, u); label.append(wrap); parent.append(label);
    fields.set(name, n);
    listen(n, 'input', () => { if(n.readOnly)return;n._dirty = true;if(name.startsWith('room-'))roomDraft=true; n.removeAttribute('aria-invalid'); });
    const commitNumber = () => {
      if(disposed || n.readOnly || status.busy || !n._dirty)return;
      const value = n.valueAsNumber;
      if (!Number.isFinite(value) || !n.checkValidity()) {
        n.setAttribute('aria-invalid', 'true'); showError(tr('layout.validNumber')); return;
      }
      n._dirty = false;
      if(Object.is(value,n._sourceValue))return;
      n._draftValue=value;
      if(!status.error){feedback.hidden=true;feedback.dataset.error='false';}
      action(value);
    };
    listen(n, 'change', commitNumber);
    listen(n, 'keydown', event => {
      if(event.key!=='Enter'||event.repeat||event.isComposing||event.ctrlKey||event.metaKey||event.altKey)return;
      event.preventDefault();commitNumber();
    });
    listen(n, 'blur', () => {
      if(name.startsWith('room-')&&roomDraft){
        // Switching workspace panels blurs native inputs. A room draft belongs
        // to Update room, so do not replace it with the committed room here.
        const pending=n.valueAsNumber;
        if(n._dirty&&Number.isFinite(pending)&&n.checkValidity())n._draftValue=pending;
        if(Object.hasOwn(n,'_draftValue')&&Number.isFinite(pending)&&n.checkValidity()){n._dirty=false;n.value=fixedOne(n._draftValue);}
        return;
      }
      // Commit before refreshing: native focus changes can deliver blur before
      // change. Clearing the dirty flag here deduplicates either event order.
      commitNumber();
      n._dirty = false;
      if (state) refreshValues();
      const exact=Object.hasOwn(n,'_draftValue')?n._draftValue:n._sourceValue;
      if(Number.isFinite(exact))n.value=fixedOne(exact);
    });
    return n;
  }
  function roomBounds() {
    const p = state?.room?.polygonMm || [];
    if (!p.length) return null;
    const xs = p.map(v => v[0]), zs = p.map(v => v[1]);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
    const rectangle = p.length === 4 && p.every(([x,z]) => (x === minX || x === maxX) && (z === minZ || z === maxZ));
    return {minX,maxX,minZ,maxZ,rectangle,widthMm:maxX-minX,depthMm:maxZ-minZ};
  }
  const editRoomNumber=()=>{roomDraft=true;};
  numberField(roomFields, 'layout.width', 'room-width', {min:1,action:editRoomNumber});
  numberField(roomFields, 'layout.depth', 'room-depth', {min:1,action:editRoomNumber});
  numberField(roomFields, 'layout.height', 'room-height', {min:100,max:20000,action:editRoomNumber});
  const cutFields=el('div','layout-fields layout-two layout-room-cuts');roomSection.append(cutFields);
  numberField(cutFields,'layout.cut_width','room-cut-width',{min:1,action:editRoomNumber});
  numberField(cutFields,'layout.cut_depth','room-cut-depth',{min:1,action:editRoomNumber});
  const custom=el('div','layout-room-custom'),pointsLabel=el('label','layout-field');pointsLabel.append(copy(el('span'),'layout.room_points'));
  const points=el('textarea');points.id='layout-room-points';points.rows=6;points.spellcheck=false;points.maxLength=8192;points.placeholder='-2000, -1500\n2000, -1500\n2000, 1500\n-2000, 1500';points.setAttribute('aria-describedby','layout-room-points-help');
  pointsLabel.append(el('span','layout-coordinate-format','X, Z · mm'),points);const pointsHelp=copy(el('p','layout-help'),'layout.invalid_room');pointsHelp.id='layout-room-points-help';custom.append(pointsLabel,pointsHelp);roomSection.append(custom);
  const applyRoom=button('layout.apply_room',()=>{
    if(!state)return;
    const roomNumbers=['room-width','room-depth','room-height','room-cut-width','room-cut-depth'];
    if(!roomDraft&&!roomNumbers.some(name=>fields.get(name)._dirty||Object.hasOwn(fields.get(name),'_draftValue')))return;
    try{
      const read=name=>{const n=fields.get(name),v=n._dirty?n.valueAsNumber:Object.hasOwn(n,'_draftValue')?n._draftValue:n._sourceValue;if(!Number.isFinite(v)||(n.min!==''&&n.min!==undefined&&v<Number(n.min))||(n.max!==''&&n.max!==undefined&&v>Number(n.max)))throw {errors:[{code:'NUMBER_OUT_OF_RANGE',params:{min:n.min,max:n.max}}]};return v;};
      const wallHeightMm=read('room-height');let room;
      const sameShape=roomMode===roomAcceptedMode&&(roomMode==='custom'?points.value===state.room.polygonMm.map(p=>p.join(', ')).join('\n'):['room-width','room-depth',...(roomMode==='l'?['room-cut-width','room-cut-depth']:[])].every(name=>Object.is(read(name),fields.get(name)._sourceValue)));
      if(sameShape){room=createRoomPolygon({polygonMm:state.room.polygonMm,wallHeightMm});}
      else if(roomMode==='custom'){
        const lines=points.value.trim().split(/\r?\n/).filter(line=>line.trim());
        const scalar='[+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:[eE][+-]?\\d+)?';
        const pair=new RegExp(`^\\s*(${scalar})\\s*,\\s*(${scalar})\\s*$`);
        if(points.value.length>8192||lines.some(line=>!pair.test(line)))throw {errors:[{code:'POLYGON_COORDINATE',params:{}}]};
        const polygonMm=lines.map(line=>pair.exec(line)).map(m=>[Number(m[1]),Number(m[2])]);
        room=createRoomPolygon({polygonMm,wallHeightMm});
      }else{
        const widthMm=read('room-width'),depthMm=read('room-depth'),b=roomBounds();
        const centered=roomMode==='l'?createRoomL({widthMm,depthMm,cutWidthMm:read('room-cut-width'),cutDepthMm:read('room-cut-depth'),wallHeightMm}):createRoomRect({widthMm,depthMm,wallHeightMm});
        const cx=(b.minX+b.maxX)/2,cz=(b.minZ+b.maxZ)/2;
        room=createRoomPolygon({polygonMm:centered.polygonMm.map(([x,z])=>[x+cx,z+cz]),wallHeightMm});
      }
      room={...room,appearance:state.room.appearance??DEFAULT_ROOM_APPEARANCE};
      points.removeAttribute('aria-invalid');roomDraft=false;roomSignature=null;
      if(JSON.stringify(room)===JSON.stringify(state.room)){syncRoom();return;}
      emit({type:'SET_ROOM',room});
    }catch(error){points.setAttribute('aria-invalid','true');const problem=error?.errors?.[0];showError(problem?tr(`layout.error.${problem.code}`,problem.params||{}):tr('layout.actionFailed'));}
  });applyRoom.id='layout-room-apply';roomSection.append(applyRoom);
  const appearance=el('fieldset','layout-room-appearance');
  appearance.append(copy(el('legend'),'layout.room_appearance'));
  const finishSelects=new Map();
  for(const [surface,finishes]of [['wall',WALL_FINISHES],['floor',FLOOR_FINISHES]]){
    const label=el('label','layout-field'),select=el('select');
    label.append(copy(el('span'),`layout.appearance.${surface}`));
    select.id=`layout-room-${surface}-finish`;select.dataset.layoutField=`room-${surface}-finish`;
    for(const finish of finishes){const option=copy(el('option'),`layout.appearance.${surface}.${finish}`);option.value=finish;select.append(option);}
    listen(select,'change',()=>{
      if(!state)return;
      const current=state.room.appearance??DEFAULT_ROOM_APPEARANCE;
      if(select.value===current[surface])return;
      emit({type:'SET_ROOM',room:{...state.room,appearance:{...current,[surface]:select.value}}});
    });
    label.append(select);appearance.append(label);finishSelects.set(surface,select);
  }
  roomSection.append(appearance);
  const shapeVisibility=()=>{
    cutFields.hidden=roomMode!=='l';custom.hidden=roomMode!=='custom';
    for(const key of ['room-width','room-depth'])fields.get(key).readOnly=roomMode==='custom';
    copy(roomNote,roomMode==='custom'?'layout.customRoomHelp':'layout.roomHelp');
  };
  listen(shapeSelect,'change',()=>{roomMode=shapeSelect.value;roomDraft=true;shapeVisibility();});
  listen(points,'input',()=>{roomDraft=true;points.removeAttribute('aria-invalid');});
  function syncRoom(){
    // Appearance edits must not discard uncommitted shape/outline drafts.
    const signature=JSON.stringify([state.room.polygonMm,state.room.wallHeightMm]),b=roomBounds();
    for(const [surface,select]of finishSelects)select.value=(state.room.appearance??DEFAULT_ROOM_APPEARANCE)[surface];
    if(signature!==roomSignature){
      roomSignature=signature;roomDraft=false;
      const xs=[...new Set(state.room.polygonMm.map(p=>p[0]))].sort((a,b)=>a-b),zs=[...new Set(state.room.polygonMm.map(p=>p[1]))].sort((a,b)=>a-b);
      let isL=false;
      if(xs.length===3&&zs.length===3&&state.room.polygonMm.length===6){
        const expected=[[b.minX,b.minZ],[b.maxX,b.minZ],[b.maxX,zs[1]],[xs[1],zs[1]],[xs[1],b.maxZ],[b.minX,b.maxZ]];
        const edges=p=>new Set(p.map((v,i)=>[JSON.stringify(v),JSON.stringify(p[(i+1)%p.length])].sort().join('|')));
        const actual=edges(state.room.polygonMm);isL=[...edges(expected)].every(e=>actual.has(e));
      }
      roomMode=b.rectangle?'rectangle':isL?'l':'custom';roomAcceptedMode=roomMode;shapeSelect.value=roomMode;
      value('room-width',b.widthMm);value('room-depth',b.depthMm);value('room-height',state.room.wallHeightMm);
      value('room-cut-width',isL?b.maxX-xs[1]:b.widthMm/2);value('room-cut-depth',isL?b.maxZ-zs[1]:b.depthMm/2);
      points.value=state.room.polygonMm.map(p=>p.join(', ')).join('\n');
    }else if(!roomDraft){
      value('room-width',b.widthMm);value('room-depth',b.depthMm);value('room-height',state.room.wallHeightMm);
    }
    shapeVisibility();
  }

  const openingSection=el('section','layout-room-openings');openingSection.id='layout-openings';
  const openingHeading=copy(el('h3','layout-sr-only'),'layout.openings.title');openingHeading.id='layout-openings-heading';
  openingSection.setAttribute('aria-labelledby',openingHeading.id);openingSection.append(openingHeading);
  const openingToolbox=el('div','layout-opening-toolbox');
  const openingToolOptions=el('details','layout-opening-tool-options');openingToolOptions.id='layout-opening-tool-options';
  const openingToolSummary=copy(el('summary'),'layout.openings.title');openingToolOptions.append(openingToolSummary);
  const openingSelect=button('layout.openings.selectMode',()=>emit({type:'room-opening-select'}),'edit');
  openingSelect.id='layout-opening-select-mode';openingSelect.setAttribute('aria-pressed','true');
  const openingMode=el('p','layout-help layout-opening-mode');openingMode.id='layout-opening-mode';openingMode.setAttribute('role','status');openingMode.setAttribute('aria-live','polite');
  const placeOpeningActions=el('div','layout-opening-actions layout-opening-presets'),openingTools=new Map();
  for(const [key,kind,motion]of [['window','window',null],['hinged','door','hinged'],['sliding','door','sliding'],['vent','vent',null]]){
    const tool=button(`layout.openings.${key}`,()=>{if(!status.busy)emit({type:'room-opening-place',kind,...(motion?{motion}:{})});},kind);
    tool.dataset.openingTool=key;tool.setAttribute('aria-pressed','false');tool.setAttribute('aria-describedby',openingMode.id);openingTools.set(key,tool);placeOpeningActions.append(tool);
  }
  openingToolOptions.append(openingSelect,openingMode,placeOpeningActions);openingToolbox.append(openingToolOptions);openingSection.append(openingToolbox);
  const manualOpening=el('details','layout-opening-manual');manualOpening.append(copy(el('summary'),'layout.openings.manualPlacement'),copy(el('p','layout-help'),'layout.openings.help'));
  const openingWallLabel=el('label','layout-field');openingWallLabel.append(copy(el('span'),'layout.openings.addWall'));
  const openingWall=el('select');openingWall.id='layout-opening-add-wall';openingWallLabel.append(openingWall);manualOpening.append(openingWallLabel);
  const openingWallHint=el('p','layout-help layout-opening-wall-coordinates');openingWallHint.id='layout-opening-add-wall-coordinates';openingWall.setAttribute('aria-describedby',openingWallHint.id);manualOpening.append(openingWallHint);
  listen(openingWall,'change',()=>{openingWallHint.textContent=openingWallCoordinates(Number(openingWall.value));});
  const openingActions=el('div','layout-opening-actions');
  const addOpening=kind=>{
    if(status.busy||!state||roomOpenings().length>=64)return;
    const wallIndex=Number(openingWall.value);if(!openingWalls[wallIndex])return;
    pendingOpeningAdd={kind,wallIndex,ids:new Set(roomOpenings().map(o=>o.id))};
    emit({type:'room-opening-add',kind,wallIndex});
  };
  const addWindow=button('layout.openings.addWindow',()=>addOpening('window'),'window');
  const addDoor=button('layout.openings.addDoor',()=>addOpening('door'),'door');
  const addVent=button('layout.openings.addVent',()=>addOpening('vent'),'vent');openingActions.append(addWindow,addDoor,addVent);manualOpening.append(openingActions);
  const openingEmpty=copy(el('p','layout-help'),'layout.openings.empty'),openingList=el('ul','layout-opening-list');openingList.id='layout-opening-list';
  const openingEditor=el('div','layout-opening-editor');openingEditor.id='layout-opening-editor';
  const openingInventory=el('details','layout-opening-inventory'),openingInventoryTitle=el('summary');openingInventory.append(openingInventoryTitle,openingList);
  openingSection.append(openingEmpty,openingInventory,manualOpening);
  // Room tools stay here; opening properties share the Selected inspector.
  // Shape drafts stay in their original nodes inside the collapsed controls.
  const roomHeading=roomSection.firstChild,roomSettings=el('details','layout-room-settings'),roomAppearance=el('details','layout-room-settings');
  roomHeading.classList.add('layout-sr-only');
  roomSettings.append(copy(el('summary'),'layout.room_shape'),shapeLabel,roomFields,roomNote,cutFields,custom,applyRoom);
  roomAppearance.append(copy(el('summary'),'layout.room_appearance'),appearance);
  roomSection.replaceChildren(roomHeading,roomTools,openingSection,roomSettings,roomAppearance);
  function roomOpenings(){return state?.room?.openings||[];}
  function selectedOpening(){return roomOpenings().find(o=>o.id===openingId);}
  function openingMotion(o){return o.motion??'hinged';}
  function openingTitle(o){return tr('layout.openings.item',{type:tr(`layout.openings.${o.type}`),number:roomOpenings().findIndex(v=>v.id===o.id)+1,wall:o.wallIndex+1});}
  function openingWallCoordinates(index){
    const poly=state?.room?.polygonMm||[],a=poly[index],b=poly[(index+1)%poly.length];
    return a&&b?tr('layout.openings.wallCoordinates',{index:index+1,startX:fixedOne(a[0]),startZ:fixedOne(a[1]),endX:fixedOne(b[0]),endZ:fixedOne(b[1])}):'';
  }
  function fillOpeningWalls(select,index){
    select.replaceChildren();
    for(const row of openingWalls){const option=el('option','',row.label);option.value=String(row.index);select.append(option);}
    select.value=String(openingWalls[index]?index:0);
  }
  function refreshOpeningWalls(){
    const polygon=state?.room?.polygonMm||[],key=JSON.stringify([polygon,tr('layout.openings.wall',{index:1,length:''})]);
    if(key===openingWallsKey)return;
    openingWallsKey=key;
    openingWalls=polygon.map((a,index)=>{const b=polygon[(index+1)%polygon.length];return {index,label:tr('layout.openings.wall',{index:index+1,length:fixedOne(Math.hypot(b[0]-a[0],b[1]-a[1]))})};});
    const previous=Number(openingWall.value);fillOpeningWalls(openingWall,previous);
    openingWallHint.textContent=openingWallCoordinates(Number(openingWall.value));
    const editWall=openingEditor.querySelector('#layout-opening-wall');if(editWall)fillOpeningWalls(editWall,selectedOpening()?.wallIndex??0);
  }
  function patchOpening(id,patch){if(selectedOpening()?.id===id)emit({type:'UPDATE_ROOM_OPENING',id,patch});}
  function openingGroup(key){const group=el('fieldset','layout-opening-group');group.append(copy(el('legend'),key));openingEditor.append(group);return group;}
  function openingSizes(o){return o.type==='vent'?[[150,150],[200,200],[300,300]]:o.type==='window'?[[600,600],[1200,1000],[1800,1200]]:[[800,2100],[900,2100],[1600,2100]];}
  function buildOpeningEditor(){
    const o=selectedOpening(),key=o?JSON.stringify([o.id,o.type,o.type==='door'?openingMotion(o):!!o.sash]):'';if(key===openingEditorKey)return;
    openingEditorKey=key;
    for(const name of [...fields.keys()])if(name.startsWith('opening-'))fields.delete(name);
    openingEditor.replaceChildren();openingEditor.hidden=!!openingTool||!o;if(!o)return;
    const heading=el('h4','',openingTitle(o));heading.id='layout-opening-title';openingEditor.setAttribute('role','group');openingEditor.setAttribute('aria-labelledby',heading.id);openingEditor.append(heading);
    const sizeGroup=openingGroup('layout.openings.size');
    const sizeLabel=el('label','layout-field');sizeLabel.append(copy(el('span'),'layout.openings.sizePreset'));
    const sizePreset=el('select');sizePreset.id='layout-opening-size-preset';const customSize=copy(el('option'),'layout.openings.customSize');customSize.value='custom';sizePreset.append(customSize);
    for(const [width,height]of openingSizes(o)){const option=copy(el('option'),'layout.openings.sizeOption',{width,height});option.value=`${width}x${height}`;sizePreset.append(option);}
    sizeLabel.append(sizePreset);sizeGroup.append(sizeLabel);
    listen(sizePreset,'change',()=>{const current=selectedOpening(),size=openingSizes(o).find(([w,h])=>`${w}x${h}`===sizePreset.value);if(!status.busy&&current?.id===o.id&&size&&(size[0]!==current.widthMm||size[1]!==current.heightMm))patchOpening(o.id,{widthMm:size[0],heightMm:size[1]});});
    const dimensions=el('div','layout-opening-fields');sizeGroup.append(dimensions);
    for(const [prop,label,min]of [['widthMm','width',1],['heightMm','height',1],...(o.type==='window'?[['sillMm','sill',0]]:o.type==='vent'?[['sillMm','lowerEdgeHeight',0]]:[])])numberField(dimensions,`layout.openings.${label}`,`opening-${prop}`,{min,action:v=>patchOpening(o.id,{[prop]:v})});
    const positionGroup=el('details','layout-opening-position');positionGroup.id='layout-opening-position';positionGroup.append(copy(el('summary'),'layout.openings.position'));
    const wallLabel=el('label','layout-field');wallLabel.append(copy(el('span'),'layout.openings.wallLabel'));
    const wall=el('select');wall.id='layout-opening-wall';fillOpeningWalls(wall,o.wallIndex);wallLabel.append(wall);positionGroup.append(wallLabel);
    const wallHint=el('p','layout-help layout-opening-wall-coordinates');wallHint.id='layout-opening-edit-wall-coordinates';wall.setAttribute('aria-describedby',wallHint.id);positionGroup.append(wallHint);
    listen(wall,'change',()=>{const current=selectedOpening(),wallIndex=Number(wall.value);if(!status.busy&&current?.id===o.id&&openingWalls[wallIndex]&&wallIndex!==current.wallIndex)patchOpening(o.id,{wallIndex});});
    numberField(positionGroup,'layout.openings.offset','opening-offsetMm',{min:0,action:v=>patchOpening(o.id,{offsetMm:v})});
    const alignActions=el('div','layout-opening-quick-actions'),center=button('layout.openings.center',()=>{
      const current=selectedOpening();if(!current||current.id!==o.id)return;
      const poly=state.room.polygonMm,a=poly[current.wallIndex],b=poly[(current.wallIndex+1)%poly.length],offsetMm=(Math.hypot(b[0]-a[0],b[1]-a[1])-current.widthMm)/2;
      if(offsetMm!==current.offsetMm)patchOpening(o.id,{offsetMm});
    });alignActions.append(center,copy(el('p','layout-help'),'layout.openings.dragHelp'));
    if(o.type==='window'){
      const group=openingGroup('layout.openings.window'),fields=el('div','layout-opening-fields');
      const label=el('label','layout-field'),kind=el('select');kind.id='layout-window-type';
      for(const key of ['fixed','glide']){
        const option=copy(el('option'),'layout.openings.'+key);option.value=key;kind.append(option);
      }
      label.append(copy(el('span'),'layout.openings.windowType'),kind);fields.append(label);group.append(fields);
      listen(kind,'change',()=>{
        if(!status.busy&&kind.value!==(selectedOpening()?.sash?'glide':'fixed'))
          patchOpening(o.id,kind.value==='glide'?{sash:'left',sashOpen:0}:{sash:'fixed'});
      });
      if(o.sash){
        numberField(fields,'layout.openings.sashOpen','opening-sashOpen',{min:0,max:100,unit:'%',action:v=>patchOpening(o.id,{sashOpen:v})});
        const side=el('select'),direction=el('label','layout-field');side.id='layout-window-slide';
        for(const key of ['left','right']){
          const option=copy(el('option'),key==='left'?'layout.openings.slideLeft':'layout.openings.slideRight');
          option.value=key;side.append(option);
        }
        direction.append(copy(el('span'),'layout.openings.slideDirection'),side);group.append(direction);
        listen(side,'change',()=>{if(!status.busy&&side.value!==selectedOpening()?.sash)patchOpening(o.id,{sash:side.value});});
      }
    }
    const sliding=o.type==='door'&&openingMotion(o)==='sliding';
    if(o.type==='door'){
      const motionGroup=openingGroup('layout.openings.motion');
      const motionFields=el('div','layout-opening-fields');motionGroup.append(motionFields);
      const motionLabel=el('label','layout-field');motionLabel.append(copy(el('span'),'layout.openings.motion'));
      const motion=el('select');motion.id='layout-opening-motion';
      for(const kind of ['hinged','sliding']){const option=copy(el('option'),`layout.openings.${kind}`);option.value=kind;motion.append(option);}
      motionLabel.append(motion);motionFields.append(motionLabel);
      listen(motion,'change',()=>{const current=selectedOpening();if(!status.busy&&current?.id===o.id&&['hinged','sliding'].includes(motion.value)&&motion.value!==openingMotion(current))emit({type:'SET_ROOM_OPENING_MOTION',id:o.id,motion:motion.value});});
      const prop=sliding?'openPercent':'openAngleDeg';numberField(motionFields,sliding?'layout.openings.openPercent':'layout.openings.angle',`opening-${prop}`,{min:0,max:sliding?100:120,unit:sliding?'%':'°',action:v=>patchOpening(o.id,{[prop]:v})});
      const directionLabel=el('label','layout-field');directionLabel.append(copy(el('span'),sliding?'layout.openings.slideDirection':'layout.openings.hinge'));
      const direction=el('select');direction.id=sliding?'layout-opening-slide-direction':'layout-opening-hinge';
      for(const side of ['left','right']){const option=copy(el('option'),`layout.openings.${sliding?'slide'+(side==='left'?'Left':'Right'):side}`);option.value=side;direction.append(option);}
      directionLabel.append(direction);motionGroup.append(directionLabel);
      const directionProp=sliding?'slideDirection':'hinge';
      listen(direction,'change',()=>{const current=selectedOpening();if(!status.busy&&current?.id===o.id&&['left','right'].includes(direction.value)&&direction.value!==current[directionProp])patchOpening(o.id,{[directionProp]:direction.value});});
    }
    openingEditor.append(alignActions,positionGroup);
    const remove=button('layout.openings.remove',()=>{if(selectedOpening()?.id===o.id)emit({type:'REMOVE_ROOM_OPENING',id:o.id});},'trash');remove.classList.add('layout-delete');openingEditor.append(remove);
  }
  function refreshOpeningValues(){
    const o=selectedOpening();if(!o)return;
    for(const prop of ['offsetMm','widthMm','heightMm',...(o.type==='door'?(openingMotion(o)==='sliding'?['openPercent']:['openAngleDeg']):['sillMm'])])value(`opening-${prop}`,o[prop]);
    const wall=openingEditor.querySelector('#layout-opening-wall');if(wall)wall.value=String(o.wallIndex);
    const hint=openingEditor.querySelector('#layout-opening-edit-wall-coordinates');if(hint)hint.textContent=openingWallCoordinates(o.wallIndex);
    const hinge=openingEditor.querySelector('#layout-opening-hinge');if(hinge)hinge.value=o.hinge;
    const kind=openingEditor.querySelector('#layout-window-type');if(kind)kind.value=o.sash?'glide':'fixed';
    const side=openingEditor.querySelector('#layout-window-slide');
    if(side){side.value=o.sash;value('opening-sashOpen',o.sashOpen);}
    const motion=openingEditor.querySelector('#layout-opening-motion');if(motion)motion.value=openingMotion(o);
    const direction=openingEditor.querySelector('#layout-opening-slide-direction');if(direction)direction.value=o.slideDirection;
    const heading=openingEditor.querySelector('#layout-opening-title');if(heading)heading.textContent=openingTitle(o);
    const preset=openingEditor.querySelector('#layout-opening-size-preset');if(preset)preset.value=openingSizes(o).some(([w,h])=>w===o.widthMm&&h===o.heightMm)?`${o.widthMm}x${o.heightMm}`:'custom';
  }
  function refreshOpenings(){
    refreshOpeningWalls();
    const all=roomOpenings();
    let addedSelection=false;
    if(pendingOpeningAdd){const added=all.find(o=>!pendingOpeningAdd.ids.has(o.id)&&o.type===pendingOpeningAdd.kind&&o.wallIndex===pendingOpeningAdd.wallIndex);if(added){openingId=added.id;addedSelection=true;}pendingOpeningAdd=null;}
    if(!all.some(o=>o.id===openingId))openingId=null;
    const key=JSON.stringify(all.map(o=>[o.id,openingTitle(o)]));
    if(key!==openingListKey){
      openingListKey=key;openingList.replaceChildren();
      for(const o of all){const row=el('li'),select=button('layout.openings.select',()=>{if(status.busy)return;openingId=o.id;onOpeningSelect(o.id);refreshOpenings();refreshOpeningValues();refreshStatus();revealOpening();releaseDetachedControls();},o.type);select.className='layout-object-button layout-opening-button';select.dataset.layoutOpeningId=o.id;select.replaceChildren(icon(o.type),el('span','layout-object-name',openingTitle(o)));select.setAttribute('aria-label',openingTitle(o));row.append(select);openingList.append(row);}
    }
    for(const b of openingList.querySelectorAll('[data-layout-opening-id]'))b.setAttribute('aria-pressed',String(b.dataset.layoutOpeningId===openingId));
    copy(openingInventoryTitle,'layout.openings.inventory',{count:all.length});
    openingEmpty.hidden=all.length>0||!!openingTool;openingList.hidden=!all.length;openingInventory.hidden=!all.length;buildOpeningEditor();openingEditor.hidden=!!openingTool||!selectedOpening();buildEditor();refreshOpeningMode();
    refreshSelectionButtons();
    if(addedSelection)revealOpening();
  }
  function refreshOpeningMode(){
    const key=openingTool?(openingTool.kind==='door'?openingTool.motion:openingTool.kind):null;
    const compact=!!selectedOpening()&&!openingTool,paletteKey=compact?`selected:${openingId}`:'expanded';
    // Keep a deliberately reopened palette open during value-only mirrors.
    if(paletteKey!==openingPaletteKey){openingToolOptions.open=!compact;openingPaletteKey=paletteKey;}
    openingToolSummary.hidden=!compact;openingToolbox.dataset.compact=String(compact);
    openingSelect.setAttribute('aria-pressed',String(!key));for(const [name,tool]of openingTools)tool.setAttribute('aria-pressed',String(name===key));
    copy(openingMode,key?'layout.openings.placing':'layout.openings.selectHelp',key?{type:tr(`layout.openings.${key}`)}:{});
  }
  function revealOpening(){showPanel('selection');setBrowserExpanded(false);panelHost.scrollTop=0;}
  function setOpeningTool(tool){
    if(disposed||JSON.stringify(tool)===JSON.stringify(openingTool))return;
    openingTool=tool;openingPlacementContainer.hidden=!tool;
    if(tool){openingId=null;showPanel('room');setBrowserExpanded(false);panelHost.scrollTop=0;}
    else if(panels.has(activePanel))panels.get(activePanel).hidden=false;
    refreshOpenings();refreshOpeningValues();refreshStatus();releaseDetachedControls();
  }
  function clearOpeningSelection(){
    if(disposed)return;openingId=null;refreshOpenings();refreshValues();refreshStatus();releaseDetachedControls();
  }
  function selectObject(id){
    if(disposed||status.busy)return;clearOpeningSelection();emit({type:'select',id});
  }

  const addSection = section('layout.add');
  const search=el('input','layout-catalog-search');
  search.type='search';search.id='layout-catalog-search';search.enterKeyHint='search';search.autocomplete='off';
  search.placeholder=tr('layout.catalog.find');search.setAttribute('aria-label',search.placeholder);
  const choices=el('div','layout-catalog-types'),typeButtons=new Map();
  const categoryKeys={all:'layout.browser.all',printers:'layout.browser.printers',furniture:'layout.catalog.furniture',gear:'layout.catalog.gear'};
  let category='all', galleryMachine=null;
  choices.setAttribute('role','group');choices.dataset.layoutLabel='layout.browser.filters';
  choices.setAttribute('aria-label',tr('layout.browser.filters'));
  for(const [type,key]of Object.entries(categoryKeys)){
    const pick=button(key,()=>{
      if(type!=='printers')savedOnly=false;
      if(type==='furniture')chooseSupport('');
      if(galleryMachine&&type!=='printers'){galleryMachine=null;search.value='';}
      category=type;populateMachines();
    });
    pick.dataset.catalogType=type;typeButtons.set(type,pick);choices.append(pick);
  }
  const hint=copy(el('p','layout-help layout-catalog-hint'),'layout.catalog.hint');
  const brandList=el('div','layout-catalog-brands'),matches=el('div','layout-catalog-matches');
  const catalogEmpty=copy(el('p','layout-help'),'layout.catalog.empty');catalogEmpty.setAttribute('role','status');
  const furnitureHeading=copy(el('h3','layout-catalog-heading'),categoryKeys.furniture);
  const gearHeading=copy(el('h3','layout-catalog-heading'),categoryKeys.gear);
  const furnitureAdd=el('div','layout-add-furniture'),gear=el('div','layout-add-furniture');
  const brands=new Map(),results=new Map(),gearButtons=new Map();
  const capacity=el('p','layout-help');capacity.id='layout-capacity';
  const touchHint=copy(el('p','layout-help layout-touch-add'),'layout.touch.add');
  // Keep these filters outside the plan and its history. The gallery owns the saved IDs.
  const favoritesKey='3d-print-rig:favorite-machines:v1';
  function readFavorites(){
    try{
      const raw=doc.defaultView?.localStorage?.getItem(favoritesKey);
      const saved=raw&&raw.length<=32768?JSON.parse(raw):null;
      if(Array.isArray(saved))return new Set(saved.filter(id=>byMachine.get(id)?.fullScene?.machineId===id));
    }catch{}
    return new Set();
  }
  let favorites=readFavorites(),savedOnly=false;
  const extraFilters=el('div','layout-catalog-tools');
  const savedFilter=button('layout.catalog.saved',()=>{
    category='printers';savedOnly=!savedOnly;
    if(galleryMachine){galleryMachine=null;search.value='';}
    populateMachines();
  },'bookmark');
  const sizeBox=el('div','layout-catalog-limits'),sizeFields=el('div','layout-limit-fields');
  sizeBox.id='layout-max-size';sizeBox.hidden=true;
  const sizeToggle=button('layout.catalog.limits',()=>{
    sizeBox.hidden=!sizeBox.hidden;populateMachines();
  },'measure');
  sizeToggle.setAttribute('aria-controls',sizeBox.id);
  const dimensions=['width','depth','height'],envelopes=new Map();
  for(const m of byMachine.values()){
    const size=standaloneEnvelope(m);
    if(size)envelopes.set(m,size);
  }
  const limits=dimensions.map(axis=>{
    const label=el('label'),input=el('input');
    input.type='text';input.inputMode='decimal';input.autocomplete='off';input.id='layout-max-'+axis;
    input.setAttribute('aria-describedby','layout-size-description');
    label.append(copy(el('span'),'layout.'+axis),input);sizeFields.append(label);
    listen(input,'input',populateMachines);
    listen(input,'keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();input.blur();}});
    return input;
  });
  const supportField=el('label','layout-catalog-surface'),supportSelect=el('select'),supportInfo=el('small');
  supportField.hidden=true;supportSelect.id='layout-catalog-support';supportInfo.id='layout-support-size';
  supportSelect.setAttribute('aria-describedby',supportInfo.id);
  supportField.append(copy(el('span'),'layout.support'),supportSelect,supportInfo);
  // Keep the level visible when a narrow select clips a long rack name.
  const levelLabel=(name,number)=>tr('layout.level',{number})+' · '+name;
  const sidewaysItems=new Set();
  let supportPick=null,supportKey='';
  function chooseSupport(surfaceId){
    supportPick=surfaceId?catalogSurface(state,selectedId,surfaceId):null;
    supportSelect.value=supportPick?.surfaceId??'';
    supportInfo.hidden=!supportPick;
    if(!supportPick)return;
    if(category==='furniture')category='all';
    const size=dimensions.map(axis=>Math.floor(supportPick[axis]*10)/10).join(' × ')+' mm';
    supportInfo.textContent=tr('layout.catalog.clearSize',{size});
  }
  listen(supportSelect,'change',()=>{chooseSupport(supportSelect.value);populateMachines();});
  function syncSupport(force=false){
    const parent=state?.furniture.find(f=>f.id===selectedId&&(f.type==='shelf'||(f.type==='desk'&&!f.modelId)));
    const key=parent?JSON.stringify([parent,title(parent),state.room.wallHeightMm]):'';
    if(!force&&key===supportKey)return;
    supportKey=key;
    const previous=supportPick;
    supportField.hidden=!parent;
    const empty=el('option','',tr('layout.catalog.noSurface'));empty.value='';
    supportSelect.replaceChildren(empty);
    if(parent){
      const name=title(parent);
      for(const [i,level]of (parent.levels??[{id:'top'}]).entries()){
        const option=el('option','',parent.levels?levelLabel(name,i+1):name);
        option.value=level.id;supportSelect.append(option);
      }
    }
    chooseSupport(parent&&previous?.parentId===parent.id?previous.surfaceId:'');
    if(previous&&!force)populateMachines();
  }
  function findForSupport(parent){
    if(status.busy||selectedId!==parent.id)return;
    search.value='';galleryMachine=null;category='all';resetSizeFilters();
    chooseSupport(parent.levels?.at(-1).id??'top');populateMachines();
    revealSheet();onReveal();showPanel('add');panelHost.scrollTop=0;
    supportSelect.focus({preventScroll:true});
  }
  function addFromCatalog(machineId){
    const action={type:'add',kind:'printer',machineId};
    if(supportPick){
      const {parentId,surfaceId,yawDeg}=supportPick;
      Object.assign(action,{parentId,surfaceId,yawDeg:yawDeg+(sidewaysItems.has(machineId)?90:0),fromSurface:true});
    }
    emit(action);
  }
  const deskDimensions=button('layout.catalog.desk',()=>{
    const d=selectedDesk();
    if(!d)return;
    limits[0].value=String(d.widthMm);limits[1].value=String(d.depthMm);populateMachines();
  },'desk');
  function selectedDesk(){return state?.furniture.find(f=>f.id===selectedId&&f.type==='desk'&&!f.modelId);}
  const sizeDescription=copy(el('span'),'layout.catalog.dimensions');sizeDescription.id='layout-size-description';
  sizeBox.append(sizeDescription,sizeFields,deskDimensions,copy(el('p','layout-help'),'layout.catalog.limitHint'));
  const outcome=el('div','layout-catalog-outcome'),foundLabel=el('span');
  foundLabel.setAttribute('role','status');foundLabel.setAttribute('aria-atomic','true');
  const clearFilters=button('layout.catalog.clear',()=>{
    search.value='';galleryMachine=null;resetSizeFilters();populateMachines();sizeToggle.focus({preventScroll:true});
  });
  function resetSizeFilters(){
    chooseSupport('');
    for(const input of limits)input.value='';
    savedOnly=false;sizeBox.hidden=true;
  }
  function readLimit(input){
    const value=input.value.trim().normalize('NFKC').replace(',','.');
    const max=value===''?Infinity:Number(value);
    const invalid=!!value&&(!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(value)||!Number.isFinite(max)||max<=0);
    input.setAttribute('aria-invalid',String(invalid));
    return invalid?NaN:max;
  }
  function refreshFavorites(){
    const ids=readFavorites();
    if(ids.size===favorites.size&&[...ids].every(id=>favorites.has(id)))return;
    favorites=ids;
    if(savedOnly)populateMachines();
    else savedFilter.hidden=!favorites.size||!['all','printers'].includes(category);
  }
  function favoritesChanged(event){if(event.key===favoritesKey||event.key===null)refreshFavorites();}
  doc.defaultView?.addEventListener?.('storage',favoritesChanged);
  doc.defaultView?.addEventListener?.('pageshow',refreshFavorites);
  const sizeSummary=el('span','layout-size-summary');
  extraFilters.append(sizeToggle,savedFilter,sizeSummary);outcome.append(foundLabel,clearFilters);
  addSection.append(search,choices,supportField,extraFilters,sizeBox,outcome,hint,touchHint,capacity,brandList,furnitureHeading,furnitureAdd,gearHeading,gear,matches,catalogEmpty);
  function placeButton(key,select){
    const b=button(key,()=>{if(byMachine.has(select.value))addFromCatalog(select.value);},'plus');
    b.classList.add('layout-place-button');b.dataset.layoutTooltip=key;b.title=tr(key);
    copy(b.querySelector('span'),'layout.catalog.place');
    return b;
  }
  // Use the same initial sizes as placement. Editable desks and shelves
  // are compared at their starting size, never at a selected item's pose.
  const fixedSizes=new Map();
  function addSizedButton(group,b,source){
    const size=el('small','layout-item-size',catalogSize(source));
    size.id='layout-item-size-'+fixedSizes.size;
    size.hidden=true;
    b.append(size);group.append(b);fixedSizes.set(b,{source,size,label:b.querySelector('span')});
  }
  function addGear(m,key){
    const b=button(key,()=>addFromCatalog(m.id),'dryer');
    gearButtons.set(m.id,b);
    addSizedButton(gear,b,m);
  }
  function furniture(key,kind,source,makeCopy){
    const b=button(key,()=>emit(makeCopy?{type:'add',kind,copy:makeCopy()}:{type:'add',kind}),kind==='storage'?'shelf':kind);
    addSizedButton(furnitureAdd,b,source);
  }
  furniture('layout.addDesk','desk',createDesk());
  furniture('layout.addShelf','shelf',createShelf());
  furniture('layout.addBiquPopStation','popstation_mini',createPopStation());
  for(const [i,rack]of BIQU_VAULTS.entries())furniture(i?'layout.addVaultExpansion':'layout.addVaultMain','storage',rack,()=>createBiquVault(rack.id));
  for(const station of STATIONS)furniture('layout.station.'+station.key,'desk',station,()=>createStation(station.id));
  for(const [i,rack]of WHALEN_RACKS.entries())furniture(i?'layout.addWhalen77':'layout.addWhalen48','shelf',rack,()=>createWhalenRack(rack.id));
  for(const dryer of machines.filter(row=>row.category==='filament-dryer'&&['unit','assembled'].includes(row.component))){
    const label=dryer.component==='unit'?`layout.dryer.${dryer.variant}`:`layout.bqdry.${dryer.variant}`;
    addGear(dryer,label);
  }
  if(byMachine.has(VAULT_SOLO_MACHINE_ID))addGear(byMachine.get(VAULT_SOLO_MACHINE_ID),'layout.bqdry.addSoloContainer');
  for(const [family,title] of [['bambu','Bambu Lab'],['qidi','QIDI'],['creality','Creality'],['flashforge','Flashforge'],['elegoo','ELEGOO'],['axiloop','AXILOOP'],['voron','VORON'],['cad','CAD']]){
    const options=machines.filter(m=>family==='voron'?m.id.startsWith('voron_'):m.family===family);
    if(!options.length)continue;
    if(family==='bambu'&&byMachine.has('bambu-ams-ht'))options.push(byMachine.get('bambu-ams-ht'));
    const bar=el('div','layout-add-printer'),select=el('select');
    select.id='layout-'+family;select.setAttribute('aria-label',title);
    brands.set(family,{select,options,bar});
    for(const m of options){
      const opt=el('option');
      opt.value=m.id;select.append(opt);
    }
    const dims=el('small','layout-picker-size'),field=el('div','layout-picker-field');
    function showDimensions(){
      const m=byMachine.get(select.value);
      dims.textContent=m?catalogSize(m):'';
    }
    brands.get(family).showDimensions=showDimensions;
    listen(select,'change',showDimensions);
    field.append(select,dims);
    bar.append(field,placeButton('layout.'+family+'.add',select));brandList.append(bar);
  }
  const allHeading=copy(el('h3','layout-catalog-heading'),'layout.catalog.browse');

  const printerAdd = el('div', 'layout-add-printer'), machineSelect = el('select');
  machineSelect.id = 'layout-machine'; machineSelect.setAttribute('aria-label',tr('layout.choosePrinter'));
  const addMachine=placeButton('layout.addPrinter',machineSelect);
  function catalogSize(m){
    const dims=dimensions.map(axis=>itemDimension(m,axis));
    const turned=sidewaysItems.has(m.id);
    if(turned)[dims[0],dims[1]]=[dims[1],dims[0]];
    return dims.every(mm=>Number.isFinite(mm)&&mm>0)?dims.map(mm=>Math.ceil(mm*10)/10).join(' × ')+' mm'+(turned?' · 90°':''):'';
  }
  function itemDimension(m,axis){
    return envelopes.get(m)?.[axis]??m.dimensionsMm?.[axis]??m[axis+'Mm'];
  }
  const noPrinters=el('option');noPrinters.value='';
  let visibleResults=new Set(),listedOptions=new Set(),brandsPrintersOnly=null;
  function refreshCatalogText(){
    noPrinters.textContent=tr('layout.noPrinters');
    for(const item of results.values()){
      const m=item.machine,label=machineLabel(m);
      const alias=m.family==='axiloop'?'MC 8 '+m.variant.replace('-',' '):m.id.startsWith('voron_v24_')?'V24 V2.4 2.4':m.id.startsWith('voron_v02')?'V0 V0.2 V02':m.id==='bambu-e1'?tr('layout.e1.alias'):m.id==='elegoo-centauri-carbon'?'CC1 CC 1 Centauri Carbon 1':m.id==='elegoo-centauri-carbon-2-combo'?'CC2 CC 2':'';
      item.name.textContent=item.option.textContent=label;
      const cad=m.family==='cad'?['CAD',m.source,m.alias].join(' '):'';
      item.searchText=compactSearch([label,m.label!==label?m.label:'',m.id,alias,m.perch?'BIQU':'',cad].join(' '));
    }
    for(const {options,select}of brands.values()){
      const opts=select.options;
      for(const [i,m]of options.entries())opts[i].textContent=machineLabel(m);
    }
    if(galleryMachine)search.value=machineLabel(byMachine.get(galleryMachine));
  }
  function updateBrands(printersOnly){
    if(brandsPrintersOnly===printersOnly)return;
    brandsPrintersOnly=printersOnly;
    for(const {bar,options,select,showDimensions}of brands.values()){
      const first=options.find(m=>!isEquipment(m)),opts=select.options;
      bar.hidden=printersOnly&&!first;
      for(const [index,m]of options.entries()){
        const hidden=printersOnly&&isEquipment(m);
        if(opts[index].hidden!==hidden)opts[index].hidden=hidden;
        if(hidden&&m.id===select.value&&first)select.value=first.id;
      }
      showDimensions();
    }
  }
  function updateMachineOptions(next){
    if(!next.size)next.add(noPrinters);
    // Removing options preserves catalog order. Only the suffix starting at
    // the first restored option needs to be appended in order.
    const tail=[];
    for(const o of next)if(tail.length||!listedOptions.has(o))tail.push(o);
    if(!tail.length&&next.size===listedOptions.size)return;
    const old=machineSelect.value;
    for(const o of listedOptions)if(!next.has(o))o.remove();
    if(tail.length)machineSelect.append(...tail);
    listedOptions=next;
    const value=next.has(results.get(old)?.option)?old:machineSelect.options[0].value;
    if(machineSelect.value!==value)machineSelect.value=value;
  }
  function populateMachines() {
    const tokens=normalizeSearch(search.value).split(' ').filter(Boolean);
    const matchesTokens=text=>tokens.every(token=>text.includes(token));
    const includes=text=>!tokens.length||matchesTokens(compactSearch(text));
    const max=limits.map(readLimit),invalid=max.some(Number.isNaN);
    const limited=max.some(v=>v!==Infinity);
    const filtered=limited||savedOnly||!!supportPick;
    const showRows=!!tokens.length||filtered;
    const previousTurns=new Set(sidewaysItems);sidewaysItems.clear();
    const fits=(m,turn)=>dimensions.every((axis,i)=>{
      const limit=supportPick?Math.min(max[i],supportPick[axis]):max[i];
      if(limit===Infinity)return true;
      const mm=itemDimension(m,turn&&i<2?dimensions[1-i]:axis);
      return Number.isFinite(mm)&&mm>0&&mm<=limit;
    });
    const eligible=m=>{
      if(!filtered)return true;
      if(savedOnly&&!favorites.has(m.id))return false;
      if(fits(m,false))return true;
      if(!supportPick||!fits(m,true))return false;
      sidewaysItems.add(m.id);return true;
    };
    function refreshTurn(m,node){
      if(node&&previousTurns.has(m.id)!==sidewaysItems.has(m.id))node.textContent=catalogSize(m);
    }
    const visible=type=>category==='all'||category===type;
    sizeSummary.hidden=!sizeBox.hidden||!limited||invalid;
    if(!sizeSummary.hidden)sizeSummary.textContent=dimensions.flatMap((axis,i)=>
      max[i]===Infinity?[]:[tr('layout.'+axis)+' ≤ '+max[i]]).join(' · ')+' mm';
    sizeToggle.setAttribute('aria-expanded',String(!sizeBox.hidden));
    sizeToggle.dataset.limited=String(limited);
    savedFilter.hidden=!visible('printers')||(!favorites.size&&!savedOnly);
    savedFilter.setAttribute('aria-pressed',String(savedOnly));
    deskDimensions.hidden=!selectedDesk();
    for(const [type,b]of typeButtons)b.setAttribute('aria-pressed',String(category===type));
    brandList.hidden=showRows||!visible('printers');
    updateBrands(category==='printers');
    let tools=0,tables=0;
    const detail=limited||!!supportPick||!sizeBox.hidden;
    furnitureAdd.dataset.sized=gear.dataset.sized=String(detail);
    for(const [b,{source,size,label}]of fixedSizes){
      const table=b.parentNode===furnitureAdd;
      const key=table?[label.textContent,b.dataset.layoutCommand,source.id,source.model].join(' '):[machineLabel(source),source.id,label.textContent].join(' ');
      b.hidden=(table&&!!supportPick)||!visible(table?'furniture':'gear')||!eligible(source)||!includes(key);
      refreshTurn(source,size);
      if(b.hidden)continue;
      if(table)tables++;else tools++;
      const hide=!detail||!size.textContent;
      if(size.hidden!==hide){
        size.hidden=hide;
        if(hide)b.removeAttribute('aria-describedby');
        else b.setAttribute('aria-describedby',size.id);
      }
    }
    furnitureHeading.hidden=furnitureAdd.hidden=!tables;
    gear.hidden=!tools;
    let hasAccessory=false;
    const showKits=tokens.some(t=>'perch'.includes(t)||t==='panda'||t==='biqu');
    const shown=new Set(),options=new Set();
    for(const item of galleryMachine?[results.get(galleryMachine)]:results.values()){
      const {machine:m,accessory}=item;
      if((m.perch&&!showKits)||!visible(accessory?'gear':'printers')||!eligible(m))continue;
      if(!galleryMachine&&!matchesTokens(item.searchText))continue;
      if(accessory)hasAccessory=true;
      if(showRows||accessory)shown.add(item.button);
      if(tokens.length||!accessory)options.add(item.option);
    }
    if(previousTurns.size||sidewaysItems.size)for(const item of results.values())refreshTurn(item.machine,item.size);
    for(const b of visibleResults)if(!shown.has(b))b.hidden=true;
    for(const b of shown)if(!visibleResults.has(b))b.hidden=false;
    visibleResults=shown;
    gearHeading.hidden=!tools&&(!hasAccessory||showRows);
    const found=shown.size+tables+tools;
    matches.hidden=!shown.size;addSection.dataset.searching=String(showRows);
    outcome.hidden=!showRows;
    if(!outcome.hidden)copy(foundLabel,invalid?'layout.catalog.limitError':'layout.catalog.count',{count:found});
    hint.hidden=filtered;
    printerAdd.hidden=allHeading.hidden=!options.size;
    catalogEmpty.hidden=filtered||!!found||(!brandList.hidden&&!!options.size);
    updateMachineOptions(options);refreshPickerSize();
    addMachine.disabled = status.busy || !byMachine.has(machineSelect.value);
  }
  function normalizeSearch(text){return text.normalize('NFKC').toLowerCase().replace(/[-_.·・\s]+/g,' ').trim();}
  // Query tokens have no spaces, so compact text also covers every literal hit.
  function compactSearch(text){return normalizeSearch(text).replaceAll(' ','');}
  const pickerSize=el('small','layout-picker-size'),pickerField=el('div','layout-picker-field');
  function refreshPickerSize(){
    const current=byMachine.get(machineSelect.value);
    const text=current?catalogSize(current):'';
    if(pickerSize.textContent!==text)pickerSize.textContent=text;
  }
  pickerSize.id='layout-picker-dimensions';machineSelect.setAttribute('aria-describedby',pickerSize.id);
  listen(machineSelect,'change',refreshPickerSize);
  pickerField.append(machineSelect,pickerSize);printerAdd.append(pickerField,addMachine);brandList.append(allHeading,printerAdd);
  for(const m of [...machines,...perches]){
    if(gearButtons.has(m.id)||m.category==='filament-dryer')continue;
    const b=el('button','layout-catalog-result'),name=el('span'),option=el('option'),accessory=isEquipment(m);
    b.type='button';b.dataset.catalogId=m.id;b.hidden=true;option.value=m.id;
    b.append(icon(accessory?'dryer':'printer'),name);
    const sizeText=catalogSize(m),size=sizeText?el('small','',sizeText):null;if(size)b.append(size);
    b.append(copy(el('strong'),'layout.catalog.place'));
    listen(b,'click',()=>addFromCatalog(m.id));
    results.set(m.id,{machine:m,accessory,button:b,name,option,size});matches.append(b);
  }
  refreshCatalogText();
  listen(search,'input',()=>{galleryMachine=null;populateMachines();});
  listen(search,'keydown',event=>{
    if(event.key!=='Enter'||event.isComposing||event.repeat||!search.value.trim()||status.busy)return;
    const targets=[...matches.children,...furnitureAdd.children,...gear.children].filter(b=>!b.hidden);
    if(targets.length===1){event.preventDefault();targets[0].click();}
  });
  const manufacturerNote=el('aside','layout-manufacturer-note');
  manufacturerNote.append(copy(el('h3'),'layout.manufacturer.title'),copy(el('p'),'layout.manufacturer.message'));
  const manufacturerContacts=el('p','layout-manufacturer-contacts');
  const manufacturerEmail=el('a','','info@psych0h3ad.tech');manufacturerEmail.href='mailto:info@psych0h3ad.tech';
  const manufacturerX=el('a','','X (@Psych0h3ad)');manufacturerX.href='https://x.com/Psych0h3ad';manufacturerX.target='_blank';manufacturerX.rel='noopener noreferrer';
  manufacturerContacts.append(manufacturerEmail,manufacturerX);manufacturerNote.append(manufacturerContacts);addSection.append(manufacturerNote);
  const objectSection = section('layout.objects'), objectCount = el('span','layout-count');
  objectSection.id='layout-nav-objects';objectSection.classList.add('layout-browser');
  const objectHeading=el('div','layout-section-heading');objectHeading.append(objectSection.firstChild,objectCount);objectSection.append(objectHeading);
  const objectSearch=el('input','layout-object-search');objectSearch.type='search';objectSearch.id='layout-object-search';
  objectSearch.placeholder=tr('layout.browser.search');objectSearch.setAttribute('aria-label',tr('layout.browser.search'));
  objectSearch.setAttribute('aria-controls','layout-objects layout-groups');objectSection.append(objectSearch);
  const filters=el('div','layout-object-filters');filters.setAttribute('role','group');filters.dataset.layoutLabel='layout.browser.filters';filters.setAttribute('aria-label',tr('layout.browser.filters'));
  for(const type of ['all','printers','furniture','units']){
    const b=button(`layout.browser.${type}`,()=>{objectType=type;filterObjects();});b.dataset.layoutFilter=type;
    filterButtons.set(type,b);filters.append(b);
  }
  objectSection.append(filters);
  const selectionHint=copy(el('p','layout-help layout-selection-hint'),'layout.selection.hint');selectionHint.id='layout-selection-hint';
  const selectionActions=el('div','layout-selection-actions');selectionActions.id='layout-selection-actions';selectionActions.hidden=true;
  const selectionCount=copy(el('span','layout-count'),'layout.selection.count',{count:0});selectionCount.id='layout-selection-count';selectionCount.setAttribute('aria-live','polite');selectionCount.setAttribute('aria-atomic','true');
  selectionActions.setAttribute('role','group');selectionActions.setAttribute('aria-labelledby',selectionCount.id);
  const groupPicked=button('layout.selection.group',createPickedGroup,'group');
  const duplicatePicked=button('layout.selection.duplicate',()=>{if(pickedRoots.size)emit({type:'duplicate',selectionIds:[...pickedRoots]});},'duplicate');
  const clearPicked=button('layout.selection.clear',()=>setPickedRootIds([]),'minus');
  selectionActions.append(selectionCount,groupPicked,duplicatePicked,clearPicked);objectSection.append(selectionHint,selectionActions);
  const list=el('ul','layout-object-list'), empty=copy(el('p','layout-empty'),'layout.empty');
  list.id='layout-objects';
  const browserScroll=el('div','layout-browser-scroll');browserScroll.append(list);objectSection.append(browserScroll,empty);
  const noMatches=copy(el('p','layout-empty'),'layout.browser.noMatches');noMatches.id='layout-object-no-matches';noMatches.hidden=true;objectSection.append(noMatches);
  const reveal=button('layout.browser.reveal',()=>{objectSearch.value='';objectType='all';filterObjects();browserRows.get(selectedId)?.node.scrollIntoView?.({block:'nearest'});});
  reveal.id='layout-reveal-selected';reveal.hidden=true;objectSection.append(reveal);
  listen(objectSearch,'input',filterObjects);
  listen(objectSearch,'keydown',event=>{
    if(event.key!=='Escape'||event.isComposing)return;
    event.preventDefault();event.stopPropagation?.();
    if(objectSearch.value){objectSearch.value='';filterObjects();}
    else if(typeof onObjectSearchEscape==='function')onObjectSearchEscape();
  });
  const farmSection=section('layout.farm'), farmSummary=el('p','layout-count');
  farmSection.id='layout-farm';
  const farmHelp=copy(el('p','layout-help'),'layout.group.help');farmHelp.id='layout-group-help';
  const createForm=el('form','layout-group-create'), nameLabel=el('label','layout-field');
  nameLabel.append(copy(el('span'),'layout.group.name'));
  const groupName=el('input');groupName.type='text';groupName.id='layout-group-name';groupName.required=true;groupName.maxLength=80;
  groupName.required=false;groupName.placeholder=tr('layout.group.defaultName');
  groupName.setAttribute('aria-describedby',farmHelp.id);nameLabel.append(groupName);
  const pickedSummary=el('p','layout-count');pickedSummary.id='layout-group-picked';
  const createGroup=button('layout.group.create',createPickedGroup,'group');
  createGroup.setAttribute('aria-describedby',pickedSummary.id);
  listen(createForm,'submit',event=>{event.preventDefault();if(!createGroup.disabled)createGroup.click();});
  listen(groupName,'keydown',event=>{if(event.key==='Enter'){event.preventDefault();if(!createGroup.disabled)createGroup.click();}});
  listen(groupName,'input',refreshGroupDraft);
  createForm.append(nameLabel,pickedSummary,createGroup);
  const groupList=el('ul','layout-object-list layout-group-list'), noGroups=copy(el('p','layout-help'),'layout.group.empty');
  groupList.id='layout-groups';browserScroll.append(groupList);
  const libraryHeading=copy(el('h3'),'layout.group.library'), libraryList=el('ul','layout-group-library');
  libraryList.id='layout-group-library';
  const noTemplates=copy(el('p','layout-help'),'layout.group.libraryEmpty');
  const bulkTools=el('div','layout-row layout-bulk-tools');
  bulkTools.append(button('layout.selection.all',()=>setPickedRootIds(roots().map(e=>e.id)),'group'),button('layout.selection.clear',()=>setPickedRootIds([]),'minus'),button('layout.selection.copy',()=>emit({type:'copy',selectionIds:[...pickedRoots]}),'duplicate'));
  const clipboardHelp=copy(el('p','layout-help'),'layout.clipboard.help');
  farmSection.id='layout-nav-farm';
  farmSection.append(farmSummary,farmHelp,bulkTools,createForm,clipboardHelp,noGroups);
  const unitTools=el('details','layout-unit-tools'),unitSummary=copy(el('summary'),'layout.browser.unitTools',{count:0});
  unitTools.append(unitSummary,farmSection);objectSection.append(unitTools);
  const savedUnits=el('details','layout-saved-units');savedUnits.append(copy(el('summary'),'layout.group.library'),libraryHeading,libraryList,noTemplates);addSection.append(savedUnits);
  const editorSection=section('layout.selection'), editor=el('div','layout-editor'); editorSection.append(editor,openingEditor);
  const warningSection=section('layout.checks'), issueList=el('ul','layout-issues'); warningSection.append(issueList);
  const renderSection=section('layout.finalRender');
  const renderButton=button('layout.render','render','render');renderButton.classList.add('layout-primary','layout-render-button');renderButton.id='layout-render';
  const renderHelp=copy(el('p','layout-help'),'layout.renderHelp');
  const quick=button('layout.quickPNG','quick-png','render'),quickHelp=copy(el('p','layout-help'),'layout.quickHelp');
  quick.id='layout-quick-png';quick.classList.add('layout-render-button');
  const progress=el('progress','layout-render-progress');progress.hidden=true;
  const renderMessage=el('p','layout-render-message');renderMessage.setAttribute('role','status');renderMessage.setAttribute('aria-live','polite');
  const cancel=button('layout.cancel','cancel');cancel.classList.add('layout-cancel');cancel.hidden=true;
  renderSection.append(quick,quickHelp,renderButton,renderHelp);
  const scope=section('layout.about');scope.append(copy(el('p','layout-scope'),'layout.scope'));
  const manufacturerDetails=el('details','layout-add-help');manufacturerDetails.append(copy(el('summary'),'layout.manufacturer.title'),manufacturerNote);addSection.append(manufacturerDetails);
  const tabs=el('div','layout-workspace-tabs');tabs.setAttribute('role','tablist');tabs.dataset.layoutLabel='layout.settings';tabs.setAttribute('aria-label',tr('layout.settings'));
  const panelHost=el('div','layout-workspace-panels'),outputPanel=el('div','layout-output-panel');outputPanel.append(renderSection,warningSection,scope);
  const openingPlacementContainer=el('div','layout-opening-placement');openingPlacementContainer.id='layout-opening-blueprint';openingPlacementContainer.hidden=true;panelHost.append(openingPlacementContainer);
  for(const [name,target]of [['selection',editorSection],['add',addSection],['room',roomSection],['output',outputPanel]]){
    target.id=`layout-nav-${name}`;target.setAttribute('role','tabpanel');target.setAttribute('aria-labelledby',`layout-tab-${name}`);panels.set(name,target);
    const tab=button(`layout.nav.${name}`,()=>{revealSheet();showPanel(name);},name);tab.id=`layout-tab-${name}`;tab.dataset.layoutTab=name;tab.setAttribute('role','tab');tab.setAttribute('aria-controls',target.id);
    listen(tab,'keydown',event=>{
      if(event.altKey||event.ctrlKey||event.metaKey||event.isComposing)return;
      const names=[...panels.keys()],index=names.indexOf(name);let next;
      if(event.key==='ArrowRight')next=names[(index+1)%names.length];else if(event.key==='ArrowLeft')next=names[(index+names.length-1)%names.length];
      else if(event.key==='Home')next=names[0];else if(event.key==='End')next=names.at(-1);else return;
      event.preventDefault();showPanel(next);tabButtons.get(next).focus();
    });
    tabButtons.set(name,tab);tabs.append(tab);panelHost.append(target);
  }
  const notices=el('div','layout-workspace-notices');notices.append(feedback,boundsNotice);
  const busyArea=el('div','layout-workspace-progress');busyArea.id='layout-workspace-progress';busyArea.hidden=true;busyArea.append(progress,renderMessage,cancel);
  const browserBody=el('div','layout-browser-body');browserBody.id='layout-browser-body';
  browserBody.append(...[...objectSection.children].filter(n=>n!==objectHeading));
  const browserToggle=button('layout.browser.showItems',()=>setBrowserExpanded(!browserExpanded));browserToggle.id='layout-browser-toggle';browserToggle.setAttribute('aria-controls',browserBody.id);objectHeading.append(browserToggle);objectSection.append(browserBody);
  const tabRow=el('div','layout-tab-row'),more=button('layout.planActions',()=>toggleActions(!actionsShown),'more',{titleOnly:true});
  more.classList.add('layout-more');more.setAttribute('aria-controls',actions.id);
  tabRow.append(tabs,more);
  let actionsShown=false,autoRaised=false;
  const phone=()=>doc.defaultView?.matchMedia?.('(max-width:680px) and (min-height:501px), (max-width:540px)')?.matches;
  function toggleActions(show){
    actionsShown=show;root.dataset.actions=String(show);more.setAttribute('aria-expanded',String(show));
    if(show)revealSheet();
  }
  function raiseCatalog(){
    if(phone()&&root.dataset.sheet!=='large'){autoRaised=true;setSheet('large');}
  }
  listen(actions,'click',event=>{if(event.target.closest?.('button'))toggleActions(false);});
  listen(root,'keydown',event=>{
    if(actionsShown&&event.key==='Escape'){toggleActions(false);more.focus();event.stopPropagation();event.preventDefault();}
  });
  listen(search,'focus',raiseCatalog);
  const grip=el('button','layout-sheet-handle');
  grip.type='button';
  let sheetStart=null,swiped=false;
  function setSheet(mode){
    const key=mode==='compact'?'layout.panel.expand':'layout.panel.collapse';
    if(mode==='compact')toggleActions(false);
    if(mode!=='large')autoRaised=false;
    root.dataset.sheet=mode;grip.dataset.layoutLabel=key;
    grip.setAttribute('aria-label',tr(key));grip.setAttribute('aria-expanded',String(mode!=='compact'));
  }
  function revealSheet(){if(root.dataset.sheet==='compact')setSheet('normal');}
  setSheet('normal');toggleActions(false);
  listen(grip,'pointerdown',event=>{
    if(event.isPrimary===false||event.button!==0)return;
    sheetStart=event.clientY;swiped=false;grip.setPointerCapture?.(event.pointerId);
  });
  listen(grip,'pointercancel',()=>{sheetStart=null;});
  listen(grip,'pointerup',event=>{
    if(event.isPrimary===false||sheetStart===null)return;
    const delta=event.clientY-sheetStart;sheetStart=null;
    if(Math.abs(delta)<25)return;
    swiped=true;
    const modes=['compact','normal','large'],index=modes.indexOf(root.dataset.sheet);
    setSheet(modes[Math.max(0,Math.min(2,index-Math.sign(delta)))]);
  });
  listen(grip,'click',event=>{
    if(!swiped||!event.detail)setSheet(root.dataset.sheet==='compact'?'normal':'compact');
    swiped=false;
  });
  root.replaceChildren(grip,actions,notices,tabRow,panelHost,objectSection,busyArea);
  setBrowserExpanded(browserExpanded);
  showPanel('selection');
  container.replaceChildren(root);

  function showPanel(name){
    if(disposed||status.busy||!panels.has(name))return;
    if(openingTool&&name!=='room')emit({type:'room-opening-select'});
    toggleActions(false);
    if(name==='add'){refreshFavorites();raiseCatalog();}
    else if(autoRaised)setSheet('normal');
    const changed=name!==activePanel;
    if(changed)panelScrolls.set(activePanel,panelHost.scrollTop||0);
    activePanel=name;
    for(const [key,panel]of panels){panel.hidden=key!==name||!!openingTool;const tab=tabButtons.get(key);tab.setAttribute('aria-selected',String(key===name));tab.tabIndex=key===name?0:-1;}
    // Restore after showing the destination so its own content bounds scrolling.
    if(changed)panelHost.scrollTop=panelScrolls.get(name)||0;
    else if(name==='add')panelHost.scrollTop=0;
  }
  function setBrowserExpanded(expanded){
    browserExpanded=expanded;browserBody.hidden=!expanded;objectSection.dataset.collapsed=String(!expanded);browserToggle.setAttribute('aria-expanded',String(expanded));
    const key=expanded?'layout.browser.hideItems':'layout.browser.showItems';copy(browserToggle.querySelector('span'),key);browserToggle.dataset.layoutLabel=key;browserToggle.setAttribute('aria-label',tr(key));
  }

  function machineLabel(m) {
    if(m?.family==='cad')return m.label+' · '+(m.frameOnly?tr('layout.cad.frame'):'CAD');
    if(m?.id?.startsWith('voron_')&&m.label){
      const [model,variant]=m.label.split(' · ');
      const key=({'standard printed assembly':'printed','R2 standard printed assembly':'r2',
        'LDO CNC AWD reference':'ldo','Half Z':'half',Custom:'custom'})[variant];
      if(key)return model+' · '+tr('layout.catalog.'+key);
    }
    if(m?.id==='creality-k3-4')return tr('layout.k3.loaded');
    if(m?.category==='filament-dryer'&&['base','container'].includes(m.component))return tr(`layout.bqdry.${m.component}`,{name:m.label});
    return String(m?.label || m?.name || m?.title || m?.id || '');
  }
  function selectedSourceURL(m){if(['bambu','qidi','creality','flashforge','elegoo','axiloop','cad'].includes(m?.family)||m?.category==='filament-dryer')return m.sourceURL;return printerSourcesURL(m,doc.location?.href||doc.defaultView?.location?.href,doc.documentElement?.lang||'en');}
  function entities() { return [...(state?.furniture||[]),...(state?.printers||[])]; }
  function groups() { return Array.isArray(state?.groups)?state.groups:[]; }
  function isGroup(e) { return groups().some(g=>g.id===e.id); }
  function selected() { return groups().find(e=>e.id===selectedId)||entities().find(e=>e.id===selectedId); }
  function roots() { return [...(state?.furniture||[]),...(state?.printers||[]).filter(p=>p.attachment?.parentId===null&&p.attachment.surfaceId==='floor')]; }
  function assignedGroup(id) { const parent=state?.printers?.find(p=>p.id===id)?.attachment.parentId;return groups().find(g=>g.memberIds?.includes(id)||(parent&&g.memberIds?.includes(parent))); }
  function unitTitle(group){const code=groupLabel(state,group.id);return code?`${code} · ${group.name}`:String(group.name);}
  function unitBadge(group){const badge=el('span','layout-unit-badge',groupLabel(state,group.id));badge.dataset.layoutUnitCode='';return badge;}
  function members(ids) {
    const rootIds=new Set(ids), furniture=(state?.furniture||[]).filter(f=>rootIds.has(f.id)), furnitureIds=new Set(furniture.map(f=>f.id));
    const printers=(state?.printers||[]).filter(p=>furnitureIds.has(p.attachment?.parentId)||(p.attachment?.parentId===null&&p.attachment.surfaceId==='floor'&&rootIds.has(p.id)));
    return [...furniture,...printers];
  }
  function isEquipment(m){return ['filament-dryer','filament-system','extruder-cooler','air-purifier'].includes(m?.category);}
  function isAccessory(e){return isEquipment(byMachine.get(e.machineId));}
  function counts(all) {
    const printers=all.filter(e=>'machineId' in e&&!isAccessory(e)).length;
    return {furniture:all.length-printers,printers};
  }
  function prunePickedRoots() {
    const available=new Set(roots().map(e=>e.id));
    for(const id of pickedRoots)if(!available.has(id))pickedRoots.delete(id);
  }
  function notifyPickedChange() {
    if(disposed||(pickedRoots.size===notifiedPickedRoots.size&&[...pickedRoots].every(id=>notifiedPickedRoots.has(id))))return;
    // Publish the snapshot before calling the app: update or a same-ID echo is a no-op.
    notifiedPickedRoots=new Set(pickedRoots);
    try{onPickedChange([...pickedRoots]);}catch(error){showError(error?.message);}
  }
  function createPickedGroup() {
    if(disposed||status.busy||!pickedRoots.size)return;
    emit({type:'group-create',name:groupName.value.trim()||tr('layout.group.defaultName'),memberIds:[...pickedRoots]});
  }
  function refreshGroupDraft() {
    copy(pickedSummary,'layout.group.selection',{roots:pickedRoots.size,...counts(members(pickedRoots))});
    copy(unitSummary,'layout.browser.unitTools',{count:pickedRoots.size});
    copy(selectionCount,'layout.selection.count',{count:pickedRoots.size});
    selectionActions.hidden=!pickedRoots.size;
    for(const b of [groupPicked,duplicatePicked,clearPicked])b.disabled=!!status.busy||!pickedRoots.size;
    createGroup.disabled=!!status.busy||!state||!pickedRoots.size;
    copySelectionButton.disabled=!!status.busy||(!pickedRoots.size&&!selected());
    pasteSelectionButton.disabled=!!status.busy||!status.canPaste;
    const bulkCopy=bulkTools.querySelector('[data-layout-command="layout.selection.copy"]');if(bulkCopy)bulkCopy.disabled=!!status.busy||!pickedRoots.size;
    for(const check of memberChecks.values())check.checked=pickedRoots.has(check.dataset.layoutGroupMember);
    for(const tools of editor.querySelectorAll('[data-arrange-tools]'))tools.refreshArrangement();
  }
  function releaseDetachedControls() {
    for(const remove of cleanups)if(!root.contains(remove.node)){remove();cleanups.delete(remove);}
  }
  function title(e) {
    if(getBiquVault(e.modelId))return getBiquVault(e.modelId).label;
    if(getStation(e.modelId))return getStation(e.modelId).label;
    if(getWhalenRack(e.modelId))return getWhalenRack(e.modelId).label;
    if(isGroup(e))return String(e.name);
    if ('machineId' in e) return machineLabel(byMachine.get(e.machineId)) || e.machineId;
    const same=(state.furniture||[]).filter(v=>v.type===e.type), number=same.findIndex(v=>v.id===e.id)+1;
    if(e.type==='popstation_mini')return `${tr('layout.addBiquPopStation')} ${number}`;
    return tr(e.type==='desk'?'layout.deskName':'layout.shelfName',{number});
  }
  function refreshList() {
    prunePickedRoots();
    const all=entities(), rootIds=new Set(roots().map(e=>e.id));
    const key=JSON.stringify(all.map(e=>[e.id,title(e),e.type||'printer',rootIds.has(e.id),e.attachment?.parentId,assignedGroup(e.id)?.id,assignedGroup(e.id)&&unitTitle(assignedGroup(e.id))]));
    if(key!==listKey){
      listKey=key; list.replaceChildren();memberChecks.clear();
      for(const [id,row]of browserRows)if(row.type!=='units')browserRows.delete(id);
      for(const e of all){
        const iconName=isAccessory(e)?'dryer':e.type||'printer';
        const li=el('li','layout-object-row'), b=button('layout.selectObject',()=>selectObject(e.id),iconName);
        b.className='layout-object-button'; b.dataset.layoutEntity=e.id;b.replaceChildren(icon(iconName));
        const c=el('span','layout-object-copy');c.append(el('span','layout-object-name',title(e)));b.append(c);
        b.setAttribute('aria-label',title(e));
        if(rootIds.has(e.id)){
          const label=el('label','layout-group-pick'), check=el('input');check.type='checkbox';check.dataset.layoutGroupMember=e.id;
          const text=copy(el('span','layout-sr-only'),'layout.group.selectMember',{name:title(e)});label.append(check,text);li.append(label);memberChecks.set(e.id,check);
          check.setAttribute('aria-describedby',farmHelp.id);
          listen(check,'change',()=>{
            setPickedRootIds(check.checked?[...pickedRoots,e.id]:[...pickedRoots].filter(id=>id!==e.id));
          });
          const assigned=assignedGroup(e.id);
          if(assigned){
            const note=copy(el('span','layout-object-detail'),'layout.group.assigned',{name:unitTitle(assigned)});
            note.id=`layout-group-assigned-${memberChecks.size}`;c.append(note);check.setAttribute('aria-describedby',`${farmHelp.id} ${note.id}`);
          }
        }else li.classList.add('layout-object-child');
        const parent=state.furniture?.find(f=>f.id===e.attachment?.parentId),unit=assignedGroup(e.id);
        if(parent)c.append(el('span','layout-object-detail',`${title(parent)}${unit?` · ${unitTitle(unit)}`:''}`));
        browserRows.set(e.id,{node:li,type:'machineId'in e&&!isAccessory(e)?'printers':'furniture',entity:e});
        li.append(b);list.append(li);
      }
    }
    refreshSelectionButtons();
  }
  function refreshFarm() {
    const all=groups(), key=JSON.stringify(all.map(g=>[g.id,unitTitle(g),counts(members(g.memberIds))]));
    copy(farmSummary,'layout.group.summary',{groups:all.length,...counts(entities())});
    noGroups.hidden=all.length>0;
    if(key!==farmKey){
      farmKey=key;groupList.replaceChildren();
      for(const [id,row]of browserRows)if(row.type==='units')browserRows.delete(id);
      for(const group of all){
        const row=el('li'), b=button('layout.selectObject',()=>selectObject(group.id),'group');
        b.className='layout-object-button';b.dataset.layoutGroup=group.id;b.replaceChildren(icon('group'));
        const c=el('span','layout-object-copy');c.append(el('span','layout-object-name',group.name),copy(el('span','layout-object-detail'),'layout.group.counts',counts(members(group.memberIds))));
        b.append(unitBadge(group),c);b.setAttribute('aria-label',unitTitle(group));row.append(b);groupList.append(row);
        browserRows.set(group.id,{node:row,type:'units',entity:group});
      }
    }
    refreshSelectionButtons();
    refreshGroupDraft();
  }
  function refreshSelectionButtons(){
    for(const b of root.querySelectorAll('[data-layout-entity],[data-layout-group]'))b.setAttribute('aria-pressed',String(!selectedOpening()&&(b.dataset.layoutEntity||b.dataset.layoutGroup)===selectedId));
  }
  function filterObjects(){
    const query=objectSearch.value.trim().toLocaleLowerCase(),terms=query.split(/\s+/).filter(Boolean);
    const exactUnit=query&&groups().find(g=>groupLabel(state,g.id).toLocaleLowerCase()===query);
    const totals={all:0,printers:0,furniture:0,units:0};let shown=0;
    for(const [id,row]of browserRows){
      const e=row.entity,unit=row.type==='units'?e:assignedGroup(id),parent=state?.furniture?.find(f=>f.id===e.attachment?.parentId);
      const text=[title(e),unit&&unitTitle(unit),parent&&title(parent),'machineId'in e&&e.machineId].filter(Boolean).join(' ').toLocaleLowerCase();
      const matches=exactUnit?unit?.id===exactUnit.id:terms.every(term=>text.includes(term));
      if(matches){totals.all++;totals[row.type]++;}
      row.node.hidden=!matches||(objectType!=='all'&&objectType!==row.type);if(!row.node.hidden)shown++;
    }
    for(const [type,b]of filterButtons){
      b.setAttribute('aria-pressed',String(type===objectType));
      copy(b.querySelector('[data-layout-i18n]'),`layout.browser.${type}`);
      const label=`${tr(`layout.browser.${type}`)} (${totals[type]})`;b.setAttribute('aria-label',label);
      let count=b.querySelector('[data-layout-filter-count]');if(!count){count=el('span','layout-count');count.dataset.layoutFilterCount='';b.append(count);}count.textContent=String(totals[type]);
    }
    copy(objectCount,'layout.browser.showing',{shown,total:browserRows.size});
    empty.hidden=browserRows.size>0;noMatches.hidden=browserRows.size===0||shown>0;
    reveal.hidden=!selected()||!browserRows.get(selectedId)?.node.hidden;
  }
  function refreshLibrary() {
    const key=JSON.stringify(groupLibrary);noTemplates.hidden=groupLibrary.length>0;
    if(key===libraryKey)return;
    libraryKey=key;libraryList.replaceChildren();
    for(const [index,item]of groupLibrary.entries()){
      const row=el('li','layout-group-template');row.dataset.layoutTemplate=item.id;
      const c=el('div','layout-object-copy');c.append(el('span','layout-object-name',item.name),copy(el('span','layout-object-detail'),'layout.group.counts',{printers:item.printerCount,furniture:item.furnitureCount}));
      c.id=`layout-group-template-summary-${index+1}`;
      const controls=el('div','layout-row');
      controls.append(button('layout.group.place',()=>emit({type:'group-place',templateId:item.id}),'plus'),button('layout.group.removeTemplate',()=>emit({type:'group-template-remove',templateId:item.id}),'trash',{titleOnly:true}));
      for(const b of controls.children)b.setAttribute('aria-describedby',c.id);
      row.append(c,controls);libraryList.append(row);
    }
  }
  function setGroupLibrary(items) {
    if(disposed)return;
    groupLibrary=Array.isArray(items)?items.map(({id,name,printerCount,furnitureCount})=>({id,name,printerCount,furnitureCount})):[];
    refreshLibrary();refreshStatus();releaseDetachedControls();
  }
  function patchEntity(e, patch) { emit({type:'machineId' in e?'UPDATE_PRINTER':'UPDATE_FURNITURE',id:e.id,patch}); }
  function roomSummary(){
    const bounds=roomBounds();
    if(!bounds)return;
    const {minX,minZ,widthMm,depthMm}=bounds,points=state.room.polygonMm;
    const area=Math.abs(points.reduce((sum,[x,z],i)=>{
      const [u,v]=points[(i+1)%points.length];
      return sum+(x-minX)*(v-minZ)-(z-minZ)*(u-minX);
    },0))/2e6;
    const overview=el('button','room-overview');
    overview.type='button';overview.title=tr('layout.room_shape');
    const stats=el('span');stats.append(copy(el('small'),'layout.room'),
      el('strong','',Number(area.toFixed(2))+' m²'),
      el('small','',[widthMm,depthMm,state.room.wallHeightMm].map(n=>Number(n.toFixed(1))).join(' × ')+' mm'));
    const plan=icon('room');
    plan.setAttribute('viewBox',[minX,minZ,widthMm,depthMm].join(' '));
    const polygon=coords=>'M'+coords.map(x=>x.join(' ')).join('L')+'Z';
    function layer(paths){
      const g=doc.createElementNS('http://www.w3.org/2000/svg','path');
      g.setAttribute('d',paths.join(''));g.setAttribute('vector-effect','non-scaling-stroke');return g;
    }
    plan.replaceChildren(layer([polygon(points)]));
    const scene=sceneFor?.(state);
    if(scene)for(const items of [scene.furniture,scene.printers]){
      plan.append(layer(items.map(item=>polygon(item.worldEnvelopeMm))));
    }
    overview.append(stats,plan,icon('edit'));
    listen(overview,'click',()=>{
      if(status.busy||disposed)return;
      showPanel('room');roomSettings.open=true;
      roomSettings.scrollIntoView?.({block:'nearest'});shapeSelect.focus({preventScroll:true});
    });
    editor.append(overview);
    for(const [surface,options]of [['wall',WALL_FINISHES],['floor',FLOOR_FINISHES]]){
      const row=el('div','room-finishes');
      const active=(state.room.appearance??DEFAULT_ROOM_APPEARANCE)[surface];
      row.append(copy(el('strong'),'layout.appearance.'+surface),copy(el('span'),'layout.appearance.'+surface+'.'+active));
      for(const key of options){
        const choice=el('button');choice.type='button';choice.dataset.finish=key;
        choice.title=tr('layout.appearance.'+surface+'.'+key);
        choice.setAttribute('aria-label',choice.title);choice.setAttribute('aria-pressed',String(active===key));
        listen(choice,'click',()=>{
          if(status.busy||disposed||key===active)return;
          emit({type:'SET_ROOM',room:{...state.room,appearance:{...(state.room.appearance??DEFAULT_ROOM_APPEARANCE),[surface]:key}}});
          editor.querySelector('[data-finish="'+key+'"]')?.focus({preventScroll:true});
        });
        row.append(choice);
      }
      editor.append(row);
    }
    const items=entities(),head=el('div','room-items');
    const find=button('layout.browser.showItems',focusObjectSearch,'source',{titleOnly:true});find.dataset.layoutCommand='find-item';
    head.append(copy(el('strong'),'layout.objects'),el('span','',String(items.length)),find);
    const quick=el('div','room-quick');
    for(const e of items.slice(0,6)){
      const row=el('button');row.type='button';row.dataset.quick=e.id;
      const name=title(e);row.title=name;
      row.append(icon(isAccessory(e)?'dryer':e.type||'printer'),el('span','',name),icon('edit'));
      listen(row,'click',()=>selectObject(e.id));quick.append(row);
    }
    editor.append(head,items.length?quick:copy(el('p','layout-empty'),'layout.empty'));
    if(roots().length>1)editor.append(button('layout.align.tools',()=>setPickedRootIds(roots().map(o=>o.id)),'alignxmin'));
    const add=button('layout.nav.add',()=>{showPanel('add');panelHost.scrollTop=0;tabButtons.get('add').focus();},'plus');
    add.dataset.layoutCommand='show-add';add.classList.add('layout-primary');editor.append(add);
  }
  function vaultName(rack){
    const racks=state.furniture.filter(f=>f.modelId===rack.modelId);
    return title(rack)+(racks.length>1?' '+(racks.indexOf(rack)+1):'');
  }
  function setSupport(id,parentId,surfaceId){
    const target=state.furniture.find(f=>f.id===parentId);
    const slot=getVaultSoloSlot(target?.modelId,surfaceId);
    const unit=byMachine.get(state.printers.find(p=>p.id===id)?.machineId);
    // The inline dryer fits shallow shelves sideways. The normal placement
    // checks still decide clearance, support posts and occupied space.
    const sideways=unit?.variant==='drywise'&&target?.type==='shelf'&&
      target.depthMm<unit.depthMm&&target.widthMm>=unit.depthMm&&target.depthMm>=unit.widthMm;
    emit({type:'SET_ATTACHMENT',id,attachment:{parentId,surfaceId,xMm:slot?.xMm??0,zMm:slot?.zMm??0,yawDeg:sideways?90:0}});
  }
  function vaultSlots(rack,from){
    const section=el('div','vault-slots'),row=el('div');
    const mounted=state.printers.filter(p=>p.attachment.parentId===rack.id);
    const name=vaultName(rack);
    section.append(el('strong','',from?name:tr('layout.bqdry.addSoloContainer')),
      el('span','',mounted.length+' / '+VAULT_SOLO_SLOTS.length),row);
    VAULT_SOLO_SLOTS.forEach((slot,i)=>{
      const item=mounted.find(p=>p.attachment.surfaceId===slot.id);
      const b=el('button');b.type='button';b.dataset.vaultSlot=slot.id;
      b.title=tr('layout.vaultSoloSlot',{name,number:i+1})+' · '+tr(item?(from?'layout.error.VAULT_SLOT_OCCUPIED':'layout.tools.select'):from?'layout.vaultTransfer':'layout.bqdry.addSoloContainer');
      b.setAttribute('aria-label',b.title);
      b.append(icon(item?'dryer':'plus'),el('span','',String(i+1)));
      if(item)b.dataset.filled='true';
      if(item&&from)b.dataset.mountLocked='true';
      listen(b,'click',()=>{
        if(item){selectObject(item.id);return;}
        if(from?.machineId===VAULT_SOLO_MACHINE_ID)return setSupport(from.id,rack.id,slot.id);
        emit({type:'vault-solo',parentId:rack.id,surfaceId:slot.id,from:from?.id});
        if(!from)editor.querySelector('[data-vault-slot="'+slot.id+'"]')?.focus({preventScroll:true});
      });
      row.append(b);
    });
    editor.append(section);
  }
  function arrangeTools(items,batch=false){
    const box=el('div','layout-arrange'),list=el('div','layout-arrange-list');
    const choices=[],actions=[],gap=el('input'),heading=el('div','layout-arrange-heading');
    const count=el('span','layout-count'),hint=el('p','layout-help');
    count.setAttribute('aria-live','polite');
    const ids=()=>choices.filter(c=>c.checked).map(c=>c.value);
    const targets=()=>batch?alignmentTargets(state,ids()):ids();
    const refresh=()=>{
      if(batch)for(const c of choices)c.checked=pickedRoots.has(c.value);
      const picked=ids(),n=targets().length;
      copy(count,'layout.selection.count',{count:picked.length});
      const inside=batch&&groups().some(g=>picked.length>1&&picked.every(id=>g.memberIds.includes(id)));
      const message=n<2?'pick':inside?'inside':n<picked.length?'joined':null;
      hint.hidden=!message;if(message)copy(hint,'layout.align.'+message);
      for(const [control,min]of actions)control.disabled=!!status.busy||n<min;
    };
    box.dataset.arrangeTools=batch?'selection':'members';
    box.refreshArrangement=refresh;
    heading.append(count);
    if(batch){
      const group=button('layout.selection.group',createPickedGroup,'group');
      group.dataset.layoutCommand='group-picked';group.classList.add('layout-primary');
      const clear=button('layout.selection.clear',()=>setPickedRootIds([]),'minus',{titleOnly:true});
      const focus=button('layout.focusSelected','focus-picked','frame',{titleOnly:true});
      clear.dataset.layoutCommand='clear-picked';heading.append(group,focus,clear);actions.push([group,1]);
    }
    for(const item of items){
      const label=el('label'),check=el('input'),unit=assignedGroup(item.id);
      check.type='checkbox';check.value=item.id;check.checked=!batch||pickedRoots.has(item.id);
      check.dataset.arrangeItem=item.id;choices.push(check);
      const text=el('span','',title(item));text.title=text.textContent;
      label.append(check,text);
      if(batch&&unit)label.append(unitBadge(unit));
      list.append(label);
      listen(check,'change',()=>{if(batch)setPickedRootIds(ids());else refresh();});
    }
    const align=el('div','layout-align-grid');
    const run=(axis,mode)=>{
      if(status.busy)return;
      if(mode==='gap'&&(!gap.value.trim()||!Number.isFinite(Number(gap.value))||Number(gap.value)<0)){
        showError(tr('layout.error.NUMBER_OUT_OF_RANGE'));gap.focus();return;
      }
      emit({type:'arrange',ids:targets(),axis,mode,...(mode==='gap'?{gapMm:Number(gap.value)}:{})});
    };
    for(const axis of ['x','z'])for(const mode of ['min','center','max']){
      const label=axis+mode;
      const b=button('layout.align.'+label,()=>run(axis,mode),'align'+label);
      b.dataset.align=label;actions.push([b,2]);align.append(b);
    }
    const spacing=el('div','layout-spacing');
    gap.type='number';gap.min='0';gap.step='any';gap.value='20';gap.inputMode='decimal';
    gap.dataset.alignGap='';gap.setAttribute('aria-label',tr('layout.align.gap')+' (mm)');
    const fixed=el('label');
    fixed.append(gap,copy(el('span'),'common.mm'));
    for(const mode of ['even','gap']){
      const caption=copy(el('span'),'layout.align.'+mode);
      if(mode==='gap'){fixed.append(caption);spacing.append(fixed);}
      else spacing.append(caption);
      for(const axis of ['x','z']){
        const b=button('layout.align.'+axis,()=>run(axis,mode),'space'+axis);
        b.dataset.align=axis+mode;
        b.setAttribute('aria-label',caption.textContent+' '+tr('layout.align.'+axis));
        b.removeAttribute('data-layout-label');
        actions.push([b,mode==='even'?3:2]);spacing.append(b);
      }
    }
    box.append(heading,list,hint,copy(el('strong'),'layout.align.title'),align,spacing,copy(el('p','layout-help'),'layout.align.help'));
    refresh();return box;
  }
  function addArrangement(label,items,host=editor){
    if(items.length<2)return;
    const details=el('details','layout-arrange-panel');
    details.append(el('summary','',label),arrangeTools(items));host.append(details);
  }
  function arrangeOnBoard(e){
    const parent=e.attachment?state.furniture.find(f=>f.id===e.attachment.parentId):e;
    if(!['desk','shelf'].includes(parent?.type))return;
    const levels=parent.levels??[{id:'top'}];
    const row=level=>state.printers.filter(p=>p.attachment.parentId===parent.id&&p.attachment.surfaceId===level.id);
    const heading=index=>parent.type==='desk'?tr('layout.align.onTop'):tr('layout.align.onShelf',{n:index+1});
    if(!e.attachment){
      levels.forEach((level,index)=>addArrangement(heading(index),row(level)));
      return;
    }
    // Changing shelf level must keep the active support selector and numeric fields.
    const host=el('div');host.dataset.arrangeBoard='';editor.append(host);
    let last;
    host.refreshBoard=surfaceId=>{
      const index=levels.findIndex(l=>l.id===surfaceId);
      const items=index<0?[]:row(levels[index]);
      const key=JSON.stringify([surfaceId,...items.map(p=>p.id)]);
      if(last===key)return;
      last=key;host.replaceChildren();host.hidden=items.length<2;
      if(!host.hidden)addArrangement(heading(index),items,host);
    };
  }

  const linerRows=new Map();
  function addLinerControls(row,rows,id){
    const heading=el('div','layout-wire-heading'),toggle=el('label'),check=el('input');
    check.type='checkbox';check.dataset.liner=id;
    toggle.append(check,copy(el('span'),'layout.liner'));
    heading.append(row.firstElementChild,toggle);row.prepend(heading);
    const settings=el('div','layout-liner-fields'),wrap=el('div','layout-wire-level');
    wrap.setAttribute('role','group');wrap.setAttribute('aria-label',heading.firstElementChild.textContent);
    wrap.append(row,settings);rows.append(wrap);
    function update(patch,all=false){
      const rack=selected(),current=rack.levels.find(l=>l.id===id);
      const liner=patch&&{...(current.liner||WHALEN_LINER.defaults),...patch};
      patchEntity(rack,{levels:rack.levels.map(l=>{
        if(!all&&l.id!==id)return l;
        const next={...l};
        if(liner)next.liner={...liner};else delete next.liner;
        return next;
      })});
    }
    listen(check,'change',()=>update(check.checked?{}:null));
    const {min,max}=WHALEN_LINER;
    numberField(settings,'layout.thickness','liner-'+id,{min,max,action:thicknessMm=>update({thicknessMm})});
    const colors=el('div','layout-field'),chips=el('div','layout-liner-chips'),custom=el('input');
    colors.append(copy(el('span'),'layout.linerColor'),chips);
    custom.type='color';custom.setAttribute('aria-label',tr('layout.linerColor'));
    listen(custom,'change',()=>update({color:custom.value}));
    const swatches=[WHALEN_LINER.defaults.color,'#885536','#efece3','#383d43'].map(color=>{
      const chip=el('button');chip.type='button';chip.style.backgroundColor=color;
      chip.setAttribute('aria-label',tr('layout.linerColor')+' '+color);
      chip.dataset.linerColor=color;listen(chip,'click',()=>update({color}));chips.append(chip);return chip;
    });
    chips.append(custom);
    const top=el('span','layout-liner-top'),all=button('layout.linerAll',()=>update({},true));
    settings.append(colors,top,all);
    linerRows.set(id,level=>{
      const liner=level.liner;
      check.checked=!!liner;settings.hidden=!liner;
      if(!liner)return;
      value('liner-'+id,liner.thicknessMm);
      custom.value=liner.color;
      for(const chip of swatches)chip.setAttribute('aria-pressed',String(chip.dataset.linerColor===liner.color.toLowerCase()));
      copy(top,'layout.linerTop',{height:fixedOne(level.topMm+liner.thicknessMm)});
    });
  }
  let gapPanel = null, gapsOpen = null;
  function addGapPanel(e) {
    if (!sceneFor) return;
    const box = el('details','layout-gaps');
    const heading = el('summary'), nearest = el('span','layout-gap-min');
    heading.append(copy(el('span'),'layout.gap.title'),nearest);
    box.open = gapsOpen ?? floorplan;
    listen(heading,'click',()=>{gapsOpen = !box.open;});
    const grid = el('div','layout-gap-grid'), targets = new Map();
    const edit = (side, requested) => {
      if (selectedId !== e.id || !state) return;
      const scene = sceneFor(state), gaps = planGaps(state,scene,e.id,currentIssues);
      if (!gaps) return;
      const opposite = side === 'left' ? 'right' : 'down';
      const mm = requested ?? (gaps[side].mm+gaps[opposite].mm)/2;
      const move = gapMove(state,scene,e.id,gaps,side,mm);
      if (move) emit(move);
    };
    for (const side of gapDirections) {
      const key = 'layout.gap.'+side;
      const cell = el('div','layout-gap-cell'), target = el('span','layout-gap-target');
      const input = numberField(cell,key,'gap-'+side,{min:0,action:mm=>edit(side,mm)});
      input.dataset.gapDirection = side;
      target.id = 'layout-gap-to-'+side;
      input.setAttribute('aria-describedby',target.id);
      cell.append(target);grid.append(cell);
      targets.set(side,target);
    }
    const actions=el('div','layout-gap-balance');
    actions.append(button('layout.gap.balanceX',()=>edit('left'),'spacex'),
      button('layout.gap.balanceZ',()=>edit('up'),'spacez'));
    box.append(heading,grid,actions,copy(el('p','layout-help'),'layout.gap.help'));
    editor.append(box);
    gapPanel={box,nearest,targets};
  }
  function refreshGaps() {
    if (!gapPanel) return;
    const {box,nearest,targets} = gapPanel;
    const gaps=planGaps(state,sceneFor(state),selectedId,currentIssues);
    box.hidden=!gaps;
    if (!gaps) return;
    const objects=new Map(entities().map(item=>[item.id,item]));
    let shortest=gapDirections[0];
    for (const side of gapDirections) {
      const {mm,targetId}=gaps[side], target=targets.get(side);
      value('gap-'+side,mm);
      const label=targetId === null ? tr('layout.gap.wall') : title(objects.get(targetId));
      target.textContent=label;target.title=label;
      if (mm<gaps[shortest].mm) shortest=side;
    }
    nearest.textContent=tr('layout.gap.'+shortest)+' '+Number(fixedOne(gaps[shortest].mm))+' '+tr('common.mm');
  }

  function buildEditor() {
    editor.hidden=!!selectedOpening();
    const e=selectedOpening()?null:selected(), group=e&&isGroup(e);
    const batch=!e&&!selectedOpening()&&pickedRoots.size>0;
    const otherSoloSlots=(e?.machineId===VAULT_SOLO_MACHINE_ID||e?.modelId==='biqu-vault-main'||e?.machineId==='biqu-bqdry-solo')
      ?state.printers.filter(p=>p.id!==e.id&&p.machineId===VAULT_SOLO_MACHINE_ID).map(p=>p.attachment.surfaceId):[];
    const nextKey=batch?JSON.stringify(['batch',roots().map(o=>[o.id,title(o),assignedGroup(o.id)?.id]),groups().map(g=>g.name)]):
      group?JSON.stringify(['group',e.id,roots().length,members(e.memberIds).map(m=>[m.id,title(m)])]):e?
      JSON.stringify([e.id,e.type||'printer',e.modelId,e.lidAngle,e.topCover,e.attachment?.parentId,e.levels?.map(l=>l.id),
        state.furniture.map(f=>[f.id,f.type,f.levels?.map(l=>l.id)]),
        state.printers.map(p=>[p.id,p.machineId,p.attachment.parentId,
          e.type==='shelf'&&p.attachment.parentId===e.id?p.attachment.surfaceId:null]),otherSoloSlots]):state;
    const tab=tabButtons.get('selection'),label=(batch||e||selectedOpening())?'layout.nav.selection':'layout.nav.overview';
    if(tab.dataset.layoutLabel!==label) {
      tab.dataset.layoutLabel=label;tab.setAttribute('aria-label',tr(label));
      copy(tab.querySelector('span'),label);
    }
    if(nextKey===editorKey)return;
    editorKey=nextKey;gapPanel=null;
    editor.className=group?'layout-editor layout-group-editor':'layout-editor';
    for(const name of [...fields.keys()])if(!name.startsWith('room-')&&!name.startsWith('opening-'))fields.delete(name);
    editor.replaceChildren();linerRows.clear();
    if(batch){editor.append(arrangeTools(roots(),true));return;}
    if(!e){roomSummary();return;}
    if(group){buildGroupEditor(e);return;}
    editor.append(el('p','layout-editor-subtitle',title(e)));
    const host=e.attachment&&state.furniture.find(f=>f.id===e.attachment.parentId);
    if(!getVaultSoloSlot(host?.modelId,e.attachment?.surfaceId)&&host?.type!=='popstation_mini')
      editor.append(arrayButton(e));
    if(roots().length>1&&roots().some(o=>o.id===e.id))
      editor.append(button('layout.align.tools',()=>setPickedRootIds([e.id]),'alignxmin'));
    arrangeOnBoard(e);
    if(e.modelId==='biqu-vault-main'&&byMachine.has(VAULT_SOLO_MACHINE_ID)){
      vaultSlots(e);
      const duo=button('layout.vaultDuo',()=>emit({type:'add',kind:'printer',machineId:'biqu-bqdry-duo'}),'dryer');
      if(byMachine.has('biqu-bqdry-duo'))editor.append(duo);
    }
    if(e.machineId==='biqu-bqdry-solo'||e.machineId===VAULT_SOLO_MACHINE_ID){
      // The support menu already handles moving within the current rack.
      const targets=state.furniture.filter(f=>f.modelId==='biqu-vault-main'&&f.id!==e.attachment.parentId);
      if(targets.length)editor.append(copy(el('strong'),'layout.vaultTransfer'));
      for(const rack of targets)vaultSlots(rack,e);
    }
    const printer=byMachine.get(e.machineId);
    if(printer?.id==='snapmaker_u1_layout_reference'){
      const panel=el('section','layout-perch'),key=e.topCover?'layout.cover.remove':'layout.cover.add';
      const pick=button(key,()=>{
        if(status.busy)return;
        patchEntity(e,{topCover:!e.topCover});
        editor.querySelector('[data-u1-cover]')?.focus({preventScroll:true});
      },'printer');
      pick.dataset.u1Cover=e.topCover?'on':'off';
      const link=el('a','layout-cover-link','Snapmaker U1 Top Cover');
      link.href='https://shop.snapmaker.com/products/top-cover-for-snapmaker-u1';
      link.target='_blank';link.rel='noopener noreferrer';
      panel.append(link,pick,copy(el('p','layout-help'),'layout.cover.height'));editor.append(panel);
    }
    const rack=byMachine.get((printer?.perch?.base||printer?.id)+'-perch');
    if(rack?.perch){
      const panel=el('section','layout-perch'),options=el('div','layout-perch-options');
      const label='BIQU Panda Perch'+(rack.perch.h2?' H2':'');
      options.setAttribute('role','group');options.setAttribute('aria-label',label);
      const choices=[[rack.perch.base,'layout.perch.off'],[rack.id,'layout.perch.bare']];
      for(const [suffix,model]of [['ams','AMS'],['ams-2-pro','AMS 2 Pro']])
        for(const n of [1,2])choices.push([rack.id+'-'+n+'-'+suffix,null,n+' × '+model]);
      for(const [machineId,key,text]of choices){
        if(!byMachine.has(machineId))continue;
        const pick=el('button','',text||'');
        if(key)copy(pick,key);
        pick.type='button';pick.dataset.perch=machineId;
        pick.setAttribute('aria-pressed',String(e.machineId===machineId));
        listen(pick,'click',()=>{
          if(status.busy||machineId===e.machineId)return;
          patchEntity(e,{machineId});
          editor.querySelector('[data-perch="'+machineId+'"]')?.focus({preventScroll:true});
        });
        options.append(pick);
      }
      panel.append(el('strong','',label),options);
      if(getStation(host?.modelId)){
        const height=host.heightMm+printer.heightMm+(lidClearance(printer.id,e.lidAngle??0)?.[0]??0);
        panel.append(copy(el('strong','layout-perch-total'),'layout.perch.height',{height}));
      }
      panel.append(copy(el('p','layout-help'),'layout.perch.note'));
      editor.append(panel);
    }
    const angle=e.lidAngle??0,space=lidClearance(e.machineId,angle);
    if(printer&&space){
      const [rise,r,f]=space,section=el('div',printer.perch?'layout-perch-lid':''),options=el('div','layout-opening-quick-actions');
      options.setAttribute('role','group');options.setAttribute('aria-label',tr('layout.lid'));
      for(const lidAngle of lidAngles){
        const pick=el('button','',lidAngle?lidAngle+'°':tr('layout.lid.closed'));
        pick.type='button';pick.dataset.lidAngle=String(lidAngle);
        pick.setAttribute('aria-pressed',String(lidAngle===angle));
        listen(pick,'click',()=>{
          if(status.busy||angle===lidAngle)return;
          patchEntity(e,{lidAngle});
          editor.querySelector('[data-lid-angle="'+lidAngle+'"]')?.focus({preventScroll:true});
        });
        options.append(pick);
      }
      const h=printer.heightMm+rise;
      section.append(copy(el('strong'),'layout.lid'),options,el('p','layout-help',tr('layout.lid.space',{h,r,f})));
      editor.append(section);
    }
    if(printer?.family==='creality'&&byMachine.has('creality-cfs')){
      const combo=byMachine.get(printer.id+'-cfs');
      if(printer.boxBase||combo?.boxBase===printer.id){
        const machineId=printer.boxBase||combo.id;
        editor.append(button(printer.boxBase?'layout.cfs.takeOff':'layout.cfs.onTop',()=>patchEntity(e,{machineId}),'printer'));
        if(!printer.boxBase)editor.append(button('layout.cfs.side',()=>emit({type:'add',kind:'printer',machineId:'creality-cfs'}),'plus'));
      }
    }
    if(printer?.family==='qidi'&&byMachine.has('qidi-box')){
      const withBox=byMachine.get(printer.id+'-box');
      if(printer.boxBase||withBox?.boxBase===printer.id){
        const machineId=printer.boxBase||withBox.id;
        editor.append(button(printer.boxBase?'layout.box.takeOff':'layout.box.onTop',()=>patchEntity(e,{machineId}),'printer'));
      }
      if(withBox?.boxBase===printer.id||printer.id==='qidi-plus4')
        editor.append(button('layout.box.side',()=>emit({type:'add',kind:'printer',machineId:'qidi-box'}),'plus'));
    }
    if(e.machineId==='creality-k3'||e.machineId==='creality-k3-4'){
      const hasSpools=e.machineId==='creality-k3-4',machineId=hasSpools?'creality-k3':'creality-k3-4';
      if(byMachine.has(machineId))editor.append(button(hasSpools?'layout.k3.remove':'layout.k3.add',()=>patchEntity(e,{machineId}),'printer'));
    }
    const isPrinter='machineId' in e;
    const parent=isPrinter?state.furniture.find(f=>f.id===e.attachment.parentId):null;
    const slotLocked=!!getVaultSoloSlot(parent?.modelId,e.attachment?.surfaceId);
    const mountLocked=slotLocked||parent?.type==='popstation_mini';
    if(!isPrinter&&e.type!=='popstation_mini'&&!e.modelId){
      const dims=el('div','layout-fields');editor.append(dims);
      for(const [key,prop] of [['layout.width','widthMm'],['layout.depth','depthMm'],['layout.height','heightMm']])numberField(dims,key,prop,{min:1,action:v=>patchEntity(e,{[prop]:v})});
      const thick=el('div','layout-fields layout-two');editor.append(thick);
      const prop=e.type==='desk'?'topThicknessMm':'boardThicknessMm';
      const thicknessField=numberField(thick,'layout.thickness',prop,{min:e.type==='desk'?30:5,max:e.type==='desk'?30:100,action:v=>patchEntity(e,{[prop]:v})});
      if(e.type==='desk')thicknessField.readOnly=true;
    }else if(isPrinter){
      const supportLabel=el('label','layout-field layout-support-field');supportLabel.append(copy(el('span'),'layout.support'));
      const supports=el('select');supports.dataset.layoutField='support';supports.id='layout-support';
      const addOption=(parentId,surfaceId,label)=>{const o=el('option','',label);o.value=JSON.stringify([parentId,surfaceId]);supports.append(o);};
      addOption(null,'floor',tr('layout.floor'));
      for(const f of state.furniture){
        if(f.type==='desk')addOption(f.id,'top',tr('layout.deskTop',{name:title(f)}));
        else if(f.type==='popstation_mini'){
          if(e.machineId==='snapmaker_u1_layout_reference'&&!state.printers.some(p=>p.id!==e.id&&p.attachment.parentId===f.id))addOption(f.id,'top',title(f));
        }else if(f.type==='shelf')for(const [index,l]of f.levels.entries())addOption(f.id,l.id,levelLabel(title(f),index+1));
        else if(f.modelId==='biqu-vault-main'&&e.machineId===VAULT_SOLO_MACHINE_ID){
          for(const [index,slot]of VAULT_SOLO_SLOTS.entries()){
            if(!state.printers.some(p=>p.id!==e.id&&p.attachment.parentId===f.id&&p.attachment.surfaceId===slot.id))
              addOption(f.id,slot.id,tr('layout.vaultSoloSlot',{name:vaultName(f),number:index+1}));
          }
        }
      }
      supportLabel.append(supports);editor.append(supportLabel);
      listen(supports,'change',()=>{
        const current=selected();if(!current||!('machineId'in current)){refreshValues();return;}
        const [parentId,surfaceId]=JSON.parse(supports.value);
        if(current.attachment.parentId===parentId&&current.attachment.surfaceId===surfaceId){refreshValues();return;}
        setSupport(current.id,parentId,surfaceId);
      });
      if(slotLocked)editor.append(copy(el('p','layout-help'),'layout.vaultSoloNotice'));
      else if(!isAccessory(e))editor.append(copy(el('p','layout-help'),'layout.supportHelp'));
      const m=byMachine.get(e.machineId);
      const mounted=state.furniture.some(f=>f.id===e.attachment.parentId&&f.type==='popstation_mini');
      if(m){const profile=resolvePrinterEquipment(state,e,catalog);editor.append(el('p','layout-help',tr('layout.machineSize',{width:fixedOne(profile.widthMm),depth:fixedOne(profile.depthMm),height:fixedOne(profile.heightMm)})));}
      if(m?.family==='cad')
        editor.append(copy(el('p','layout-help'),m.frameOnly?'layout.cad.velta':'layout.cad.notice'));
      else if(m?.id==='creality-cfs'||(m?.family==='creality'&&m.boxBase))
        editor.append(copy(el('p','layout-help'),'layout.cfs.notice'));
      else if(m?.boxBase||m?.id==='qidi-box'||m?.id==='qidi-polar-cooler')
        editor.append(copy(el('p','layout-help'),m.id==='qidi-box'||m.boxBase?'layout.qidi.boxNotice':'layout.qidi.coolerNotice'));
      else if(m?.id==='bambu-e1')editor.append(copy(el('p','layout-help'),'layout.e1.notice'));
      else if(['flashforge','elegoo','axiloop'].includes(m?.family))
        editor.append(copy(el('p','layout-help'),m.variant==='ad5x'||m.variant==='centauri-carbon'?'layout.sideFeedEstimate':'layout.sideFeed'));
      else if(['bambu','qidi','creality'].includes(m?.family))editor.append(copy(el('p','layout-help'),'layout.bambu.notice'));
      else if(isAccessory(e)){
        if(m.component==='assembled')editor.append(button('layout.bqdry.split',()=>emit({type:'detach-bqdry',id:e.id}),'dryer'));
        const notice=m.variant==='drywise'?'layout.dryer.drywiseNotice':m.component==='unit'?'layout.dryer.notice':'layout.bqdry.notice';
        editor.append(copy(el('p','layout-help'),notice));
      }
      if(m?.id==='creality-k3')editor.append(copy(el('p','layout-help'),'layout.k3Leads'));
      if(m?.id==='creality-k3-4')editor.append(copy(el('p','layout-help'),'layout.k3.space'));
      if(m?.id==='snapmaker_u1_layout_reference'){
        editor.append(copy(el('p','layout-help'),mounted?'layout.u1Mounted':'layout.u1Standalone'));
        if(!e.topCover)editor.append(copy(el('p','layout-help'),'layout.u1OperatingHeight'));
      }
      if(m?.fullScene?.machineId===e.machineId){
        const inspect=button('layout.detailed_view',()=>emit({type:'printer-detail',id:e.id}),'printer');
        editor.append(inspect,copy(el('p','layout-help'),'layout.detailHint'));
      }
      const href=selectedSourceURL(m);
      if(href){
        const link=el('a','layout-printer-source-link');link.href=href;link.target='_blank';link.rel='noopener noreferrer';
        link.dataset.layoutSourceLink='';link.dataset.layoutLink='';
        link.append(icon('source'),m.family==='cad'?el('span','',m.source):copy(el('span'),isAccessory(e)?'layout.equipmentSources':'layout.openPrinterSources'));
        editor.append(link);
        if(m.family==='cad'){
          const license=el('a','layout-printer-source-link',m.license);
          license.href=m.licenseURL;license.target='_blank';license.rel='noopener noreferrer';editor.append(license);
        }
      }
    }
    if(e.type==='desk'&&e.modelId){
      const station=getStation(e.modelId);
      if(['panda','naked'].includes(station.key)&&perches.length&&!state.printers.some(p=>p.attachment.parentId===e.id)){
        const panel=el('section','layout-perch'),select=el('select');
        select.setAttribute('aria-label',tr('layout.choosePrinter'));
        for(const perch of perches){
          const kit=byMachine.get(perch.id+'-2-ams-2-pro');
          if(!kit)continue;
          const item=el('option','',machineLabel(byMachine.get(perch.perch.base)));
          item.value=kit.id;item.selected=kit.perch.base==='bambu-h2d';
          select.append(item);
        }
        if(select.children.length){
          const add=button('layout.perch.stack',()=>emit({type:'station-stack',id:e.id,machineId:select.value}),'plus');
          const total=el('span','layout-help');
          const showHeight=()=>copy(total,'layout.perch.height',{height:station.heightMm+byMachine.get(select.value).heightMm});
          listen(select,'change',showHeight);showHeight();
          panel.append(el('strong','','Panda Perch + 2 × AMS 2 Pro'),select,total,add);
          editor.append(panel);
        }
      }
      editor.append(el('p','layout-help',tr('layout.machineSize',{width:station.widthMm,depth:station.depthMm,height:station.heightMm})),copy(el('p','layout-help'),'layout.station.note'));
      const link=el('a','layout-printer-source-link');link.href=station.sourceURL;link.target='_blank';link.rel='noopener noreferrer';link.append(icon('source'),copy(el('span'),'layout.equipmentSources'));editor.append(link);
    }
    if(e.type==='storage'){
      const row=getBiquVault(e.modelId);editor.append(el('p','layout-help',tr('layout.machineSize',{width:row.widthMm,depth:row.depthMm,height:row.heightMm})),copy(el('p','layout-help'),'layout.vaultNotice'));
      if(row.variant==='main')editor.append(copy(el('p','layout-help'),'layout.vaultSoloNotice'));
      const link=el('a','layout-printer-source-link');link.href=row.sourceURL;link.target='_blank';link.rel='noopener noreferrer';link.append(icon('source'),copy(el('span'),'layout.equipmentSources'));editor.append(link);
    }
    if(e.type==='popstation_mini'){
      const dimensions=el('p','layout-help');dimensions.dataset.layoutPopstationDimensions='';
      editor.append(dimensions,copy(el('p','layout-help'),'layout.popStationHelp'));
    }
    if(!isPrinter&&e.type==='popstation_mini'){
      const link=el('a','layout-printer-source-link');link.href=POPSTATION_AFFILIATE_URL;link.target='_blank';link.rel='sponsored noopener noreferrer';
      link.dataset.layoutAffiliateLink='popstation-mini';link.setAttribute('aria-describedby','layout-popstation-affiliate-disclosure');
      link.append(icon('source'),copy(el('span'),'layout.popstation_affiliate_link'));
      const disclosure=copy(el('small','layout-help'),'layout.popstation_affiliate_disclosure');disclosure.id='layout-popstation-affiliate-disclosure';
      editor.append(link,disclosure);
    }
    if(e.machineId==='snapmaker_u1_layout_reference'||e.type==='popstation_mini'){
      const link=el('a','layout-printer-source-link');link.href='https://github.com/Psych0h3ad/3d-print-rig/blob/main/docs/LAYOUT_EQUIPMENT.md';link.target='_blank';link.rel='noopener noreferrer';
      link.append(icon('source'),copy(el('span'),'layout.equipmentSources'));editor.append(link);
    }
    const position=el('div');
    if(e.type==='shelf'||(e.type==='desk'&&!e.modelId)){
      const find=button('layout.catalog.findHere',()=>findForSupport(e),'measure');
      find.classList.add('layout-find-here');position.append(find);
    }
    position.append(copy(el('p','layout-position-label'),isPrinter&&e.attachment.parentId!==null?'layout.surfacePosition':'layout.floorPosition'));
    const pose=el('div','layout-fields');position.append(pose);editor.append(position);
    for(const [key,prop,unit]of [['layout.positionX','xMm','mm'],['layout.positionZ','zMm','mm'],['layout.rotation','yawDeg','°']]){
      const field=numberField(pose,key,prop,{unit,action:v=>patchEntity(e,{[isPrinter?'attachment':'pose']:{[prop]:v}})});
      field.readOnly=mountLocked;
    }
    const rotate=el('div','layout-row layout-rotate');
    for(const delta of [-90,90]){const control=button(delta<0?'layout.rotateLeft':'layout.rotateRight',()=>{const current=selected();if(current)emit({type:'rotate-world',id:current.id,deltaDeg:delta});});if(mountLocked)control.dataset.mountLocked='true';rotate.append(control);}
    position.append(rotate);
    if(!mountLocked){addGapPanel(e);if(gapPanel)position.append(gapPanel.box);}
    // Keep the primary editing controls ahead of dimensions and source/help text.
    const primary=[...editor.children].filter(n=>n.className==='layout-editor-subtitle'||n.className?.includes('layout-support-field')||n.className?.startsWith('layout-perch'));
    const secondary=[...editor.children].filter(n=>n!==position&&!primary.includes(n));editor.replaceChildren(...primary,position,...secondary);
    if(e.type==='shelf'){
      const rack=getWhalenRack(e.modelId),boards=el('div');
      boards.append(copy(el('h3'),'layout.boards'));
      const wire=e.modelId===WHALEN_LINER.modelId;
      if(wire)boards.append(copy(el('p','layout-help'),'layout.linerSize',{width:WHALEN_LINER.widthMm,depth:WHALEN_LINER.depthMm}));
      const rows=el('div','layout-board-list');
      e.levels.forEach((level,index)=>{
        const row=el('div','layout-board-row');row.append(el('span','',tr('layout.boardNumber',{number:index+1})));
        const height=numberField(row,'layout.boardHeight',`board-${level.id}`,{min:1,action:v=>{const current=selected();patchEntity(current,{levels:current.levels.map(l=>({...l,topMm:l.id===level.id?v:l.topMm}))});}});height.dataset.rounded='true';
        const occupied=state.printers.some(p=>p.attachment.parentId===e.id&&p.attachment.surfaceId===level.id);
        const remove=button(occupied?'layout.whalenOccupied':'layout.removeBoard',
          ()=>emit({type:'remove-level',id:e.id,levelId:level.id}),'minus',{titleOnly:true});
        if(occupied||e.levels.length===1)remove.dataset.mountLocked='true';
        row.append(remove);
        if(wire)addLinerControls(row,rows,level.id);else rows.append(row);
      });
      boards.append(rows);
      if(!rack||e.levels.length<rack.shelfTopsMm.length)boards.append(button('layout.addBoard',()=>emit({type:'add-level',id:e.id}),'plus'));
      if(canSplitWhalen(e))boards.append(button('layout.whalenSplit',()=>emit({type:'whalen-split',id:e.id}),'shelf'));
      editor.append(boards);
      if(rack){
        const help=copy(el('p','layout-help'),'layout.whalenNotice');
        if(state.printers.some(p=>p.attachment.parentId===e.id))boards.append(copy(el('p','layout-help'),'layout.whalenOccupied'));
        const a=el('a','layout-button-label',rack.label);
        a.href=rack.sourceURL;a.target='_blank';a.rel='noopener noreferrer';editor.append(help,a);
      }
    }
    let detach=null;
    if(!isPrinter&&state.printers.some(p=>p.attachment.parentId===e.id)){
      const label=el('label','layout-check');detach=el('input');detach.type='checkbox';detach.id='layout-detach';
      label.append(detach,copy(el('span'),'layout.detachOnDelete'));editor.append(label);
    }
    const bottom=el('div','layout-editor-actions');
    bottom.append(button('layout.duplicate',()=>emit({type:'duplicate',id:e.id}),'duplicate'));
    const remove=button('layout.delete',()=>emit({type:'delete',id:e.id,detachChildren:!!detach?.checked}),'trash');remove.classList.add('layout-delete');
    if(detach){remove.disabled=true;listen(detach,'change',()=>{remove.disabled=status.busy||!detach.checked;});remove.dataset.requiresDetach='true';}
    bottom.append(remove);editor.append(bottom);
  }
  function arrayButton(e){
    return button('layout.array.title',()=>emit({type:'array',id:e.id,title:isGroup(e)?selected().name:title(e)}),'array');
  }
  function buildGroupEditor(group) {
    const identity=el('div','layout-unit-identity layout-group-heading');identity.id='layout-selected-unit';identity.setAttribute('role','group');identity.setAttribute('aria-label',unitTitle(group));identity.title=unitTitle(group);
    const label=el('label','layout-field layout-group-name-field');label.append(copy(el('span','layout-sr-only'),'layout.group.name'));
    const name=el('input');name.type='text';name.required=true;name.maxLength=80;name.id='layout-group-edit-name';label.append(name);identity.append(unitBadge(group),label);editor.append(identity,arrayButton(group));
    let submittedName=null;
    listen(name,'input',()=>{name._dirty=true;submittedName=null;name.removeAttribute('aria-invalid');});
    const commitName=()=>{
      if(disposed||status.busy)return;
      const current=selected();if(!current||!isGroup(current)||current.id!==group.id)return;
      const next=name.value.trim();
      if(!next||next.length>80||/[\u0000-\u001f\u007f]/.test(next)){
        name._dirty=true;name.setAttribute('aria-invalid','true');showError(tr(!next?'layout.group.nameRequired':'layout.error.GROUP_NAME'));return;
      }
      name._dirty=false;name.removeAttribute('aria-invalid');name.value=next;
      // Native focus changes can deliver blur before a deferred change event.
      // Commit the same validated draft once regardless of their order.
      if(next===current.name||next===submittedName)return;
      submittedName=next;emit({type:'group-rename',id:current.id,name:next});
    };
    listen(name,'change',commitName);
    listen(name,'blur',commitName);
    editor.append(copy(el('p','layout-count layout-group-counts'),'layout.group.counts',counts(members(group.memberIds))),copy(el('p','layout-sr-only'),'layout.group.worldPosition'));
    const pose=el('div','layout-fields');pose.setAttribute('role','group');pose.dataset.layoutLabel='layout.group.worldPosition';pose.setAttribute('aria-label',tr('layout.group.worldPosition'));editor.append(pose);
    for(const [key,prop,unit]of [['layout.positionX','xMm','mm'],['layout.positionZ','zMm','mm'],['layout.rotation','yawDeg','°']])numberField(pose,key,prop,{unit,action:v=>emit({type:'group-transform',id:group.id,patch:{[prop]:v}})});
    addGapPanel(group);
    const bottom=el('div','layout-editor-actions layout-group-actions');
    bottom.append(button('layout.group.save',()=>emit({type:'group-save',id:group.id}),'save'),button('layout.duplicate',()=>emit({type:'duplicate',id:group.id}),'duplicate'),button('layout.group.ungroup',()=>emit({type:'group-ungroup',id:group.id}),'ungroup'));
    const remove=button('layout.delete',()=>emit({type:'delete',id:group.id}),'trash');remove.classList.add('layout-delete');bottom.append(remove);editor.append(bottom);
    addArrangement(tr('layout.align.inside'),roots().filter(o=>group.memberIds.includes(o.id)));
    if(roots().length>group.memberIds.length)
      editor.append(button('layout.align.tools',()=>setPickedRootIds(group.memberIds),'alignxmin'));
    editor.append(copy(el('h3'),'layout.group.members'));
    const list=el('ul','layout-object-list layout-group-members');
    for(const member of members(group.memberIds)){
      const row=el('li'), b=button('layout.selectObject',()=>selectObject(member.id),member.type||'printer');
      b.className='layout-object-button';b.dataset.layoutGroupObject=member.id;b.replaceChildren(icon(member.type||'printer'),el('span','layout-object-name',title(member)));b.setAttribute('aria-label',title(member));row.append(b);list.append(row);
    }
    editor.append(list);
  }
  function fixedOne(v){if(!Number.isFinite(v))return '';const text=v.toFixed(1);return text==='-0.0'?'0.0':text;}
  function value(name,v){const n=fields.get(name);if(n){n._sourceValue=v;if(!(doc.activeElement===n&&n._dirty)){delete n._draftValue;n.value=fixedOne(v);}}}
  function refreshValues(){
    if(!state)return;
    syncRoom();
    refreshOpeningValues();
    const e=selected();if(!e)return;
    refreshGaps();
    const p=isGroup(e)?e.pose:e.attachment||e.pose;
    for(const key of ['xMm','zMm','yawDeg'])value(key,p[key]);
    if(isGroup(e)){
      const name=editor.querySelector('#layout-group-edit-name');if(name&&!name._dirty)name.value=e.name;
      const identity=editor.querySelector('#layout-selected-unit');if(identity){identity.querySelector('[data-layout-unit-code]').textContent=groupLabel(state,e.id);identity.setAttribute('aria-label',unitTitle(e));identity.title=unitTitle(e);}
      return;
    }
    for(const key of ['widthMm','depthMm','heightMm','topThicknessMm','boardThicknessMm'])value(key,e[key]);
    const popStationDimensions=editor.querySelector('[data-layout-popstation-dimensions]');
    if(popStationDimensions)copy(popStationDimensions,'layout.machineSize',{width:fixedOne(e.widthMm),depth:fixedOne(e.depthMm),height:fixedOne(e.heightMm)});
    for(const l of e.levels||[]){value(`board-${l.id}`,l.topMm);linerRows.get(l.id)?.(l);}
    const support=editor.querySelector('#layout-support');if(support)support.value=JSON.stringify([e.attachment.parentId,e.attachment.surfaceId]);
    if(e.attachment)editor.querySelector('[data-arrange-board]')?.refreshBoard(e.attachment.surfaceId);
    const sourceLink=editor.querySelector('[data-layout-source-link]');if(sourceLink){const href=selectedSourceURL(byMachine.get(e.machineId));if(href)sourceLink.href=href;else sourceLink.remove();}
  }
  function refreshIssues(){
    warningSection.querySelector('[data-layout-i18n="layout.issues.more"]')?.remove();
    issueList.replaceChildren();warningSection.hidden=currentIssues.length===0;
    if(!currentIssues.length)return;
    const byId=new Map(entities().map(e=>[e.id,e]));
    let shown=0;
    // Keep every finding available without creating a node for each pair on import.
    const known=new Set(['ROOM_OUT_OF_BOUNDS','SURFACE_OVERHANG','SHELF_BOARD_INTERSECTION','ENVELOPE_OVERLAP','DOOR_SWING_OBSTRUCTED','DOOR_SWING_WALL']);
    const showNext=()=>{
      for(const issue of currentIssues.slice(shown,shown+100)){
        const message=issue.message||(known.has(issue.code)?tr(`layout.issue.${issue.code}`,issue.params||{}):null);
        const objects=(issue.entityIds||[]).map(id=>byId.get(id)).filter(e=>e&&(!('machineId'in e)||byMachine.has(e.machineId))).map(title).join(', ');
        const fallback=tr('layout.placementWarning',{objects});
        issueList.append(el('li','',message?(objects?`${objects}: ${message}`:message):fallback));
        shown++;
      }
      more.hidden=shown>=currentIssues.length;
      if(!more.hidden)copy(more,'layout.issues.more',{count:currentIssues.length-shown});
    };
    const more=el('button');more.type='button';
    showNext();
    if(!more.hidden){
      listen(more,'click',showNext);
      warningSection.append(more);
    }
  }
  function refreshStatus(){
    if(previewBadge)copy(previewBadge,status.detailId&&!floorplan?'layout.detailBadge':'layout.previewBadge');
    if(pendingSelectionPanel&&!status.busy){pendingSelectionPanel=false;if(selected()){showPanel('selection');panelHost.scrollTop=0;}}
    for(const n of root.querySelectorAll('button,input,select,textarea'))n.disabled=!!status.busy;
    for(const n of [...placeOpeningActions.querySelectorAll('button'),addWindow,addDoor,addVent])n.disabled=!!status.busy||!state||!openingWalls.length||roomOpenings().length>=64;
    for(const n of root.querySelectorAll('[data-mount-locked]'))n.disabled=true;
    for(const [id,check]of memberChecks){check.disabled=!!status.busy;check.checked=pickedRoots.has(id);}
    refreshGroupDraft();
    undo.disabled=status.busy||!status.canUndo;redo.disabled=status.busy||!status.canRedo;
    if(touchUndo)touchUndo.disabled=undo.disabled;
    if(touchRedo)touchRedo.disabled=redo.disabled;
    addMachine.disabled=status.busy||!byMachine.has(machineSelect.value);
    const detail=editor.querySelector('[data-layout-command="layout.detailed_view"]');
    if(detail){
      const active=status.detailId===selectedId,key=active?'layout.simple_view':'layout.detailed_view';
      detail.setAttribute('aria-pressed',String(active));
      detail.dataset.layoutLabel=key;detail.setAttribute('aria-label',tr(key));copy(detail.querySelector('span'),key);
    }
    const needsDetach=editor.querySelector('[data-requires-detach]');if(needsDetach)needsDetach.disabled=status.busy||!editor.querySelector('#layout-detach')?.checked;
    const boundaryInvalid=currentIssues.some(issue=>issue.code==='ROOM_OUT_OF_BOUNDS'||issue.code==='SURFACE_OVERHANG');
    boundsNotice.hidden=!boundaryInvalid;
    renderButton.disabled=status.busy||!state||(!floorplan&&(boundaryInvalid||(!state.printers?.length&&!state.furniture?.some(f=>f.type==='popstation_mini'||getWhalenRack(f.modelId)||getBiquVault(f.modelId)||getStation(f.modelId)))));
    quick.hidden=quickHelp.hidden=floorplan;
    quick.disabled=floorplan||renderButton.disabled;
    cancel.hidden=!status.busy;cancel.disabled=false;
    busyArea.hidden=!status.busy;
    progress.hidden=!status.busy;
    const p=status.renderProgress;
    if(p&&Number.isFinite(p.total)&&p.total>0&&Number.isFinite(p.loaded)){
      progress.max=p.total;progress.value=Math.min(p.total,Math.max(0,p.loaded));
    }else progress.removeAttribute('value');
    const humanProgress=typeof p?.message==='string'?p.message:typeof p?.humanMessage==='string'?p.humanMessage:'';
    renderMessage.textContent=status.busy?(humanProgress||status.message||tr('layout.rendering')):'';
    if(status.message||status.error){feedback.textContent=String(status.message||(typeof status.error==='string'?status.error:tr('layout.actionFailed')));feedback.dataset.error=String(!!status.error);feedback.hidden=false;}
  }
  function update(next,selection=null,issues=[]){
    if(disposed)return;
    const previousSelection=selectedId;
    state=next;selectedId=typeof selection==='object'?selection?.id:selection;currentIssues=Array.isArray(issues)?issues:[];
    deskDimensions.hidden=!selectedDesk();syncSupport();
    if(selectedId!==previousSelection&&selected()){openingId=null;if(status.busy)pendingSelectionPanel=true;else{showPanel('selection');panelHost.scrollTop=0;}}
    copy(capacity,'layout.capacity',{count:state.printers.length,max:LIMITS.maxPrinters});
    refreshList();refreshFarm();filterObjects();buildEditor();refreshOpenings();refreshValues();refreshIssues();refreshStatus();
    // Rebuilt lists/editors must not retain detached controls or their closures.
    releaseDetachedControls();
    notifyPickedChange();
  }
  function setStatus(next={}){if(disposed)return;status={...status,...next};if(Object.hasOwn(next,'error')&&!next.error){feedback.hidden=true;feedback.dataset.error='false';}refreshStatus();}
  function setProjection(projection){
    if(disposed)return;floorplan=projection==='orthographic-floorplan';
    if(gapPanel && gapsOpen===null)gapPanel.box.open=floorplan;
    const key=floorplan?'layout.render.plan':'layout.render';
    copy(renderButton.querySelector('[data-layout-i18n]'),key);renderButton.dataset.layoutLabel=key;renderButton.setAttribute('aria-label',tr(key));
    copy(renderHelp,floorplan?'layout.render.planHelp':'layout.renderHelp');refreshStatus();
  }
  function setLocale(next){
    if(disposed)return;if(typeof next!=='function')throw new TypeError('setLocale requires translator');
    const focused=doc.activeElement,draft=focused&&root.contains(focused)&&focused._dirty?{id:focused.id,value:focused.value}:null;
    // A language change rebuilds the editor. Keep the chosen subset, open row and gap.
    const arrangements=[...editor.querySelectorAll('[data-arrange-tools]')].map(box=>({
      open:box.parentElement?.open,gap:box.querySelector('[data-align-gap]').value,
      ids:new Set([...box.querySelectorAll('[data-arrange-item]')].filter(c=>c.checked).map(c=>c.value))
    }));
    translate=next;
    groupName.placeholder=tr('layout.group.defaultName');
    for(const n of root.querySelectorAll('[data-layout-i18n]'))n.textContent=tr(n.dataset.layoutI18n,n._layoutValues||{});
    for(const n of root.querySelectorAll('[data-layout-label]'))n.setAttribute('aria-label',tr(n.dataset.layoutLabel));
    for(const n of root.querySelectorAll('[data-layout-tooltip]'))n.title=tr(n.dataset.layoutTooltip);
    search.placeholder=tr('layout.catalog.find');search.setAttribute('aria-label',search.placeholder);machineSelect.setAttribute('aria-label',tr('layout.choosePrinter'));actions.setAttribute('aria-label',tr('layout.planActions'));
    objectSearch.placeholder=tr('layout.browser.search');objectSearch.setAttribute('aria-label',tr('layout.browser.search'));
    refreshCatalogText();syncSupport(true);
    listKey='';farmKey='';libraryKey='';editorKey=null;openingListKey='';openingEditorKey=null;openingWallsKey='';populateMachines();refreshLibrary();if(state)update(state,selectedId,currentIssues);else refreshStatus();
    [...editor.querySelectorAll('[data-arrange-tools]')].forEach((box,i)=>{
      const draft=arrangements[i];if(!draft)return;
      if(draft.open)box.parentElement.open=true;
      box.querySelector('[data-align-gap]').value=draft.gap;
      for(const c of box.querySelectorAll('[data-arrange-item]'))c.checked=draft.ids.has(c.value);
      box.refreshArrangement();
    });
    if(draft){const replacement=[...root.querySelectorAll('input,textarea')].find(n=>n.id===draft.id);if(replacement){replacement.value=draft.value;replacement._dirty=true;replacement.focus({preventScroll:true});}}
    releaseDetachedControls();
  }
  function dispose(){
    if(disposed)return;disposed=true;
    doc.defaultView?.removeEventListener?.('storage',favoritesChanged);
    doc.defaultView?.removeEventListener?.('pageshow',refreshFavorites);
    for(const remove of cleanups)remove();fields.clear();pickedRoots.clear();root.remove();state=null;
  }
  function focusObjectSearch(){if(disposed||status.busy)return false;revealSheet();onReveal();setBrowserExpanded(true);objectSearch.focus();objectSearch.select?.();return true;}
  function focusGap(side){
    const input=fields.get('gap-'+side);
    if(!gapPanel || gapPanel.box.hidden || !input || input.disabled || !focusSelection())return false;
    revealSheet();onReveal();setBrowserExpanded(false);
    if(gapsOpen===false)gapsOpen=true;
    gapPanel.box.open=true;
    input.focus();input.select?.();
    input.scrollIntoView?.({block:'nearest'});
    return true;
  }
  function focusSelection(){if(disposed||status.busy||(!selected()&&!selectedOpening()))return false;showPanel('selection');panelHost.scrollTop=0;return true;}
  function openPrinterCatalog(machineId){
    if(disposed||status.busy)return false;
    if(machineId!==undefined){
      const m=byMachine.get(machineId);
      if(!m||!results.has(machineId)||isEquipment(m))return false;
      resetSizeFilters();galleryMachine=machineId;category='printers';search.value=machineLabel(m);
      populateMachines();
    }else if(!['all','printers'].includes(category)){
      category='all';populateMachines();
    }
    revealSheet();onReveal();showPanel('add');
    if(machineId!==undefined){
      panelHost.scrollTop=0;
      results.get(machineId).button.focus({preventScroll:true});
    }else{
      search.scrollIntoView?.({block:'nearest'});search.focus({preventScroll:true});
    }
    return true;
  }
  populateMachines();refreshStatus();
  function setPickedRootIds(ids){
    if(disposed||status.busy)return;
    const wasPicking=pickedRoots.size>0,requested=new Set(ids);
    pickedRoots.clear();for(const e of roots())if(requested.has(e.id))pickedRoots.add(e.id);
    refreshGroupDraft();notifyPickedChange();
    if(!state||(!wasPicking&&!pickedRoots.size))return;
    buildEditor();refreshGroupDraft();releaseDetachedControls();
    if(pickedRoots.size){showPanel('selection');if(!wasPicking)panelHost.scrollTop=0;}
  }
  return Object.freeze({update,setStatus,setProjection,setLocale,setGroupLibrary,
    refreshBuildTools(){if(!disposed)onToolsRefresh();},
    handleBuildToolKey(event){return !disposed&&!status.busy&&!!onBuildToolKey(event);},
    setOpeningTool,openingPlacementContainer,
    clearOpeningSelection,
    setOpeningSelection(id){if(disposed||status.busy)return;openingId=id;refreshOpenings();refreshOpeningValues();refreshStatus();if(selectedOpening())revealOpening();releaseDetachedControls();},
    getPickedRootIds:()=>[...pickedRoots],setPickedRootIds,focusObjectSearch,focusSelection,focusGap,openPrinterCatalog,catalogName:id=>machineLabel(byMachine.get(id)),dispose});
}
