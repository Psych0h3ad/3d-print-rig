import {createBuild} from './motion-build.mjs?v=b1b566059937e7cb7c49'
import {buildCopy} from './motion-build-copy.mjs?v=d3e4c34df8d4baf37bb6'
import {placeBabyBelt} from './motion-babybelt.mjs?v=17f072d252f2510d1478'
import {compile,atTime,readPose,example,maxCodeBytes} from './motion-program.mjs?v=66a2e6f998a6cb577f5e'
import {bindPadButton} from './motion-touch.mjs?v=188f9ffeeb6e0dd706a8'
import {toolsCopy} from './motion-tools-copy.mjs?v=6520596f7759e5d3f78f'
import * as T from 'three'
import {GLTFLoader} from '../viewer/vendor-r180/GLTFLoader.js'
import {OrbitControls} from '../viewer/vendor-r180/OrbitControls.js'
import {RoomEnvironment} from '../viewer/vendor-r180/RoomEnvironment.js'
import {chooseLanguage} from '../viewer/languages.mjs?v=cc941088315db1bd6d22'
import {copy} from './motion-copy.mjs?v=a567efa88c47b262b519'
import {bindMotion,flyPath,flyerRadius,flyerPoint,flyerSpan,flyerZ} from './motion-engine.mjs?v=89ad1601fa5e1679f655'

const $=id=>document.getElementById(id)
const params=new URLSearchParams(location.search)
const lang=chooseLanguage({query:params.get('lang')})
const t=copy[lang]
document.documentElement.lang=lang
document.title=t.motion+' · 3D Print Rig'
for(const el of document.querySelectorAll('[data-t]'))el.textContent=t[el.dataset.t]
for(const el of document.querySelectorAll('[data-a]'))el.setAttribute('aria-label',t[el.dataset.a])
$('lang').value=lang
$('lang').onchange=()=>{params.set('lang',$('lang').value);location.search=params.toString()}
$('gallery').search=new URLSearchParams({lang,analytics:'off'}).toString()
const kits='https://github.com/Irbis3D/Duender/tree/18d238559c5dcad91d79ddb36cc096e786cceddb/STEP%20KITS'
const project='https://github.com/Psych0h3ad/3d-print-rig-community-models/tree/ea5623d569146445dc352808bdb95120e0757948/motion-v1'
const base='https://raw.githubusercontent.com/Psych0h3ad/3d-print-rig-community-models/ea5623d569146445dc352808bdb95120e0757948/motion-v1/'
const author='Sergei Irbenek · Irbis3D'
const baby='Rob Mink · Printcepts'
const kitLabel={
 en:['Chassis','Axes only'],ja:['フレームと軸','軸ユニットのみ'],ko:['프레임과 축','축만'],de:['Rahmen und Achsen','Nur Achsen'],es:['Chasis y ejes','Solo ejes'],ru:['Рама и оси','Только оси'],'zh-Hans':['框架和轴','仅运动轴'],'zh-Hant':['機架與軸','僅運動軸']
}[lang]
const rigs={
  "delta": {
    "count": 447,
    "tris": 303870,
    "bytes": 3318640,
    "sha256": "ec8a66727f992da211837d0bf77a87d1a533d8de6f9fff6a59d29afd76b89f8f",
    "gzBytes": 1198338,
    "gzSha256": "c9d18520328aee4dfa01ef4dd374a2494678fc4e3d28db14c8d39dfe016aaad4",
    "planBytes": 3386,
    "planSha256": "df4502ccd035bb75db3717ee89acea25243ac13725d303ab4083d7513e559b64"
  },
  "baby": {
    "count": 58,
    "tris": 112268,
    "bytes": 2626004,
    "sha256": "16550f4571167e1f35c6c6ec1f328cfe1b57944992f023a94eb8b9ce41515f06",
    "gzBytes": 1205264,
    "gzSha256": "6cb541d1983866eb29978d864226a324600081b92b4edcf9a4baeb060a95af91",
    "planBytes": 595,
    "planSha256": "35b86cac10cf7c2e5fe0ef45697c2ac991dd142e4d8c3eb18b61eb73f1a8ba95"
  },
  "m9": {
    "count": 425,
    "tris": 587178,
    "bytes": 10979272,
    "sha256": "f6358730a7a33edaf229c3c1e4c8b7b39b91ad217880d3a6deace66d1aa162f4",
    "gzBytes": 4896313,
    "gzSha256": "b2c0c61af9fd0971889d99ddb4e042ad37b61b99e179e6cc9fb9a8caa594d6ee",
    "planBytes": 3550,
    "planSha256": "de750e471ea029bd3037fe6006f97edcf9f47108384e2b526752c3f481590f52"
  },
  "m12": {
    "count": 283,
    "tris": 380934,
    "bytes": 8168356,
    "sha256": "a05e34a85722d6ef687705bd5db841b24d7ae4475a115961a2380c6da4a49353",
    "gzBytes": 4525522,
    "gzSha256": "c3500ae0ecb09efa1e89aabac38fed46663af15452be2780a7c6c094b1943d7d",
    "planBytes": 2887,
    "planSha256": "f64158433c2155117d02a14248d0e4eef28c5e13f09ed94f227bb6057a128471"
  }
}
const configs={
 delta:['Delta Flyer Refit','DELTA',t.delta,'Rolohaun Design · Kanrog','CC BY-NC 4.0','https://www.printables.com/model/1327596-delta-flyer-3d-printer/files',[-.52,.29,1],'https://creativecommons.org/licenses/by-nc/4.0/'],
 baby:['BabyBelt','BELT',t.belt,baby,'CC BY-NC-SA 4.0','https://github.com/RobMink/Babybelt/tree/49f0c6f97736a6ab4561d0bf8e321e0d6e24f952',[.78,.47,-1],'https://creativecommons.org/licenses/by-nc-sa/4.0/'],
 m9:['Duender','MGN9H · '+kitLabel[0],t.core,author,'GPL-2.0',kits,[.8,.44,1],project+'#duender'],
 m12:['Duender','MGN12H · '+kitLabel[1],t.core,author,'GPL-2.0',kits,[.8,.44,1],project+'#duender'],
 babypro:['BabyBelt Pro','V2.6',t.belt,baby,t.localOnly,'https://github.com/RobMink/BabyBeltPro/tree/25425534cb05711336183e8c71a60cc616c6f789',[.93,.51,-1]],
 d9:['Duender','MGN9H · Sherpa Mini',t.core,author+' · Annex Engineering · chirpy2605',t.localOnly,kits,[.8,.44,1]],
 d12:['Duender','MGN12H · '+kitLabel[1],t.core,author,t.localOnly,kits,[.8,.44,1]]
}
for(const [key,label] of [['m9',kitLabel[0]],['m12',kitLabel[1]]]){
 const option=document.querySelector('option[value="'+key+'"]')
 option.textContent+=' · '+label
}
const plans={}
let pack
async function digest(raw){
 const hash=await crypto.subtle.digest('SHA-256',raw)
 return Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('')
}
async function read(stream,size,sha){
 const reader=stream.getReader()
 const data=new Uint8Array(size)
 let n=0
 try{
  while(true){
   const {done,value}=await reader.read()
   if(done)break
   if(value.length>size-n){await reader.cancel();throw Error('Length')}
   data.set(value,n);n+=value.length
  }
 }finally{reader.releaseLock()}
 if(n!==size||await digest(data)!==sha)throw Error('Integrity')
 return data
}
async function asset(file,n,sha,signal){
 const r=await fetch(base+file,{credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal})
 if(!r.ok)throw Error('Source unavailable')
 return read(r.body,n,sha)
}
async function load(k,info,signal){
 let bytes
 if(info.gzBytes){
  const doc=await asset(k+'/motion.json',info.planBytes,info.planSha256,signal)
  plans[k]=JSON.parse(new TextDecoder().decode(doc))
  if(plans[k].sha256!==info.sha256)throw Error('Pairing')
  bytes=await asset(k+'/model.glb.gz',info.gzBytes,info.gzSha256,signal)
 }else{
  const marker='<script id="packed-'+k+'" type="application/octet-stream">'
  const from=pack.indexOf(marker)+marker.length
  const encoded=pack.slice(from,pack.indexOf('</script>',from))
  bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(encoded):Uint8Array.from(atob(encoded),v=>v.charCodeAt(0))
 }
 const raw=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
 return (await read(raw,info.bytes,plans[k].sha256)).buffer
}
// The supported local pack is read as bytes. Never parse the supplied HTML as a document.
$('pack').onclick=()=>$('file').click()
$('file').onchange=async()=>{
 const file=$('file').files[0]
 $('file').value=''
 if(!file)return
 $('pack').disabled=true
 try{
  if(file.size!==29793589)throw Error('Pack size')
  const body=await read(file.stream(),file.size,'9e6f8ba2f66a06be060b146cc9a3b3a2ff8a3b5b3703a72269c51f26858755be')
  const text=new TextDecoder().decode(body)
  const meta=JSON.parse(text.match(/<script id="assets" type="application\/json">([^<]+)</)[1])
  const spec=JSON.parse(text.match(/\bconst plans=(\{"delta":[^\n\r]+)/)[1])
  pack=text
  for(const k of ['d9','d12','babypro']){
   plans[k]=spec[k];rigs[k]=meta[k]
   $('pick').add(new Option(t.localOnly+' · '+configs[k][0]+' · '+configs[k][1],k))
  }
  $('local').hidden=true
  $('pick').value='d9'
  show('d9')
 }catch{$('localMessage').textContent=t.error}
 finally{$('pack').disabled=false}
}

const canvas=$('scene'),scene=new T.Scene(),camera=new T.PerspectiveCamera(26,1,.003,40),renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
renderer.setPixelRatio(Math.min(2,devicePixelRatio))
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.94
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
const controls=new OrbitControls(camera,canvas)
controls.enablePan=true;controls.minDistance=.028;controls.maxDistance=6;controls.zoomSpeed=1.25
const pm=new T.PMREMGenerator(renderer),env=new RoomEnvironment(),tex=pm.fromScene(env,.04);scene.environment=tex.texture;scene.environmentIntensity=.38;env.dispose();pm.dispose()
const key=new T.DirectionalLight(0xfffaf1,2.18)
key.position.set(-.49,2.8,.42);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-.55,right:.55,top:.55,bottom:-.55,near:.1,far:5})
key.shadow.camera.updateProjectionMatrix();key.shadow.bias=-.00017;key.shadow.normalBias=.0004
scene.add(key,new T.HemisphereLight(0xe1f0ff,0xb3c1db,.41))
const rim=new T.DirectionalLight(0xc1dbff,1.52);rim.position.set(-.5,.8,-1);scene.add(rim)
const floor=new T.Mesh(new T.PlaneGeometry(6,6),new T.ShadowMaterial({color:0x274361,opacity:.085,transparent:true,depthWrite:false}))
const pool=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=2.0*uv-1.0;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',fragmentShader:'varying vec2 v;void main(){float a=dot(v,v);gl_FragColor=vec4(.085,.148,.21,.25*exp(-a*4.)*(1.-smoothstep(.72,1.,a)));}'}))
pool.rotation.x=-Math.PI/2;scene.add(pool)
floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor)
let model,objs=[],selected=null,prior,request=0,current,stamp,dir='iso',frame=0
function renderView(){renderer.render(scene,camera)}
function draw(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;renderView()})}
function mark(k){$('caption').hidden=!k;document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.dir===k)))}
controls.addEventListener('change',draw);controls.addEventListener('start',()=>{const initial=camera.position.clone(),aim=controls.target.clone();function noteMove(){if(camera.position.distanceTo(initial)>1e-5||controls.target.distanceTo(aim)>1e-5)mark('')}function end(){controls.removeEventListener('change',noteMove);controls.removeEventListener('end',end)}controls.addEventListener('change',noteMove);controls.addEventListener('end',end)})
function fit(k){
 if(!model)return
 const frontSign=current.startsWith('baby')?-1:1
 const v=k==='fit'?camera.position.clone().sub(controls.target).normalize():new T.Vector3(...({front:[0,0,frontSign],side:[frontSign,0,0],top:[0,1,.00001*frontSign],iso:configs[current][6]}[k])).normalize()
 const w=canvas.clientWidth,h=canvas.clientHeight,top=w<600?94:118,bottom=w<600?72:90
 controls.target.set(0,0,0);camera.position.copy(v);camera.lookAt(0,0,0);camera.updateMatrixWorld()
 const view=new T.Matrix4().extractRotation(camera.matrixWorldInverse)
 let l=Infinity,r=-Infinity,u=-Infinity,d=Infinity,far=0
 const tv=new T.Vector3(),trans=new T.Matrix4()
 for(const o of objs){
  const p=o.geometry.attributes.position;trans.multiplyMatrices(view,o.matrixWorld)
  for(let i=0;i<p.count;i++){tv.fromBufferAttribute(p,i).applyMatrix4(trans);l=Math.min(l,tv.x);r=Math.max(r,tv.x);d=Math.min(d,tv.y);u=Math.max(u,tv.y);far=Math.max(far,tv.z)}
 }
 const cx=(l+r)/2,cy=(d+u)/2
 const ty=Math.tan(camera.fov*Math.PI/360),tx=ty*w/h
 const sx=tx*.89,sy=ty*Math.max(.40,(h-top-bottom)/h)*.96
 let distance=0
 for(const o of objs){
  const p=o.geometry.attributes.position;trans.multiplyMatrices(view,o.matrixWorld)
  for(let i=0;i<p.count;i++){tv.fromBufferAttribute(p,i).applyMatrix4(trans);distance=Math.max(distance,tv.z+Math.max(Math.abs(tv.x-cx)/sx,Math.abs(tv.y-cy)/sy))}
 }
 const target=new T.Vector3(cx,cy+(top-bottom)*ty*(distance-far)/h,0).applyQuaternion(camera.quaternion)
 controls.target.copy(target);camera.position.copy(v).multiplyScalar(distance).add(target);controls.update();mark(k);dir=k;draw()
}
function size(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();fit('fit');draw()}
new ResizeObserver(size).observe(canvas);size()
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{fit(b.dataset.dir)})
const labels = buildCopy[lang]
const buildDrafts = new Map()
let build = null, picked = null
for (const el of document.querySelectorAll('[data-build]')) el.textContent = labels[el.dataset.build]
for (const key of ['prev','next']) $(key+'Group').setAttribute('aria-label',labels[key])
$('part').setAttribute('aria-label',labels.part)
$('findPart').placeholder = labels.search
$('findPart').setAttribute('aria-label',labels.search)
$('complete').setAttribute('aria-label',labels.checked)

function switchBuild(next) {
 if (build) {
  buildDrafts.set(current,build.snapshot())
  build.dispose()
 }
 build = next
 picked = selected = null
 $('findPart').value = ''
 $('workMode').hidden = !build
 $('work').hidden = true
 $('motion').hidden = false
 $('inspect').hidden = false
 for (const key of ['save','load']) {
  $(key+'Pose').querySelector('span').textContent = build ? labels[key] : tools[key]
 }
 if (!build) return
 if (buildDrafts.has(current)) build.restore(buildDrafts.get(current))
 $('group').replaceChildren(...build.groups.map(({name},i) =>
  new Option((i+1)+'. '+name.replaceAll('_',' '),i)))
 refreshBuild()
}

function targets() {
 return picked === null ? build.groups[build.index].parts : [picked]
}
function partList() {
 const q = $('findPart').value.toLowerCase().trim()
 const options = [new Option(labels.all+' ('+build.groups[build.index].parts.length+')','')]
 for (const [id,{group,o}] of build.ids) {
  const data = o.userData, number = '#'+(id+1)
  if (q ? !(data.description+' '+number+' STEP #'+data.bodyId).toLowerCase().includes(q) : group !== build.index) continue
  const item = data.description.split(' > ').at(-1) || data.bodyName
  const flag = build.removed.has(id) ? labels.removed : build.checked.has(id) ? labels.checked : ''
  options.push(new Option([number,item,flag].filter(Boolean).join(' · '),id))
 }
 $('part').replaceChildren(...options)
 $('part').value = picked ?? ''
}
function refreshBuild(highlight = false) {
 const {mode,index,groups,ids,removed,checked,colors} = build
 const review = mode === 'assembly'
 const group = groups[index]
 $('motion').hidden = mode !== 'motion'
 $('work').hidden = mode === 'motion'
 $('review').hidden = !review
 for (const b of document.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed',String(b.dataset.mode === mode))
 $('group').value = index
 $('prevGroup').disabled = index === 0
 $('nextGroup').disabled = index === groups.length-1
 $('complete').max = ids.size
 $('complete').value = checked.size
 $('dim').checked = build.dim
 $('count').textContent = (review ? labels.checked+' '+checked.size : labels.included+' '+(ids.size-removed.size))+' / '+ids.size
 partList()
 const searching = Boolean($('findPart').value.trim())
 for (const el of $('swatches').children) el.disabled = searching
 for (const id of ['paint','confirmPart','togglePart']) $(id).disabled = searching
 $('part').disabled = searching && $('part').options.length === 1
 if (searching) $('part').options[0].textContent = labels.part+' · '+($('part').options.length-1)
 const batch = targets()
 const gone = batch.every(i=>removed.has(i))
 const done = batch.every(i=>checked.has(i))
 $('togglePart').textContent = gone ? labels.restore : labels.remove
 $('confirmPart').textContent = done ? labels.uncheck : labels.check
 $('undo').disabled = !build.canUndo
 $('redo').disabled = !build.canRedo
 $('original').disabled = searching || !batch.some(id=>colors.has(id))
 $('resetBuild').disabled = !colors.size && !removed.size && !checked.size
 const first = batch[0]
 const hex = id => colors.get(id) || '#'+ids.get(id).original.color.getHexString()
 $('paint').value = hex(first)
 for (const b of $('swatches').children) b.setAttribute('aria-pressed',String(batch.every(i=>hex(i) === b.value)))
 $('workNote').textContent = review ? labels.note : labels.warn
 selected = build.visible(picked) ? ids.get(picked).o : null
 build.apply(picked,highlight && !colors.has(picked))
 $('zoom').disabled = !selected
 $('clear').disabled = picked === null
 const obj = ids.get(picked)?.o
 if (obj) {
  const data = obj.userData, path = data.description.split(' > ')
  $('selected').textContent = path.pop() || data.bodyName
  $('parent').textContent = [...path,'STEP #'+data.bodyId,'#'+(picked+1),removed.has(picked)?labels.removed:''].filter(Boolean).join('  ·  ')
 } else {
  $('selected').textContent = mode === 'motion' ? t.tap : group.name.replaceAll('_',' ')
  $('parent').textContent = ''
 }
 draw()
}
function changeMode(mode,index=build.index,part=null) {
 loadID++
 if (mode !== 'motion' && animation) stopMotion()
 $('findPart').value = ''
 picked = part
 build.view(mode,index)
 refreshBuild(picked !== null)
}
for (const b of document.querySelectorAll('[data-mode]')) b.onclick=()=>{
 if (build && b.dataset.mode!==build.mode) changeMode(b.dataset.mode,build.index,picked)
}
$('group').onchange = e=>changeMode(build.mode,+e.target.value)
$('prevGroup').onclick = ()=>changeMode(build.mode,build.index-1)
$('nextGroup').onclick = ()=>changeMode(build.mode,build.index+1)
$('dim').onchange = e=>{
 build.view(build.mode,build.index,e.target.checked)
 refreshBuild()
}
$('part').onchange = e=>{
 if (!e.target.value) return changeMode(build.mode)
 const id = +e.target.value
 changeMode(build.mode,build.ids.get(id).group,id)
}
$('findPart').oninput = ()=>{
 picked = null
 refreshBuild()
}
function editBuild(action,color) {
 if (!build || $('findPart').value.trim() && !['reset','undo','redo'].includes(action)) return
 loadID++
 $('poseStatus').textContent = ''
 $('findPart').value = ''
 if (action === 'undo' || action === 'redo') build.history(action === 'redo')
 else if (!build.edit(action,targets(),color)) {
  $('workNote').textContent = labels.keep
  return
 }
 refreshBuild()
}
$('togglePart').onclick = ()=>editBuild('remove')
$('confirmPart').onclick = ()=>editBuild('check')
$('paint').onchange = e=>editBuild('paint',e.target.value)
$('original').onclick = ()=>editBuild('paint',null)
$('undo').onclick = ()=>editBuild('undo')
$('redo').onclick = ()=>editBuild('redo')
$('resetBuild').onclick = ()=>editBuild('reset')
for (const value of ['#252b34','#f1f2ed','#df3742','#ff852c','#f3ca3c','#13a282','#255ae0']) {
 const button = document.createElement('button')
 button.value = value
 button.setAttribute('aria-label',labels.color+' '+value)
 button.onclick = ()=>editBuild('paint',value)
 const svg = document.createElementNS('http://www.w3.org/2000/svg','svg')
 svg.setAttribute('viewBox','0 0 36 36')
 svg.setAttribute('aria-hidden','true')
 const circle = document.createElementNS(svg.namespaceURI,'circle')
 circle.setAttribute('cx','18')
 circle.setAttribute('cy','18')
 circle.setAttribute('r','15')
 circle.setAttribute('fill',value)
 svg.append(circle)
 button.append(svg)
 $('swatches').append(button)
}


function select(o){
 if (build) {
  const id = o?.userData.occurrence ?? null
  if (id !== null) changeMode(build.mode==='motion'?'parts':build.mode,build.ids.get(id).group,id)
  else {
   picked = null
   $('findPart').value = ''
   refreshBuild()
  }
  return
 }
 if(selected){selected.material.dispose();selected.material=prior}
 selected=o;$('clear').disabled=$('zoom').disabled=!o
 if(o){
  const t=o.userData,a=t.description.split(' > ');prior=o.material;o.material=prior.clone();o.material.color.setHex(0x1554fe);o.material.emissive.setHex(0x173cd2);o.material.emissiveIntensity=.48
  $('selected').textContent=a.pop() || t.bodyName
  $('parent').textContent=[...a,'STEP #'+t.bodyId,'#'+(t.occurrence+1)].filter(Boolean).join('  ·  ')
 }else{$('selected').textContent=t.tap;$('parent').textContent=''}
 draw()
}
$('clear').onclick=()=>{select(null)}
$('zoom').onclick=()=>{
 if(!selected)return
 const box=new T.Box3().setFromObject(selected,true),ctr=box.getCenter(new T.Vector3())
 const v=camera.position.clone().sub(controls.target).normalize(),d=box.getSize(new T.Vector3()).length()
 const dist=Math.max(.034,d*2.3/Math.min(1,camera.aspect))
 controls.target.copy(ctr);camera.position.copy(v).multiplyScalar(dist).add(ctr);controls.update();mark('');draw()
}
window.addEventListener('keydown',e=>{if(e.key==='Escape'){select(null)}})
const ray=new T.Raycaster()
canvas.addEventListener('pointerdown',e=>{stamp=e.isPrimary?[e.clientX,e.clientY]:null})
canvas.addEventListener('pointerup',e=>{
 if(!stamp||!e.isPrimary||Math.hypot(e.clientX-stamp[0],e.clientY-stamp[1])>5)return
 const b=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-b.left)/b.width*2-1,1-2*(e.clientY-b.top)/b.height),camera)
 select(ray.intersectObjects(objs.filter(o=>o.visible),false)[0]?.object||null)
})

const map=$('flyPad')
let finger=null
function setPad(spec){
 const enabled=!!spec.links
 finger=null
 $('flyBox').hidden=!enabled

 if(!enabled)return
 const points=[]
 for(let i=0;i<360;i++){
  const a=i*Math.PI/180,r=flyerRadius(spec,a)
  points.push((r*Math.cos(a)).toFixed(3)+','+(-r*Math.sin(a)).toFixed(3))
 }
 $('flyBoundary').setAttribute('points',points.join(' '))
}
function padPose(p){
 if(!state?.spec.links)return
 stopMotion()

 const s=state.spec
 const [x,y]=flyerPoint(s,p[0],p[1])
 const [l,h]=flyerZ(s,x,y),z=Math.max(l,Math.min(h,p[2]))
 pose([x,y,z].map((n,i)=>n-s.home[i]))
}
function showPad(v,sliders){
 const s=state.spec,p=v.map((x,i)=>x+s.home[i]),[x,y,z]=p
 const bounds=[flyerSpan(s,0,y),flyerSpan(s,1,x),flyerZ(s,x,y)]
 sliders.forEach((input,i)=>{
  const [a,b]=bounds[i]
  input.min=Math.ceil((a-1e-9)*10)/10
  input.max=Math.floor((b+1e-9)*10)/10
  input.value=p[i]
  input.nextElementSibling.value=p[i].toFixed(1)+' mm'
 })
 $('flyDot').setAttribute('transform','translate('+x+' '+(-y)+')')
 $('zCap').textContent=bounds[2][1].toFixed(1)+' mm'
 $('flyRadius').textContent=Math.hypot(x,y).toFixed(1)+' mm'
}
function aim(e){
 if(!state?.spec.links)return
 const r=map.getBoundingClientRect()
 const x=(e.clientX-r.left-r.width*.5)*134/r.width
 const y=(r.top+r.height*.5-e.clientY)*134/r.height
 padPose([x,y,state.coords[2]+state.spec.home[2]])
}
map.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0||!state?.spec.links)return
 e.preventDefault();finger=e.pointerId;map.setPointerCapture(finger);aim(e)
}
map.onpointermove=e=>{if(e.pointerId===finger)aim(e)}
map.onlostpointercapture=map.onpointercancel=()=>{finger=null}
map.onpointerup=e=>{if(e.pointerId===finger){aim(e);finger=null}}
map.onkeydown=e=>{
 if(!state?.spec.links)return
 const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key]
 if(!dir)return
 e.preventDefault()
 padPose(state.coords.map((x,i)=>x+state.spec.home[i]+(dir[i]||0)*(e.shiftKey?5:1)))
}
bindPadButton($('flyHome'),()=>{if(state?.spec.links)padPose([0,0,state.coords[2]+state.spec.home[2]])})
bindPadButton($('flyLow'),()=>{if(state?.spec.links)padPose([0,0,.1])})
bindPadButton($('flyTop'),()=>{if(state?.spec.links)padPose([0,0,115])})


let state=null,animation=0,runAt=0,lastTick=0
const tools = toolsCopy[lang]
for (const el of document.querySelectorAll('[data-tool]')) el.textContent = tools[el.dataset.tool]
$('commands').setAttribute('aria-label',tools.program)
const drafts = new Map()
let program = null, elapsed = 0, playing = false, loadID = 0
const fileLimit = 262144
function toolsReady(active) {
 for (const key of ['savePose','loadPose','runCode','openCode','commands','example']) $(key).disabled=!active
}
function resetRun(){
 program=null
 elapsed=0
 playing=false
 $('runCode').textContent=tools.run
 $('codeStatus').textContent=''
 $('progress').hidden=true
}
function pauseCode(){
 cancelAnimationFrame(animation);animation=0
 playing=false
 $('runCode').textContent=tools.resume
}
function problem(e){
 const msg=['wrong','invalid','syntax','range','limit'].includes(e.message)?tools[e.message]:tools.invalid
 return e.line ? tools.line+' '+e.line+' · '+msg : msg
}
function codeFrame(now){
 if(!playing || !state || !program)return
 const dt=now-lastTick
 lastTick=now
 if(dt>=0 && dt<1200)elapsed+=dt
 const step=atTime(program,elapsed)
 if(!pose(step.coords,true)){
  $('codeStatus').textContent=tools.line+' '+step.line+' · '+tools.range
  return
 }
 $('progress').value=Math.min(1,elapsed/program.duration)
 if(step.done){
  animation=0;playing=false;program=null
  $('runCode').textContent=tools.run
  $('codeStatus').textContent=tools.done
  return
 }
 $('codeStatus').textContent=tools.line+' '+step.line
 animation=requestAnimationFrame(codeFrame)
}
$('runCode').onclick=()=>{
 if(!state)return
 if(playing){pauseCode();return}
 if(!program){
  stopMotion()
  try {
   program=compile($('commands').value,state.spec,state.coords,v=>state.move(v,true,true))
  }catch(e){$('codeStatus').textContent=problem(e);return}
 }
 $('progress').hidden=false
 $('progress').value=elapsed/program.duration
 $('runCode').textContent=tools.pause
 lastTick=performance.now()
 playing=true
 animation=requestAnimationFrame(codeFrame)
}
function editCode(){
 loadID++
 if(program)stopMotion()
 else resetRun()
 $('poseStatus').textContent=''
 if(state)drafts.set(current,$('commands').value)
}
$('commands').oninput=editCode
$('example').onclick=()=>{
 if(!state)return
 $('commands').value=example(state.spec)
 editCode()
}
function planID(){
 return rigs[current].planSha256 || 'local-v1'
}
function snapshot(){
 return {
  format:'3d-print-rig.motion.v1',key:current,model:state.spec.sha256,plan:planID(),
  ...(build ? {format:'3d-print-rig.motion.v2',build:build.snapshot(),picked} : {}),
  coords:state.coords.slice(),aligned:state.aligned,
  part:selected?.userData.occurrence??null,eye:camera.position.toArray(),target:controls.target.toArray(),
  view:$('caption').hidden?'':dir,code:$('commands').value
 }
}
function decode(text){
 const value=JSON.parse(text)
 const extended=value?.format==='3d-print-rig.motion.v2'
 if (extended && !build) throw Error('wrong')
 const poseText=extended ? JSON.stringify({...value,format:'3d-print-rig.motion.v1'}) : text
 const data=readPose(poseText,current,state.spec.sha256,planID(),(v,a)=>state.move(v,a,true),
   id=>objs.some(o=>o.userData.occurrence===id))
 if (build) {
  const id = extended ? value.picked : data.part
  const group = id===null ? 0 : build.ids.get(id)?.group
  const settings = extended ? build.validate(value.build) :
    {group,mode:'motion',dim:true,colors:[],removed:[],checked:[]}
  if (id!==null && (group===undefined || group!==settings.group)
      || (settings.removed.includes(id) ? null : id)!==data.part) throw Error('invalid')
  Object.assign(data,{build:settings,picked:id})
 }
 return data
}
$('savePose').onclick=()=>{
 if(!state)return
 loadID++
 try{
  if(playing)pauseCode()
  else if(animation)stopMotion()
  const text=JSON.stringify(snapshot())
  if(new TextEncoder().encode($('commands').value).length>maxCodeBytes)throw Error('limit')
  if(new TextEncoder().encode(text).length>fileLimit)throw Error('limit')
  decode(text)
  const a=document.createElement('a')
  const url=URL.createObjectURL(new Blob([text],{type:'application/json'}))
  a.href=url;a.download='3d-print-rig-'+current+(build?'-build.json':'-pose.json')
  document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
  $('poseStatus').textContent=tools.saved
 }catch(e){$('poseStatus').textContent=problem(e)}
}
function applySaved(data){
 if(!pose(data.coords,data.aligned))throw Error('invalid')
 controls.target.fromArray(data.target)
 camera.position.fromArray(data.eye)
 controls.update()
 dir=data.view
 mark(dir)
 if (build) {
  build.restore(data.build)
  picked=data.picked
  $('findPart').value=''
  refreshBuild(true)
 } else select(objs.find(o=>o.userData.occurrence===data.part)||null)
 $('commands').value=data.code
 drafts.set(current,data.code)
 draw()
}
for(const [button,input,isPose]of [['loadPose','poseFile',true],['openCode','codeFile',false]]){
 $(button).onclick=()=>$(input).click()
 $(input).onchange=async()=>{
  const file=$(input).files[0]
  $(input).value=''
  if(!file||!state)return
  const id=++loadID
  const status=$(isPose?'poseStatus':'codeStatus')
  status.textContent=tools.busy
  try{
   if(file.size>(isPose?fileLimit:maxCodeBytes))throw Error('limit')
   const text=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer())
   if(id!==loadID)return
   if(!isPose){
    $('commands').value=text
    editCode()
    return
   }
   const data=decode(text)
   const old=snapshot()
   stopMotion()
   try{applySaved(data)}catch(e){applySaved(old);throw e}
   status.textContent=tools.restored
  }catch(e){if(id===loadID)status.textContent=problem(e)}
 }
}

function stopMotion(){
 resetRun()
 cancelAnimationFrame(animation);animation=0
 $('play').textContent=t.play
}
function pose(v,aligned=!!animation){
 if(!state)return
 try{
  const sliders=state.sliders
  const shifts=state.move(v,aligned)
  state.aligned=!!(state.spec.links && aligned)
  model.updateMatrixWorld(true);state.coords=v.slice()
  v.forEach((q,i)=>{
   sliders[i].value=q
   sliders[i].nextElementSibling.value=Number(q.toFixed(1))+(i===2&&state.spec.roller?'°':' mm')
  })
  if(shifts)showPad(v,sliders)
  $('readout').textContent=shifts?t.towers+'  '+'A '+shifts[0].toFixed(1)+'   B '+shifts[1].toFixed(1)+'   C '+shifts[2].toFixed(1)+' mm':''
  draw()
  return true
 }catch(e){stopMotion();$('status').textContent=t.error;console.error(e);return false}
}
function attach(spec,move){
 const sliders=[]
 setPad(spec)
 $('axes').replaceChildren();$('motionTip').textContent=configs[current][2]
 for(const [i,name] of (spec.roller?['X',t.angle,t.roller]:['X','Y','Z']).entries()){
  const label=document.createElement('label'),input=document.createElement('input'),row=document.createElement('div'),out=document.createElement('output')
  row.className='move';label.textContent=name
  input.type='range';input.id='axis'+i;label.htmlFor=input.id
  input.min=spec.limits[i][0];input.max=spec.limits[i][1];input.step='.1'
  input.onpointerdown=stopMotion
  input.oninput=()=>{stopMotion();if(spec.links){
    const p=state.coords.map((x,j)=>x+spec.home[j]);p[i]=+input.value;padPose(p)
   }else{const v=state.coords.slice();v[i]=+input.value;pose(v)}}
  row.append(label,input,out);$('axes').append(row);sliders.push(input)
 }
 state={move,spec,sliders,coords:[0,0,0],aligned:false}
 $('commands').value=drafts.get(current)??example(spec)
 $('units').textContent=spec.links?tools.deltaAxes:spec.roller?tools.beltAxes:tools.coreAxes
 toolsReady(true)
 $('home').disabled=$('play').disabled=false
 pose([0,0,0])
}
function tick(t){
 if(!animation)return
 if(document.hidden||t-lastTick>1200)runAt+=t-lastTick
 lastTick=t
 if(state.spec.links){
  const fraction=Math.min(1,Math.max(0,(t-runAt)/15500))
  if(fraction===1)stopMotion()
  pose(flyPath(state.spec,state.start,fraction))
  if(animation)animation=requestAnimationFrame(tick)
  return
 }
 const phase=Math.max(0,(t-runAt)/2600),i=Math.floor(phase),u=(1-Math.cos(Math.PI*(phase-i)))/2
 const a=state.steps
 if(i>=a.length-1){stopMotion();pose(a.at(-1));return}
 pose(a[i].map((x,j)=>x+(a[i+1][j]-x)*u))
 if(animation)animation=requestAnimationFrame(tick)
}
$('play').onclick=()=>{
 if(animation && !playing){stopMotion();return}
 if(!state)return
 stopMotion()

 state.start=state.coords.slice()
 const [x,y,z]=state.spec.stroke
 state.steps=[state.coords.slice(),[x,0,0],[x,y,0],[0,y,z],[0,0,z],[0,0,0]]
 runAt=lastTick=performance.now();$('play').textContent=t.stop;animation=requestAnimationFrame(tick)
}
$('home').onclick=()=>{stopMotion();pose([0,0,0]);select(null);fit('iso')}
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(playing)pauseCode();else if(animation)stopMotion()}})
function dispose(group){let g=new Set(),m=new Set();group.traverse(o=>{if(o.isMesh){g.add(o.geometry);m.add(o.material)}});for(const a of [...g,...m])a.dispose()}

let controller
async function show(k){
 loadID++
 toolsReady(false)
 $('poseStatus').textContent=$('commands').value=$('units').textContent=''
 stopMotion()
 controller?.abort()
 controller=new AbortController()
 const seq=++request
 if(state)pose([0,0,0])
 state=null
 $('home').disabled=$('play').disabled=true
 $('axes').replaceChildren()
 $('readout').textContent=$('motionTip').textContent=''
 $('flyBox').hidden=true
 $('alert').hidden=true
 $('status').textContent=t.loading
 canvas.dataset.loaded=''
 if(build) switchBuild(null)
 select(null)
 if(model){scene.remove(model);dispose(model);model=null;objs=[]}
 floor.visible=pool.visible=false
 const info=rigs[k],cfg=configs[k]
 $('name').textContent=cfg[0];$('type').textContent=cfg[1]
 $('owner').textContent=cfg[3];$('source').href=cfg[5]
 $('terms').textContent=cfg[4]
 if(cfg[7])$('terms').href=cfg[7]
 else $('terms').removeAttribute('href')
 $('summary').textContent=t.parts+' · '+info.count.toLocaleString(lang)
 history.replaceState(null,'',location.pathname+location.search+(info.gzBytes?'#'+k:''))
 draw()
 let pending
 try{
 const raw=await load(k,info,controller.signal)
 if(seq!==request)return
 const {scene:root}=await new GLTFLoader().parseAsync(raw,'')
 if(seq!==request){dispose(root);return}
 pending=root
 const next=[];let tris=0
 root.traverse(o=>{if(o.isMesh){next.push(o);o.castShadow=!o.material.transparent;o.receiveShadow=true;if(!o.geometry.attributes.normal)o.material.flatShading=true;if(o.material.transparent)o.material.depthWrite=false;tris+=o.geometry.index.count/3}})
 if(next.length!==info.count||tris!==info.tris)throw Error('Assembly count')
 const plan=k==='baby'?placeBabyBelt(next,plans[k],info.planSha256):plans[k]
 const box=new T.Box3().setFromObject(root,true),cen=box.getCenter(new T.Vector3())
 if(!Number.isFinite(cen.x+cen.y+cen.z))throw Error('Coordinates')
 root.position.sub(cen);root.updateMatrixWorld(true)
 const move=bindMotion(T,plan,next)
 pending=null;floor.visible=pool.visible=true
 model=root;objs=next;current=k;scene.add(model);floor.position.y=box.min.y-cen.y-.0001
 const sole=new T.Box3(),p=new T.Vector3()
 for(const o of objs){const a=o.geometry.attributes.position;for(let i=0;i<a.count;i++){
  p.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld)
  if(p.y<floor.position.y+.012 && !o.material.transparent)sole.expandByPoint(p)
 }}
 sole.getCenter(pool.position);pool.position.y=floor.position.y+.00005
 const span=sole.getSize(p);pool.scale.set(span.x*1.78,span.z*1.78,1)

 $('status').textContent=''
 attach(plan,move)
 if(info.gzBytes) switchBuild(createBuild(k,objs))
 fit('iso')
 renderer.render(scene,camera)
 canvas.dataset.loaded=k
 }catch(e){
  if(pending)dispose(pending)
  if(seq!==request)return
  $('status').textContent=''
  $('alert').hidden=false
  console.error(e)
 }
}
$('retry').onclick=()=>show($('pick').value)
$('pick').onchange=e=>show(e.target.value)
function choose(){
 const k=location.hash.slice(1)
 if(Object.hasOwn(rigs,k))$('pick').value=k
 show($('pick').value)
}
window.addEventListener('hashchange',choose)
choose()
