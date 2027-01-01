import {createModelParts,lidSections} from './layout-model-parts.mjs?v=74993db94ac412264eb6';

// Original room-planning exteriors based on public product photos and case
// dimensions. Millimetres, Y up, +Z front. No downloaded CAD or product art.
const compare='https://qidi3d.com/pages/compare',legacy='https://qidi3d.com/pages/product-comparison';
const k2='https://store.creality.com/pages/compare';
export const DESKTOP_PRINTERS=Object.freeze([
  ['q3d','Q3D',405,475,441,260,'https://us.qidi3d.com/collections/3d-printers/products/q3d'],
  ['smart5','Smart5',322,344,410,180,'https://qidi3d.com/products/smart5'],
  ['plus5','Plus5',500,488,558,320,'https://us.qidi3d.com/products/plus5'],
  ['max4','Max4',558,578,612,390,'https://qidi3d.com/products/max4'],
  ['q2','Q2',402,438,494,270,compare],
  ['q2c','Q2C',402,438,494,270,'https://us.qidi3d.com/products/q2c'],
  ['plus4','Plus4',505,487,550,305,compare],
  ['q1-pro','Q1 Pro',477,467,489,245,'https://kr.qidi3d.com/products/q1-pro-3d-printer'],
  ['x-max-3','X-Max 3',553,553,601,325,legacy],
  ['x-plus-3','X-Plus 3',511,527,529,280,legacy],
  ['x-smart-3','X-Smart 3',370,362,397,180,legacy],
  ['box','BOX',357,300,234,0,'https://qidi3d.com/products/qidi-box'],
  ['polar-cooler','Polar Cooler',234,92,214,0,'https://qidi3d.com/products/qidi-polar-cooler'],
  ['k2','K2',404,436,545,260,k2],
  // 477 per the K2 Pro manual and store comparison. The support table also lists 447.
  ['k2-pro','K2 Pro',445,477,573,300,k2],
  ['k2-plus','K2 Plus',495,515,640,350,k2],
  ['k2-se','K2 SE',355,355,482,220,'https://wiki.creality.com/products/fully-enclosed/k2se/%E8%AF%B4%E6%98%8E%E4%B9%A6/k2_se-sm-001_user_manual%28en%29.pdf#page=6'],
  ['k2-se-4c','K2 SE 4C',355,355,715,220,'https://www.creality.com/products/k2-se'],
  // 420 mm chassis plus an estimated 90 mm per side for the holders.
  ['k3-4','K3 · 4 spools',600,482,536,260,'https://wiki.creality.com/en/k3-flagship-series/k3/user-manual'],
  // Body only. Standard accessories extend beyond this envelope.
  ['k3','K3',420,482,536,260,'https://store.creality.com/eu/products/creality-k3-3d-printer'],
  ['cfs','CFS',379,314,276,0,'https://store.creality.com/products/cfs-creality-filament-system','Creality'],
  // Installed display envelopes. AD5X and the original Carbon include
  // estimated extra space for the side reels, display and guide tubes.
  ['ad5x','AD5X',462,402,542,220,'https://www.flashforge.com/products/flashforge-ad5x-3d-printer','Flashforge'],
  ['creator-5','Creator 5',520,443,710,256,'https://www.flashforge.com/products/flashforge-creator-5','Flashforge'],
  ['creator-5-pro','Creator 5 Pro',520,425,722,256,'https://www.flashforge.com/products/flashforge-creator-5-pro','Flashforge'],
  ['centauri-carbon','Centauri Carbon',496,442,490,256,'https://www.elegoo.com/products/centauri-carbon','ELEGOO'],
  ['centauri-carbon-2-combo','Centauri Carbon 2 Combo',500,480,743,256,'https://www.elegoo.com/products/centauri-carbon-2-combo','ELEGOO'],
  // Rack and tube envelope. The case is offset forward by the rear connections.
  ['mc8','MC8',635,635,868,300,'https://signup.axiloop3d.com/mc8-series','AXILOOP'],
  ['mc8-pro','MC8 Pro',635,647,871,300,'https://signup.axiloop3d.com/mc8-series','AXILOOP'],
].map(([variant,name,width,depth,height,plate,sourceURL,make])=>{
  const brand=make??(variant.startsWith('k')?'Creality':'QIDI'),family=brand.toLowerCase();
  const bodyDepth=variant==='mc8'?553:595;
  const support=family==='axiloop'?{supportFootprintMm:Object.freeze([
    [-233,depth/2-bodyDepth],[233,depth/2-bodyDepth],[233,depth/2],[-233,depth/2]
  ].map(p=>Object.freeze(p)))}:{};
  return Object.freeze({...support,variant,family,id:family+'-'+variant,label:brand+' '+name,sourceURL,plate,
    category:plate?'printer':variant==='polar-cooler'?'extruder-cooler':'filament-system',available:true,dimensionsMm:Object.freeze({width,depth,height})});
}).flatMap(base=>{
  if(['k2','k2-pro','k2-plus'].includes(base.variant)){
    const h=base.dimensionsMm.height-14;
    return [base,Object.freeze({...base,id:base.id+'-cfs',variant:base.variant+'-cfs',
      label:base.label+' + CFS',boxBase:base.id,roofMm:h,boxZMm:-28,
      dimensionsMm:Object.freeze({...base.dimensionsMm,height:h+276})})];
  }
  // Centre all four feet on the actual glass, behind the lid handle.
  if(!['max4','plus5','q2','q2c'].includes(base.variant))return [base];
  const h=base.dimensionsMm.height-(base.variant==='max4'?3:15);
  return [base,Object.freeze({...base,id:base.id+'-box',variant:base.variant+'-box',
    label:base.label+' + QIDI BOX',boxBase:base.id,roofMm:h,boxZMm:base.variant.startsWith('q2')?-38:-12,
    dimensionsMm:Object.freeze({...base.dimensionsMm,height:h+234})})];
}));

// Static assemblies in references/index.json. Keep the rig IDs in room files.
// Width, depth, height are the whole assembly in its exported pose, rounded
// to 0.001 mm. Avoid rounding floating point noise up to another 0.1 mm in UI.
export const CAD_PLACEMENTS=Object.freeze([
  ['tridex','Tridex · v13',530,513,588,'FrankenVoron/Tridex','e81abf1519dcd1ead141bc3ad16c281365a4d6df','IDEX'],
  ['legacy','VORON Legacy',507,491.944,628.963,'VoronDesign/Voron-Legacy','f89a32d7e21395170373096b9fd7d5918b2facdd',''],
  ['salad180','Salad Fork 1.1 · 180',341.45,394.524,470.05,'PrintersForAnts/Salad_Fork','194efb6e01a3322a893c5dad8d26a2e0d4a55a3d','Salad Fork 180'],
  ['tri120','Tri-Zero · Alpha 6',241.3,348.322,408,'zruncho3d/tri-zero','16ffa62ee27fda8cd667a1c7c67d906c60a2dd72','Tri Zero 120'],
  ['velta','Doron Velta R2 · v20',362.626,390.104,624.75,'rogerlz/Doron-Velta','a82c296ccb510cbbfe7076c85b129f3d522aef9e','delta']
].map(([variant,label,width,depth,height,repository,revision,alias])=>{
  const project='https://github.com/'+repository;
  return Object.freeze({id:'reference_'+variant,variant,label,category:'printer',family:'cad',available:true,
    dimensionsMm:Object.freeze({width,depth,height}),frameOnly:variant==='velta',
    source:repository+' @ '+revision.slice(0,10),sourceURL:project+'/tree/'+revision,
    license:'GPL-3.0',licenseURL:project+'/blob/'+revision+'/LICENSE',alias});
}));
export const getDesktopPrinter=id=>DESKTOP_PRINTERS.find(m=>m.id===id)??CAD_PLACEMENTS.find(m=>m.id===id);

const pitch=0x0d1015,black=0x191c21,coal=0x282c33,slate=0x41444a,grey=0x7b8088,
  silver=0xb6b9be,white=0xebecef,steel=0x979ea6,blue=0x66bfff,green=0x7bc840,smoke=0x2b3441;
const sides=[-1,1],pi=Math.PI;
export function createDesktopPrinter(T,row){
  const spec=getDesktopPrinter(row.id);
  if(!spec||spec.variant!==row.variant)throw new RangeError('Unknown Layout model');
  if(spec.family==='cad')return createCadPlacement(T,spec);
  if(spec.boxBase){
    const base=createDesktopPrinter(T,getDesktopPrinter(spec.boxBase));
    const box=createDesktopPrinter(T,getDesktopPrinter(spec.family==='creality'?'creality-cfs':'qidi-box'));
    // CFS pads sit at the exact Float32 height of the glass vertices.
    const lid=spec.roofMm*.001;
    box.position.set(0,spec.family==='creality'?Math.fround(lid):lid,spec.boxZMm*.001);
    base.name=spec.label;
    base.add(box);
    return base;
  }
  const {height:H,depth:D}=spec.dimensionsMm;
  const loaded=spec.variant==='k3-4',W=loaded?getDesktopPrinter('creality-k3').dimensionsMm.width:spec.dimensionsMm.width;
  const k=loaded?'k3':spec.variant,{plate}=spec,creality=spec.family==='creality',name=spec.label.split(' ').slice(1).join(' ');
  const q3=k==='q3d',max=k==='max4',q1=k==='q1-pro',q2=k==='q2'||k==='q2c',five=k==='plus5';
  const xm=k==='x-max-3',xp=k==='x-plus-3',xs=k==='x-smart-3',legacyX=xm||xp||xs;
  const plus=k==='k2-plus',pro=k==='k2-pro',se=k.startsWith('k2-se'),multi=k==='k2-se-4c',k3=k==='k3';
  const k2Shell=k==='k2'||pro||plus,caseRadius=plus?14:pro?34:31;
  const root=new T.Group(),batches=new Map(),labels=[];
  let spoolFace;
  const {vec,polymer,metal,light,glass,emit,block,rod,hose,printSurface,shadeChamber,keepGlazing,profile}=createModelParts(T,batches);
  root.name=spec.label;
  const half=W/2,F=D/2,R=-F,top=multi?482:H,bodyTop=top-(xp?46:xs?21:k3||q1||xm||se?0:max?3:creality?14:15);
  const foot=se?21:plus?18:k3?6:creality?10:q1?13:6,front=F-(se?37:k3?7:creality?32:legacyX||q1?20:10);
  const rear=R+13,depth=front-rear,mid=(rear+front)/2;
  const shell=k3?white:q1||five||legacyX?coal:creality?steel:k==='q2c'?slate:q3?0xb2b2b4:grey;

  // K3 manual 1.1, 1.3, 2.2. Display reel OD 200, ID 54, width 66.
  // Independent flanges and annular windings leave the holder bore open.
  function k3Reel({id,x,y,z}){
    const s=Math.sign(x),cx=x+s*45,color=[0xeb6640,0x65b8d8,0x35baa9,0xffbe41][id-1];
    function band(inner,outer,start,end,tint){
      const profile=[[inner,start],[outer,start],[outer,end],[inner,end],[inner,start]];
      for(let i=1;i<profile.length;i++){
        const pair=profile.slice(i-1,i+1).map(([r,a])=>new T.Vector2(r,a));
        emit(new T.LatheGeometry(pair,outer>60?48:28).rotateZ(-s*pi/2).translate(cx,y,z),tint);
      }
    }
    const axle=(r,l,a,col)=>rod(r,l,x+s*a,y,z,col,'x',polymer,28);
    axle(20,82,41,coal);
    axle(25,7,85.5,slate);
    axle(18,1,89.5,black);
    axle(8,1.2,89.3,grey);
    band(27,42,-33,33,black);
    band(42,100,-33,-30,coal);
    band(42,88,-30,30,color);
    band(91,100,30,33,black);
    // Eight windows show the filament behind the outer rim.
    for(let i=0;i<8;i++){
      const angle=(i+.5)*pi/4;
      emit(new T.BoxGeometry(3,49,14).translate(0,66.5,0).rotateX(angle).translate(cx+s*31.5,y,z),coal);
    }
    for(const r of [52,61,70,79,86])
      emit(new T.RingGeometry(r,r+.65,40).rotateY(s*pi/2).translate(cx+s*30.05,y,z),color===0xffbe41?0xcb8433:0x45515b);
    const upper=id%2===1,level=upper?289:261;
    // Short filament tail stays between flanges until clear of the rim.
    const path=[[cx,y+(upper?-88:88),z],[cx,y+(upper?-88:88),-86],
      [s*241,level,-158],[s*229,level,-188]];
    emit(new T.TubeGeometry(new T.CatmullRomCurve3(path.map(p=>vec(...p))),10,1,6,false),color);
    block(24,10,18,s*220,level,-199,slate);
    rod(4.6,8,s*229,level,-187,black,'z',polymer);
    if(upper)block(6,55,14,s*213,275,-208,coal);
  }

  // One locally drawn atlas for panel artwork, status lights and nameplates.
  function atlas(){
    if(typeof document==='undefined')return null;
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=512;
    const c=canvas.getContext('2d');
    c.fillStyle='#fff';c.fillRect(497,0,15,512);
    for(const [text,w,y] of labels){
      c.font='bold 26px Arial,sans-serif';c.textAlign='center';
      c.fillText(text,w/2,y+25,w-3);
    }
    c.fillStyle='#10151b';c.fillRect(0,0,488,246);
    if(k==='cfs'){
      c.fillStyle='#232427';c.fillRect(319,0,4,246);
      c.fillStyle='#9ae848';c.fillRect(22,49,18,50);c.beginPath();c.arc(31,91,17,0,2*pi);c.fill();
      c.beginPath();c.moveTo(31,144);c.lineTo(51,190);c.quadraticCurveTo(31,233,11,190);c.fill();
      c.fillStyle='#fafbfd';c.font='92px monospace';c.textAlign='left';
      c.fillText('25',72,102);c.fillText('28',72,214);
      c.font='49px sans-serif';c.fillText('°C',199,96);c.fillText('%',199,209);
      c.font='119px monospace';c.fillText('1',360,165);
    }else if(spec.family==='axiloop'){
      c.fillStyle='#1d2025';c.fillRect(0,0,488,246);
      c.fillStyle='#30353d';c.fillRect(8,8,58,230);
      for(let i=0;i<5;i++){
        c.fillStyle=i===0?'#ffc039':'#929ca7';c.fillRect(26,24+i*44,20,18);
      }
      c.font='bold 21px Arial';c.textAlign='left';c.fillStyle='#eee';c.fillText(name,80,35);
      for(let i=0;i<8;i++){
        const x=80+102*(i%2),y=50+46*Math.floor(i/2);
        c.fillStyle='#35373c';c.fillRect(x,y,94,38);
        c.fillStyle=['#32ed98','#c572e8','#ff8856','#eee','#fa5852','#2c92ef','#9eed52','#ffbb1c'][i];
        c.fillRect(x+8,y+11,14,16);c.fillStyle='#eee';c.font='16px monospace';c.fillText('T'+(i+1),x+32,y+24);
      }
      c.fillStyle='#30353d';c.fillRect(300,15,167,212);c.fillStyle='#565f70';c.fillRect(333,48,100,105);
      c.fillStyle='#181b20';c.fillRect(342,65,82,82);
      c.fillStyle='#ffbf32';c.fillRect(350,118,66,5);c.fillRect(366,66,30,26);
      c.fillStyle='#efefef';c.fillRect(322,171,122,37);c.fillStyle='#222';c.font='bold 21px Arial';c.fillText('Print',360,197);
    }else if(spec.family==='elegoo'||spec.family==='flashforge'){
      const cc=spec.family==='elegoo';
      c.fillStyle='#181b1e';c.fillRect(0,0,488,246);
      c.fillStyle='#eff3f4';c.textAlign='left';c.font='bold 21px Arial';
      c.fillText(name,18,31);
      for(let i=0;i<6;i++){
        const x=18+(i%3)*103,y=49+Math.floor(i/3)*87;
        c.fillStyle='#2b3035';c.fillRect(x,y,94,78);
        c.fillStyle=cc?'#70e488':i%2?'#ff963e':'#45b5f5';
        c.save();c.translate(x+46,y+30);c.strokeStyle=c.fillStyle;c.lineWidth=3;
        c.lineJoin='round';c.lineCap='round';c.beginPath();
        if(i===0){c.rect(-12,-6,24,18);c.moveTo(-8,-6);c.lineTo(-8,-13);c.lineTo(8,-13);c.lineTo(8,-6);c.moveTo(-7,6);c.lineTo(7,6);}
        if(i===1){c.arc(0,0,13,0,2*pi);c.moveTo(5,0);c.arc(0,0,5,0,2*pi);c.moveTo(10,8);c.lineTo(16,14);}
        if(i===2)for(let j=-1;j<2;j++){c.moveTo(-13,10*j);c.lineTo(13,10*j);c.rect(5*j-2,10*j-3,4,6);}
        if(i===3){c.moveTo(-13,10);c.lineTo(13,10);c.moveTo(-4,-13);c.lineTo(-4,-3);c.lineTo(0,3);c.lineTo(4,-3);c.lineTo(4,-13);}
        if(i===4){c.arc(0,5,13,-pi,0);c.moveTo(0,5);c.lineTo(7,-5);}
        if(i===5){c.arc(0,0,9,0,2*pi);for(let j=0;j<8;j++){c.rotate(pi/4);c.moveTo(12,0);c.lineTo(14,0);}}
        c.stroke();c.restore();
        c.fillStyle='white';c.font='15px Arial';c.textAlign='center';
        c.fillText(['Print','Filament','Control','Level','Speed','Setup'][i],x+46,y+64);
      }
      for(let i=0;i<4;i++){
        c.fillStyle=['#96defc','#f9b760','#c9e29c','#c2c9d3'][i];
        c.fillRect(352,57+i*41,17,17);
        c.fillStyle='white';c.font='19px Arial';c.fillText('25 °C',421,72+i*41);
      }
    }else if(creality){
      c.fillStyle='#86c734';c.beginPath();
      for(const p of [[244,40],[306,148],[244,125],[182,148]])c.lineTo(...p);
      c.fill();c.fillStyle='#10151b';c.beginPath();
      for(const p of [[244,82],[264,116],[244,108],[224,116]])c.lineTo(...p);
      c.fill();c.fillStyle='#f7fafc';c.textAlign='center';c.font='bold 34px Arial';
      c.fillText('CREALITY',244,195);
    }else{
      const modern=q3||max||five||k==='plus4'||q1||legacyX;
      c.fillStyle=modern?'#161b25':'#383c43';c.fillRect(0,0,488,246);
      c.fillStyle='#151a21';c.fillRect(0,0,63,246);
      // Hand-drawn icons, machine preview and colour chips on the small LCD.
      for(let i=0;i<4;i++){
        c.fillStyle=i===0?'#438ffa':'#242b34';c.fillRect(6,6+59*i,51,55);
        c.lineWidth=3;c.strokeStyle='#f3f8ff';c.beginPath();
        if(i===0){c.moveTo(18,42);c.lineTo(18,29);c.lineTo(32,19);c.lineTo(45,29);c.lineTo(45,42);c.closePath()}
        if(i===1)c.arc(31,93,13,0,2*pi);
        if(i===2){c.moveTo(18,154);c.lineTo(44,154);c.moveTo(31,141);c.lineTo(31,167)}
        if(i===3)c.rect(20,199,22,19);
        c.stroke();
      }
      c.fillStyle=modern?'#242d3b':'#424850';c.fillRect(72,8,213,226);
      c.strokeStyle=modern?'#dce2ec':'#829fb4';c.lineWidth=4;
      c.strokeRect(116,39,124,139);
      c.fillStyle='#131821';c.fillRect(123,58,110,115);
      c.fillStyle='#8da0b3';c.fillRect(125,151,105,6);
      c.fillStyle='#53b2ee';c.fillRect(161,95,35,55);
      c.fillStyle='#bbd6ea';c.fillRect(161,91,35,6);
      c.fillStyle='#377ccd';c.fillRect(180,97,16,53);
      c.font='bold 17px Arial';c.textAlign='center';c.fillStyle='#eef6ff';c.fillText('QIDI  '+name,178,212,185);
      for(let i=0;i<4;i++){
        const y=9+i*58;
        c.fillStyle=i===3?'#316dab':'#253041';c.fillRect(294,y,183,51);
        c.fillStyle=['#59bdf0','#f88f56','#8eccb8','#d9eddc'][i];c.beginPath();c.arc(316,y+25,7,0,pi*2);c.fill();
        c.fillStyle='white';c.textAlign='left';c.font='20px Arial';c.fillText(['Nozzle','Bed','Chamber','Print'][i],333,y+32);
        if(i!==3){c.textAlign='right';c.font='bold 16px Arial';c.fillText('25°',466,y+31)}
      }
    }
    // A dedicated rectangle in the markings atlas for the perforated shields.
    const ventW=224,ventH=183;
    c.fillStyle=se?'#a4a7aa':'#282c32';c.fillRect(265,285,ventW,ventH);
    for(let j=0;j<9;j++)for(let i=0;i<10;i++){
      const x=278+i*21+(j%2)*10,y=298+j*19;
      if(x>477)continue;
      for(let pass=0;pass<2;pass++){
        c.fillStyle=pass?'#090b10':'#636971';c.beginPath();
        for(let n=0;n<6;n++)c.lineTo(x+9*Math.sin(n*pi/3),y+10*Math.cos(n*pi/3)+1-pass);
        c.closePath();c.fill();
      }
    }
    const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
    return tex;
  }
  function label(text,x,y,z,w,h,col=white,side=0,tilt=0){
    const existing=labels.find(([mark])=>mark===text);
    const span=Math.min(252,24*text.length),line=existing?.[2]??258+labels.length*35;
    if(line>478)throw new Error('Too many panel marks');
    if(!existing)labels.push([text,span,line]);
    const g=new T.PlaneGeometry(w,h);
    if(side)g.rotateY(side*pi/2);
    if(tilt)g.rotateX(-tilt);
    emit(g.translate(x,y,z),col,light,[span,line,32]);
  }
  function lcd(x,y,z,w,h,angle=0){
    const d=10,cy=Math.cos(angle),sy=Math.sin(angle);
    block(w+2,h+2,d-2,x,y-sy*2,z-cy*2,grey,metal,7,'z',angle);
    block(w,h,d,x,y,z,black,polymer,6,'z',angle);
    const face=(a,b,dist,color,finish,tile)=>emit(new T.PlaneGeometry(a,b).rotateX(-angle)
      .translate(x,y+sy*dist,z+cy*dist),color,finish,tile);
    face(w-5,h-5,5.15,pitch,polymer);
    for(const s of sides){
      const dy=s*(h/2-2.0);
      block(w-11,.52,.6,x,y+dy*cy+sy*5,z-dy*sy+cy*5,slate,metal,0,'z',angle);
    }
    face(w-12,h-11,5.32,0xffffff,light,[486,0,244]);
    root.userData.panelCenter=[x*.001,y*.001,z*.001];
  }
  function polygon(points,d,x,y,z,color,side=false,finish=polymer,railRadius=0){
    const shape=new T.Shape(points.map(([u,v])=>new T.Vector2(u,v)));
    const g=new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false}).translate(0,0,-d/2);
    if(railRadius){
      // Blend only the outside of the rail, leaving the end faces square.
      const {normal:n,position:p}=g.attributes;
      for(let i=0;i<p.count;i++){
        const u=p.getX(i),v=p.getY(i),r=Math.hypot(u,v);
        if(Math.abs(r-railRadius)<.001&&n.getX(i)*u+n.getY(i)*v>r*.99)n.setXYZ(i,u/r,v/r,0);
      }
    }
    if(side)g.rotateY(-pi/2);
    emit(g.translate(x,y,z),color,finish);
  }
  // Bridge two rounded profiles with actual sloping returns, leaving the
  // aperture open. Keeping each face separate gives the facets crisp normals.
  function rim(x,y,w,h,r,z,ix,iy,iw,ih,ir,iz,col,finish=polymer,roll=null){
    const n=k2Shell?12:5;
    function loop(cx,cy,a,b,t,f){
      const points=[];
      for(let j=0;j<4;j++)for(let i=0;i<=n;i++){
        const angle=(j+i/n)*pi/2;
        points.push([(j===0||j===3?1:-1)*(a/2-t)+cx+t*Math.cos(angle),
          (j<2?1:-1)*(b/2-t)+cy+t*Math.sin(angle),f]);
      }
      return points;
    }
    const outer=loop(x,y,w,h,r,z),inner=loop(ix,iy,iw,ih,ir,iz),arr=[];
    outer.forEach((v,j)=>{
      const n=(j+1)%outer.length;
      arr.push(...v,...outer[n],...inner[n],...v,...inner[n],...inner[j]);
    });
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(arr,3));
    g.computeVertexNormals();
    if(roll){
      // Carry the tangents of the corner rails onto the rolled front edge.
      const set=(idx,j,angle)=>{
        const u=(Math.floor(j/(n+1))+(j%(n+1))/n)*pi/2;
        g.attributes.normal.setXYZ(idx,Math.cos(u)*Math.cos(angle),Math.sin(u)*Math.cos(angle),Math.sin(angle));
      };
      outer.forEach((_,j)=>{
        const next=(j+1)%outer.length,o=j*6;
        set(o,j,roll[0]);set(o+1,next,roll[0]);set(o+2,next,roll[1]);
        set(o+3,j,roll[0]);set(o+4,next,roll[1]);set(o+5,j,roll[1]);
      });
    }
    emit(g,col,finish);
  }
  function fan(x,y,z,r,side=0){
    const axis=side?'x':'z';
    rod(r,3,x,y,z,pitch,axis,polymer,28);
    for(const f of [.46,.72,.94]){
      const g=new T.TorusGeometry(f*r,1.1,5,28);
      if(side)g.rotateY(pi/2);
      emit(g.translate(x+2*side,y,z+(side?0:2)),slate,metal);
    }
    for(let i=0;i<3;i++){
      const g=new T.BoxGeometry(2*r,2,1.6).rotateZ(i*pi/3);
      if(side)g.rotateY(pi/2);
      emit(g.translate(x+side*2,y,z+(side?0:2)),coal);
    }
    rod(.34*r,6,x,y,z,coal,axis,polymer,20);
  }
  function feet(){
    for(const s of sides)for(const t of sides){
      // The K2 feet bear on the flat underside between the rounded rails.
      const x=s*(half-(se?26:k2Shell?caseRadius+20:34)),z=mid+t*(depth/2-(k2Shell?38:30));
      emit(new T.CylinderGeometry(se?15:20,se?23:18,foot,20).translate(x,foot/2,z),black);
      rod(16,2,x,2,z,pitch);
    }
  }
  // Rear face points towards -Z. Keep the controls recessed within the depth
  // envelope and mirror the fan / feed layout when seen from the rear.
  function rearFan(x,y,r,screen=false){
    const rings=screen?5:3;
    rod(r+3,2,x,y,R+5,pitch,'z',polymer,40);
    rod(r+1,1,x,y,R+3.7,slate,'z',metal,40);
    rod(r-1,1,x,y,R+3,0x080a0c,'z',polymer,40);
    for(let i=0;i<rings;i++){
      const a=r*(.3+.66*i/(rings-1));
      emit(new T.TorusGeometry(a,.88,5,28).translate(x,y,R+1.4),screen?coal:grey,metal);
    }
    for(let j=0;j<(screen?6:2);j++){
      emit(new T.BoxGeometry(2*r,screen?1.6:2.1,1.1).rotateZ(pi*j/(screen?6:2)+pi/4).translate(x,y,R+1.45),screen?coal:slate);
    }
    // Recessed impeller below the separate wire guard.
    for(let i=0;i<7;i++){
      const a=i*2*pi/7,c=Math.cos(a),s=Math.sin(a);
      const scale=screen?.98:1;
      polygon([[.17,-.13],[.58,-.37],[.87,-.34],[.94,-.15],[.76,-.02],[.25,.09]]
        .map(([u,v])=>[r*(u*c-v*s)*scale,r*(u*s+v*c)*scale]),.31,x,y,R+2.31,0x232730);
    }
    rod(r*.28,3,x,y,R+1.5,coal,'z',polymer,22);
    for(const a of sides)for(const b of sides)rod(1.9,2,x+a*r*.84,y+b*r*.84,R+5.5,grey,'z');
  }
  function chute(x,y,w,h){
    block(w+8,h+7,4,x,y,R+5,0x111317,polymer,4);
    block(w,h,3,x,y,R+3,0x040507,polymer,2);
    block(w+5,6,6,x,y-h/2,R+3.5,slate,polymer,1.8);
    block(w-2,h*.33,1.4,x,y+h*.278,R+1.5,coal,metal,0,'z',.05);
    for(const side of sides)block(3,h,3,x+side*(w/2+1),y,R+2,black);
  }
  function back(){
    const h=bodyTop-foot,y=foot+h/2;
    const edge=legacyX||se?coal:k3?white:creality?silver:shell;
    const panel=k3?0x444549:creality||five?0x22252a:k==='plus4'?steel:slate;
    block(W-2,h-2,6,0,y,R+10,edge,polymer,k3?28:k2Shell?caseRadius-1:creality?20:11);
    block(W-(k3?43:29),h-(k3?40:24),3,0,y,R+6.5,panel,polymer,k3?16:creality?13:6);
    if(q3)block(W-38,h-43,4,0,y,rear+2,0x1d1c1e,polymer,5);
    if(k2Shell)block(W-51,h-44,2,0,y,rear+1,0x24262a,polymer,10);
    const socketX=(plus||k3?-1:1)*(half-(se?68:83)),socketY=foot+43;
    block(58,31,3,socketX,socketY,R+4,pitch,polymer,4);
    for(const s of sides)rod(2.5,3,socketX+33*s,socketY,R+4,black,'z',metal,6);
    block(17,23,2,socketX+14,socketY,R+2,0xb43e29,polymer,2);
    block(10,1.6,1,socketX+14,socketY+5,R+.7,white);
    block(24,17,2,socketX-11,socketY,R+2,slate,polymer,4);
    block(21,14,1.2,socketX-11,socketY,R+1,black,polymer,3);
    for(const i of [-1,0,1])block(1.3,4,1,socketX-11+i*6,socketY+(i?-2:3),R+.5,steel,metal);
    for(const s of sides){
      for(let i=0;i<6;i++){
        const x=s*(half-21),y=foot+31+(h-62)*i/5;
        rod(3,2,x,y,R+5,black,'z');
        rod(1.65,1,x,y,R+3.8,grey,'z');
      }
      for(let j=0;j<3;j++)rod(2.15,1,j*.24*W-.24*W,y+s*(h/2-18),R+4.6,black,'z');
    }
    if(plus){
      for(const i of [-1,0,1])rearFan(105*i,y,38,true);
      chute(-46,y+70,39,32);
      block(23,14,2,half-93,foot+40,R+4,black);
    }else if(k==='k2'||pro){
      rearFan(0,bodyTop-53,pro?26:23,true);
      chute(-W*.044,y-10,pro?47:42,83);
      block(58,12,4,0,bodyTop-10,R+5,black,polymer,4);
      for(const j of [-1,1])rod(3,2,j*19,bodyTop-10,R+2,steel,'z');
      for(const s of sides)for(const offset of [46,81,124]){
        block(6,13,3,s*(half-15),bodyTop-offset,R+4,black,polymer,2);
        rod(2,2,s*(half-15),bodyTop-offset,R+2,slate,'z',metal,6);
      }
    }else if(se){
      rearFan(W*.21,bodyTop*.56,36,true);
      chute(-66,bodyTop-99,45,42);
      for(let i=0;i<5;i++)block(46,3,2,-82,103+i*6,R+4,black);
    }else if(k3){
      // K3 User Manual 1.1, 2.3 and 2.5. +X appears on the left from the back.
      rearFan(34,331,46,true);
      rearFan(-73,184,28,true);
      for(let j=0;j<11;j++)block(85,3,2,85,154+j*6,R+4,slate);
      block(24,19,3,127,socketY,R+4,grey,polymer,3);
      block(17,12,3,127,socketY,R+2,black);
      block(126,38,5,0,bodyTop-42,R+2.5,white,polymer,6);
      for(const s of sides)rod(3,2,s*53,bodyTop-42,R+1,black,'z');
    }else{
      const wide=five||max;
      rearFan(W*.245,bodyTop*.65,wide?47:36);
      if(q2||wide||q3){
        chute(-W*.106,h*.503,43,56);
        rearFan(W*.153,foot+101,22);
        for(let i=0;i<6;i++)block(42,4,2,-W*.294,h*.382+i*12,R+4,pitch);
        block(24,18,4,W*.15,socketY,R+3,black);
        block(16,11,2,W*.15,socketY,R+1,steel);
        block(12,8,1,W*.15,socketY,R+.5,pitch);
      }else{
        for(let j=0;j<15;j++)block(3,65,1,-W*.3+j*7,y,R+4.7,black);
      }
      block(37,45,5,-W*.27,bodyTop-67,R+3,black,polymer,4);
      for(const s of sides)rod(5.3,2,-W*.27+s*9,bodyTop-67,R+1,steel,'z');
    }
    // A printed identification panel without fictitious serial or approval numbers.
    const infoX=k3?0:plus?.27*W:q2?.295*W:-.143*W;
    const infoY=q2?foot+94:socketY,scale=q2?.62:1;
    block(78*scale,31*scale,1,infoX,infoY,R+4.7,black,polymer,2);
    for(let i=0;i<4;i++)block((43-i*4)*scale,1.5*scale,.6,infoX+(8+i*2)*scale,infoY+(8-i*5)*scale,R+3.9,steel);
    for(let i=0;i<8;i++)block((1+i%2)*scale,16*scale,.7,infoX+(-32+i*2.4)*scale,infoY,R+4,silver);
  }
  function shield(x,y,z,w,h){
    block(w+10,h+11,5,x,y,z-3,black,polymer,6);
    const g=new T.PlaneGeometry(w,h);
    const uv=g.attributes.uv;
    for(let j=0;j<uv.count;j++)uv.setX(j,(266+uv.getX(j)*221)/488);
    emit(g.translate(x,y,z),0xffffff,light,[488,286,181]);
    for(const dx of sides)for(const dy of sides)
      rod(1.5,3,x+dx*(w/2+1),y+dy*(h/2+1),z-1,grey,'z');
  }
  function chamber(){
    const rail=bodyTop-(se?65:k3?128:q1||xm?137:xp?124:q3?116:108),bed=se?172:k3?189:q3?69:bodyTop*.277;
    const headX=se||q3?0:k3?49:plate*(q1?.23:k2Shell?.17:.07);
    const z=se?21:q3?83:31;
    for(const s of sides){
      const post=(W/2-(q1?85:k3?44:26))*s;
      if(!se){
        const floor=foot+27;
        const guides=k3?[[4,85,0xa4a6aa],[4,mid-56,slate]]:[[5,front-46,steel],[4.5,mid-38,slate],[6,mid-58,steel]];
        for(const [r,offset,col] of guides){
          rod(r,rail-floor,post,(rail+floor)/2,offset,col);
          block(15,9,16,post,rail-1,offset,black);
        }
      }
      block(19,21,depth-58,post,rail+12,mid,coal,metal);
      block(32,35,49,post,rail,z,black,polymer,4);
      rod(6,29,post,rail,z,silver);
      block(7,8,depth-83,post,rail+23,mid,steel,metal);
      block(22,25,3,post,rail,z+25,slate,metal);
      for(const dy of [-7,7])rod(2.5,2,post,rail+dy,z+27,silver,'z',metal,8);
      if(!se){
        const guideZ=k3?85:front-46;
        const reach=guideZ-mid;
        block(19,15,reach,post,bed-18,mid+reach/2,coal);
        rod(10,34,post,bed-13,guideZ,black,'y',polymer);
        for(const dy of [-29,3])rod(10.5,3,post,bed+dy,guideZ,grey);
      }
      if(!se){
        // The bed cradle spans the gap from the lift guides to the build plate.
        const inner=plate*.39,outer=Math.abs(post)+11;
        block(23,21,plate*.71,post,bed-19,mid,coal);
        for(const sign of sides){
          const z=mid+sign*plate*.265;
          block(outer-inner,12,31,s*(inner+outer)/2,bed-15,z,slate,metal);
          rod(4,10,s*(outer-11),bed-12,z,steel);
        }
      }else{
        block(30,20,31,post,rail+12,front-25,black);
        block(30,20,31,post,rail+12,rear+25,black);
      }
    }
    block(W-(q1?140:47),32,20,0,rail,z,slate,metal);
    for(const dy of [-10,8])rod(3,W-(q1?138:44),0,rail+dy,z+12,steel,'x');
    for(let i=-5;i<=5;i++)rod(1.9,2,i*plate/12,rail,z+11,pitch,'z');
    block(W-(q1?152:65),4,3,0,rail-16,z+10,pitch);
    block(73,31,9,headX,rail,z+17,coal,metal,3);
    for(const s of sides){
      block(9,26,3,headX+s*33,rail,z+22,steel,metal);
      for(const dy of [-8,8])rod(2,2,headX+s*33,rail+dy,z+24,pitch,'z',metal,8);
    }
    block(plate,15,plate,0,bed,mid,creality||five?black:silver,polymer,5,'y');
    if(k3){
      // Interior liners, set inside the pale outer shells.
      block(W-35,bodyTop-62,4,0,bodyTop/2,rear+2,0x29292f);
      for(const sign of sides){
        block(4,bodyTop-66,depth-12,sign*(half-16),bodyTop/2,mid-6,0x16161b);
        block(22,375,25,sign*181,219,79,0x16171b);
        block(22,375,18,sign*181,219,mid-56,black);
      }
      // Light folded leading edge of the platform behind the dark door.
      block(265,13,4,0,bed,mid+132,0xdcdedf,metal,1.2);
      label('K3',-115,bed,mid+134.28,17,10,black);
      label('260 x 260',103,bed,mid+134.28,42,7,slate);
      hose([[-84,bed-13,mid-107],[-88,84,-150],[-63,49,-173],[-41,54,-195],[-29,155,-215],[-15,208,rear]],4,coal);
    }
    const a=plate/2-2;
    block(plate-5,1.2,plate-5,0,bed+8.1,mid,coal,metal,4,'y');
    if(k2Shell){
      // Separate corner grips and the two relief cuts at the rear.
      profile([[-a,-a+3],[-a+3,-a],[-35,-a],[-35,-a+9],[-32,-a+9],[-32,-a],
        [32,-a],[32,-a+9],[35,-a+9],[35,-a],[a-3,-a],[a,-a+3],
        [a,a+12],[a-2,a+14],[a-23,a+14],[a-30,a],[-a+30,a],
        [-a+23,a+14],[-a+2,a+14],[-a,a+12]],.9,0,bed+9.15,mid,0x373639,true);
      for(const s of sides){
        const x=s*(a-13);
        block(19,.25,7,x,bed+9.71,mid+a+7,0x161819);
        for(let j=-2;j<=2;j++)block(1,.3,5,x+3*j,bed+9.9,mid+a+7,grey,metal);
      }
    }else{
      const grip=q2?49:plate*.13;
      profile([[-a,-a+3],[-a+3,-a],[-17,-a],[-13,-a-9],[13,-a-9],[17,-a],
        [a-3,-a],[a,-a+3],[a,a-3],[a-3,a],[grip+10,a],[grip,a+10],
        [-grip,a+10],[-grip-10,a],[-a+3,a],[-a,a-3]],.9,0,bed+9.15,mid,
        k3?0x36363d:creality?0x695943:q2?0x8b8276:0x756544,true);
      if(q2)label('QIDI',0,bed+9.83,mid+a+5,38,6,white,0,pi/2);
      else for(let j=-3;j<=3;j++)block(1.3,.35,5,j*grip*.23,bed+9.74,mid+a+5,grey,metal);
    }
    for(const s of sides){
      block(8,4,7,s*(plate/2-13),bed+7,mid-plate/2,black,polymer,1);
      block(21,1.3,1,s*(plate/2-23),bed-4,mid+plate/2+.5,grey,metal);
    }
    block(plate-26,5,plate-30,0,bed-11,mid,black);
    if(five||max){
      block(plate-11,9,5,0,bed-5,mid+plate/2,slate,metal,2);
      block(plate-21,3.8,1,0,bed-5,mid+plate/2+2.7,0x6796ff,light);
      block(plate-24,1.7,1,0,bed-5,mid+plate/2+3.4,0xd6e8ff,light);
    }
    if(se){
      block(42,13,3,-plate*.37,bed,mid+plate/2+1,silver,metal,1);
      label('K2 SE',-plate*.37,bed,mid+plate/2+2.7,38,11,pitch);
    }else if(q3){
      block(plate,17,5,0,bed,mid+132.5,0xd8d7d6,metal,2);
      block(234,3.2,.5,0,bed+1.7,mid+135.25,0xdef0ff,light);
      label('HOT SURFACE',-95,bed-4,mid+135.3,42,4,pitch);
      label('260 x 260',95,bed-4,mid+135.3,39,4,pitch);
    }else if(!k3)label(legacyX?'QIDI':name.toUpperCase(),-plate*.32,bed,mid+plate/2+.4,43,7,creality||five?white:coal);
    if(se||creality)label('!',0,bed,mid+plate/2+(k3?4.35:.4),6,9,k3?black:0xffc452);
    const hx=headX,hy=rail-7,hz=z+41;
    printSurface(0,bed+9.6,mid,plate-4,hx,hy,hz+17,creality?'ticks':'line');
    if(!q2)label(creality?'CREALITY':'QIDI',k2Shell?0:plate*.3,bed+9.83,mid+plate/2-6,creality?38:27,5,white,0,pi/2);
    if(!se){
      // Folded returns and fixings at the back of the chamber.
      for(const s of sides){
        const x=s*(plate/2+9);
        block(23,rail-bed+12,10,x,(bed+rail)/2,rear+5,0x35383e,metal);
        block(4,rail-bed,3,x+s*7,(bed+rail)/2,rear+11,0x15171b);
        for(let j=1;j<5;j++)rod(2,1.2,x,bed+(rail-bed)*j/5,rear+10.5,grey,'z');
      }
    }
    block(61,61,42,hx,hy+6,hz-7,black,polymer,6);
    if(q3){
      // Front intake, right-hand blower and ridged carriage cover.
      block(56,76,23,hx,hy+3,hz+20,0xadaeb1,metal,8);
      block(48,62,4,hx,hy+4,hz+32,0x9a9ca1,polymer,5);
      rod(19.5,3,hx,hy-4,hz+35,black,'z',polymer,36);
      rod(16.9,2,hx,hy-4,hz+37,pitch,'z',metal,36);
      for(let i=0;i<18;i++){
        emit(new T.BoxGeometry(1.1,5,.7).translate(0,13.7,0).rotateZ(pi*i/9)
          .translate(hx,hy-4,hz+38.4),0x37383a);
      }
      rod(11.5,2,hx,hy-4,hz+39,slate,'z',polymer,32);
      label('QIDI',hx,hy+23,hz+34.3,32,9);
      block(12,28,30,hx+32,hy-13,hz+11,grey,polymer,3);
      for(let i=0;i<7;i++)block(1.3,1.3,18,hx+28,hy+2+3*i,hz+16,coal);
    }else if(k3){
      block(57,72,34,hx,hy+1,hz+14,0xeeeeee,polymer,10);
      block(49,9,12,hx,hy+33,hz+26,coal,polymer,4);
      block(13,61,48,hx+26,hy+3,hz+6,0xceced2,polymer,6);
      block(11,19,41,hx+28,hy-21,hz-1,0xbec0c4,polymer,4);
      block(15,7,24,hx+26,hy-31,hz-8,slate,polymer,2);
      block(35,5,5,hx,hy-35,hz+10,black);
      const x=hx-5;
      rod(16,3,x,hy,hz+31.5,steel,'z',metal,36);
      rod(14.5,2,x,hy,hz+33,black,'z',polymer,36);
      for(let j=-3;j<=3;j++){
        const w=2*Math.sqrt(13**2-(3.5*j)**2);
        block(w,.82,.75,x,hy+3.5*j,hz+34.2,slate);
        block(.82,w,.75,x+3.5*j,hy,hz+34.2,slate);
      }
    }else if(k2Shell||q2){
      // The K2 series has an arched mouth. Q2's narrower cover ends in a
      // chamfered slot. Expose the recessed hotend through the cutout.
      const lower=q2?[[10,-39],[10,-19],[6,-14],[-6,-14],[-10,-19],[-10,-39]]:
        [[12,-39],[12,-23],[11,-19],[8,-15],[4,-12.5],[0,-12],[-4,-12.5],
          [-8,-15],[-11,-19],[-12,-23],[-12,-39]];
      const w=q2?24:26,finish=q2?0xe2e3e6:0x85888e;
      profile([[-w+6,50],[w-6,50],[w-2,48],[w,43],[w,-31],[w-3,-39],
        ...lower,[-w+3,-39],[-w,-31],[-w,43],[-w+2,48]],26,hx,hy,hz+17,finish,false,1.3);
      for(const side of sides){
        rod(1.65,1,hx+side*(w-5),hy+42,hz+30.25,slate,'z',metal,8);
        rod(.83,1,hx+side*(w-5),hy+42,hz+30.4,pitch,'z',metal,6);
      }
      const slots=q2?4:5,step=q2?4:3.55;
      for(let j=-slots;j<=slots;j++){
        block(2.4,19,1,hx+j*step,hy+2,hz+30.4,pitch,polymer,1);
        block(2.2,1,.6,hx+j*step,hy+2,hz+31,slate);
      }
      block(14,23,9,hx,hy-27,hz+12,0x212327,polymer,3);
      for(let j=-1;j<=1;j++)block(1,5,1,hx+j*2.3,hy-30,hz+17,0xc79948);
      if(q2){
        label('QIDI',hx,hy+30,hz+30.4,31,8,slate);
        for(const side of sides)block(11,1,1,hx+side*17,hy-32,hz+30.2,grey);
      }else{
        polygon([[-7,0],[0,12],[7,0],[0,3]],.45,hx,hy+31,hz+30.3,white,false,light);
        label('CREALITY',hx,hy+26,hz+30.6,31,5);
        for(const side of sides){
          block(1,17,7,hx+side*(w+1.5),hy+26,hz+16,pitch);
          for(let j=0;j<7;j++)block(1,2,13,hx+side*(w+1.5),hy+8-4*j,hz+17,coal);
        }
      }
    }else{
      block(se?46:56,72,31,hx,hy,hz+13,se?coal:grey,polymer,6);
      if(q1||se)fan(hx,hy-9,hz+30,17);
      else{
        block(24,29,5,hx,hy-20,hz+30,black,polymer,9);
        block(13,16,3,hx,hy-22,hz+32,slate,polymer,6);
        for(let i=-2;i<=2;i++)block(2.5,18,1,hx+7*i,hy+1,hz+29,coal);
      }
      block(se?45:54,21,3,hx,hy+23,hz+30,slate);
      label(creality?'CREALITY':'QIDI',hx,hy+23,hz+31.8,36,8);
    }

    // Heat block, retaining hex and a tapered brass tip. The housing sits
    // forward of the rail. Bring the two duct mouths down beside the block.
    block(17,14,19,hx,hy-31,hz-5,slate,metal,2);
    rod(5,3,hx,hy-39.5,hz-5,steel,'y',metal,6);
    emit(new T.CylinderGeometry(3.8,.8,4,12).translate(hx,hy-43,hz-5),0xc09956,metal);
    for(const s of sides){
      profile([[-7,-4],[-7,6],[7,6],[7,-5],[4,-9],[-3,-9]].map(([u,v])=>[s*u,v]),
        27,hx+s*17,hy-32,hz-1,0x3b3c41);
      // Fold the lip under the grille while keeping the throat open.
      profile([[-5,-2],[5,-2],[3,-7],[-2,-7]].map(([u,v])=>[s*u,v]),
        .9,hx+s*17,hy-32,hz+13,pitch);
      block(7,.8,1,hx+s*17,hy-40,hz+13,grey,metal);
    }
    root.userData.toolCenter=[hx/1000,hy/1000,(hz+30)/1000];
    if(!k3)hose([[hx,hy+35,hz],[hx-14,bodyTop-32,z],[W*.25,bodyTop-31,mid-40],[W*.3,rail+10,rear+20]],4,black);
    if(se)shield(-W*.229,bodyTop-96,rear+9,68,65);
    else if(plus)for(const j of [-1,0,1])shield(j*105,bodyTop*.538,rear+9,94,89);
    else if(k3){
      shield(-34,331,rear+9,98,95);
      for(let i=0;i<12;i++)block(3,80,1,-93-i*4.5,331,rear+5,pitch);
    }
    else if(creality||five)shield(W*(five?.17:0),bodyTop*.53,rear+9,five?115:89,five?95:78);
    else if(q3){
      shield(81,bodyTop*.5,rear+8,68,79);
      for(const s of sides)block(5,bodyTop-46,6,s*8,bodyTop*.5,rear+7,black);
    }
    else if(legacyX||!q2)fan(-.21*W,bodyTop*.56,rear+4,41);
    else shield(W*.23,bodyTop*.61,rear+9,62,64);
    // Keep the Z support under the platform visible through the open sides.
    if(se){
      rod(6,bodyTop-48,0,bodyTop/2+24,rear+33,steel);
      block(34,28,49,0,bed-13,rear+37,black);
      block(plate*.89,16,48,0,bed-18,mid-plate*.425,coal);
      for(const s of sides)block(21,16,plate*.93,s*plate*.4,bed-18,mid,coal);
    }
    if(!q3&&!plus&&!five&&!q2&&!k3)for(let i=0;i<14;i++)block(3,68,1,W*.13+i*6,bodyTop*.56,rear+.7,pitch);
  }
  // The K2 perimeter turns from the fascia into four longitudinal rails.
  // Keep one radius and tangent line all the way to the rear cap.
  function k2Side(s,span,centerY,centerZ){
    const r=caseRadius,run=bodyTop-foot-2*r,tone=plus?0x9ea1a7:0x898c93;
    const arc=[];
    for(const [radius,reverse] of [[r,false],[r-9,true]]){
      for(let j=0;j<=12;j++){
        const a=(reverse?12-j:j)*pi/24;
        arc.push([radius*Math.cos(a),radius*Math.sin(a)]);
      }
    }
    for(const t of sides){
      polygon(arc.map(([u,v])=>[s*u,t*v]),span,s*(half-r),centerY+t*run/2,centerZ,tone,false,metal,r);
    }
    // A real aperture keeps the smoked panels transparent. The Plus uses
    // an opaque embossed side panel within its narrower return.
    const opening=new T.Shape();
    const a=span/2,b=run/2,w=a-11,h=b-5,fillet=plus?5:11;
    opening.moveTo(-a,-b);opening.lineTo(a,-b);opening.lineTo(a,b);opening.lineTo(-a,b);
    const cut=new T.Path();
    cut.moveTo(w-fillet,-h);cut.lineTo(-w+fillet,-h);cut.quadraticCurveTo(-w,-h,-w,-h+fillet);
    cut.lineTo(-w,h-fillet);cut.quadraticCurveTo(-w,h,-w+fillet,h);
    cut.lineTo(w-fillet,h);cut.quadraticCurveTo(w,h,w,h-fillet);
    cut.lineTo(w,-h+fillet);cut.quadraticCurveTo(w,-h,w-fillet,-h);cut.closePath();
    opening.holes.push(cut);
    const rail=new T.ExtrudeGeometry(opening,{depth:9,bevelEnabled:false,curveSegments:6});
    emit(rail.rotateY(s*pi/2).translate(s*(half-9),centerY,centerZ),tone,metal);
    const side=(inset,d,y,z,height,width,col,mat=polymer,rad=0)=>
      block(d,height,width,s*(half-inset-d/2),centerY+y,centerZ+z,col,mat,rad,'x');
    if(plus){
      side(2.6,3,0,0,run-6,span-18,0x9c9da3,metal,6);
      for(const t of sides){
        const arrow=pts=>polygon(pts.map(([z,y])=>[z*span*t,y*run]),1,s*(half-2.1),centerY,centerZ,0xc3c4c9,true,metal);
        arrow([[0,.202],[.17,-.235],[.042,-.139],[0,-.005]]);
        arrow([[0,-.033],[.034,-.148],[.015,-.137],[0,-.113]]);
      }
    }else{
      side(1.6,3,0,0,2*h,2*w,0x111216,glass,fillet);
      if(pro&&s===-1){
        side(11,16,1,span*.19,175,96,0x34363b,polymer,6);
        fan(-half+29,centerY-5,centerZ+span*.19,39,1);
      }
    }
    for(const t of sides){
      side(4.6,6,0,t*(w-8),2*h-29,16,black);
      side(4.6,6,t*(h-7),0,14,2*w,black);
      side(1.35,.25,0,t*(w-1.1),2*h-23,2,pitch);
      side(1.35,.25,t*(h-1.1),0,2,2*w-23,pitch);
    }
    if(s===1){
      side(.7,.85,h-49,2,28,32,0x35363b,polymer,3);
      for(const t of sides)rod(2,1,half-.5,centerY+h-49,centerZ+2+10*t,silver,'x');
      side(.3,.38,h-49,2,4,12,grey);
      side(.6,.95,h-49,67,7,12,coal,polymer,1);
    }
    block(5,3,span*.75,s*(half-19),bodyTop-20,centerZ,0xe4f4ff,light);
    block(18,run,11,s*(half-20),centerY,centerZ+a-9,coal);
  }
  // Q3D has a high horizontal window. Cut the sheet around the pane so
  // the recessed edge and the chamber remain visible through the opening.
  function q3dSide(sign,span,centerZ){
    const halfSpan=span/2,low=foot+22,high=bodyTop-12;
    const cz=centerZ+span*.036,cy=bodyTop-88;
    const a=span*.34,b=44,corner=12;
    const pane=new T.Path();
    const x=cz-centerZ;
    pane.moveTo(x+a-corner,cy-b);pane.lineTo(x-a+corner,cy-b);
    pane.quadraticCurveTo(x-a,cy-b,x-a,cy-b+corner);
    pane.lineTo(x-a,cy+b-corner);pane.quadraticCurveTo(x-a,cy+b,x-a+corner,cy+b);
    pane.lineTo(x+a-corner,cy+b);pane.quadraticCurveTo(x+a,cy+b,x+a,cy+b-corner);
    pane.lineTo(x+a,cy-b+corner);pane.quadraticCurveTo(x+a,cy-b,x+a-corner,cy-b);
    const panel=new T.Shape();
    panel.moveTo(-halfSpan,low);panel.lineTo(halfSpan,low);
    panel.lineTo(halfSpan,high);panel.lineTo(-halfSpan,high);panel.closePath();
    panel.holes.push(pane);
    const side=new T.ExtrudeGeometry(panel,{depth:7,curveSegments:5,bevelEnabled:false});
    emit(side.translate(0,0,-3.5).rotateY(-pi/2).translate(sign*(half-3.5),0,centerZ),shell);
    const linerHeight=cy-b-low;
    block(3,linerHeight,span-26,sign*(half-9),low+linerHeight/2,centerZ,0x2b292b);
    const inset=sign*(half-9);
    block(3,2*b,2*a,inset,cy,cz,0x22232a,glass,corner,'x');
    for(const t of sides){
      block(4,6,2*a-19,inset,cy+t*(b-2),cz,black);
      block(4,2*b-17,6,inset,cy,cz+t*(a-2),black);
      block(14,high-low,14,sign*(half-15),(high+low)/2,centerZ+t*(halfSpan-9),coal);
    }
    const lip=sign*(half-.56);
    polygon([[-56,0],[-46,12],[46,12],[56,0]],.84,lip,foot+.1,centerZ,0x47484c,true);
    for(let j=-3;j<=3;j++)block(.4,7,4,sign*(half-.2),foot+5,centerZ+10*j,pitch);
  }
  function sidesAndRoof(front){
    const depth=front-rear,mid=(rear+front)/2;
    const h=bodyTop-foot,y=(bodyTop+foot)/2;
    const round=k3?28:q3?1:q1?37:legacyX?20:creality?18:3;
    const highWindow=k==='q2'||five||max;
    const darkWindow=xs;
    const c=k3?white:legacyX?black:plus?silver:shell;
    const wrap=k3?30:q1?42:k2Shell?caseRadius:0;
    block(W-2*wrap,22,depth,0,foot+11,mid,c,polymer,k2Shell?0:round,'y');
    block(W-24,7,depth-34,0,foot+24,mid-10,pitch,polymer,6,'y');
    // Separate rails keep the cover clear of any coplanar backing.
    for(const s of sides){
      if(!wrap)block(30,12,depth,s*(half-15),bodyTop-6,mid,c,polymer,Math.min(round,13),'y');
      block(W-(wrap?2*wrap:60),12,29,0,bodyTop-6,mid+s*(depth-29)/2,c);
      if(k2Shell){
        const ledge=Math.max(32,wrap+4)-wrap;
        block(ledge,12,depth-58,s*(half-wrap-ledge/2),bodyTop-6,mid,c);
        block(9,5,depth-60,s*(half-wrap-ledge-3),bodyTop-6.5,mid,pitch);
      }else block(12,7,depth-40,s*(half-(wrap?wrap:32)),bodyTop-8,mid,k3?white:pitch);
      block(W-60,7,12,0,bodyTop-8,mid+s*(depth-62)/2,k3?white:pitch);
    }
    const rise=xp?46:xs?21:0;
    const coverW=k2Shell?W-2*Math.max(32,wrap+4):W-65,coverD=depth-62;
    if(rise){
      const a=coverD/2;
      const outline=[[-a,-4],[-a,0]];
      for(let j=0;j<=16;j++){
        const u=pi*j/16;
        outline.push([-a*Math.cos(u)*.97,rise*(j===0||j===16?0:Math.sin(u)**.52)]);
      }
      outline.push([a,0],[a,-4]);
      polygon(outline,coverW,0,bodyTop,mid,smoke,true,glass);
      for(const s of sides)block(7,5,coverD, s*(coverW/2+1),bodyTop-3,mid,slate);
    }else if(k3){
      // The open crown frames the rear nozzle rack and four separate cable sockets.
      for(const s of sides){
        block(20,33,depth-51,s*(half-34),bodyTop-19,mid,slate,polymer,7,'y');
        block(W-85,26,12,0,bodyTop-20,mid+s*(depth/2-34),black);
        block(2,4,depth-91,s*(half-43),bodyTop-21,mid,0xd0eaff,light);
      }
      block(262,21,39,0,431,-168,coal,metal,4,'y');
      block(254,89,19,0,456,-192,slate);
      for(const x of [-90,-30,30,90]){
        block(41,48,36,x,438,-148,black,polymer,5);
        block(29,30,12,x,433,-129,silver,metal,3);
        rod(5,13,x,409,-143,0xb9944f);
        rod(7,8,x,466,-148,grey);
        rod(4,7,x,471,-148,white);
        block(31,7,14,x,bodyTop-4,rear+17,coal,polymer,3,'y');
        block(17,3,9,x,bodyTop-1.5,rear+17,black);
      }
      block(17,4,32,half-24,bodyTop-2,mid+58,coal);
    }else{
      block(coverW,4,coverD,0,bodyTop-2,mid,smoke,glass,7,'y');
      for(const t of sides){
        block(6,5,coverD-11,t*(coverW/2-3),bodyTop-4,mid,pitch);
        block(coverW-14,5,7,0,bodyTop-4,mid+t*(coverD/2-4),pitch);
        if(!legacyX){
          block(34,4,16,t*coverW*.319,bodyTop-2,rear+27,slate,metal,2,'y');
          rod(3.7,32,t*coverW*.319,bodyTop-4,rear+33,steel,'x');
        }
      }
    }
    for(const s of sides){
      for(const t of sides){
        const px=s*(half-(wrap?wrap+4:creality?17:13)),pz=mid+t*(depth/2-23);
        rod(3.5,2,px,bodyTop-1,pz,black);
        rod(1.9,1,px,bodyTop-.5,pz,grey,'y',metal,6);
      }
      if(highWindow||five)block(5,3,depth*.79,s*(half-31),bodyTop-1.5,mid,grey,metal);
    }
    if(bodyTop<top&&rise===0){
      const lift=top-bodyTop;
      const handle=q3?.067:.094;
      for(const t of sides)block(W*.035,lift-1,19,t*W*handle,bodyTop+(lift-1)/2,front-72,coal,polymer,1);
      block(W*(q3?.16:.23),2,20,0,top-3,front-72,slate,polymer,1);
      block(W*(q3?.162:.24)+5,3,25,0,top-1.5,front-72,q3?coal:silver,metal,1.4);
    }
    for(const s of sides){
      if(q3){q3dSide(s,depth,mid);continue;}
      if(k2Shell){k2Side(s,depth,y,mid);continue;}
      const x=s*(half-7),frontZ=front-2;
      const plateSide=(p,col,thick=5,inset=1.1)=>polygon(p.map(([a,b])=>[a*depth,b*h]),thick,s*(half-inset-thick/2),foot,mid,col,true);
      if(k3||q1){
        block(7,h-80,12,s*(half-3.5),y,front-5,c);
        block(7,h-80,12,s*(half-3.5),y,rear+5,c);
        const radius=k3?30:42;
        const casing=k3?0xe9e9e7:coal;
        block(11,h-2*radius,depth,s*(half-7.5),y,mid,casing);
        const arc=[];
        for(let j=0;j<=12;j++)arc.push([radius*Math.cos(pi*j/24),radius*Math.sin(pi*j/24)]);
        for(let j=12;j>=0;j--)arc.push([(radius-12)*Math.cos(pi*j/24),(radius-12)*Math.sin(pi*j/24)]);
        for(const t of sides){
          polygon(arc.map(([u,v])=>[s*u,t*v]),depth,s*(half-radius),y+t*(h/2-radius),mid,casing);
          if(s<0)block(12,11,depth,t*(half-radius-6),bodyTop-5.5,mid,casing);
          if(s<0&&t<0)block(W-2*radius,11,depth,0,foot+5.5,mid,casing);
        }
      }else if(!highWindow&&!darkWindow){
        block(17,h-34,depth-round*2,s*(half-12),y+5,mid,c,polymer,7,'x');
        for(const t of sides)block(round+10,h-30,round+13,s*(half-(round+10)/2),y+7,
          mid+t*(depth/2-(round+13)/2),c,polymer,round/2,'y');
      }
      if(highWindow||darkWindow){
        const w=highWindow?depth*(k==='q2'?.59:.64):depth-(xs?87:57),a=highWindow?h*(max?.174:five?.208:.192):h-(xs?107:73);
        const wy=highWindow?bodyTop-h*.245:y,cz=mid+(highWindow?depth*.039:0);
        const edge=xs?white:highWindow?c:0x383b40;
        for(const t of sides){
          const dh=t>0?bodyTop-12-wy-a/2:wy-a/2-foot-22;
          const dz=t>0?front-cz-w/2:cz-w/2-rear;
          block(14.5,dh,depth,s*(half-7.5),wy+t*(dh+a)/2,mid,edge,polymer,Math.min(4,dh/4),'x');
          block(14.5,a,dz,s*(half-7.5),wy,cz+t*(dz+w)/2,edge,polymer,3,'x');
          block(8,9,w,s*(half-7),wy+t*(a-9)/2,cz,black);
          block(8,a-18,9,s*(half-7),wy,cz+t*(w-9)/2,black);
        }
        block(3,a-7,w-7,s*(half-2),wy,cz,0x121b28,glass,highWindow?4:11,'x');
        for(const t of sides){
          block(2,2,w-18,s*(half-1.1),wy+t*(a/2-5),cz,slate,metal);
          block(2,a-16,2,s*(half-1.1),wy,cz+t*(w/2-5),slate,metal);
        }
        if(xs){
          plateSide([[.45,.2],[.29,.314],[.29,.676],[.45,.79]],white,3,0);
          for(let i=0;i<5;i++)rod(2.2,2,s*(half-1),y-30+i*15,mid+depth*.325,blue,'x',light);
        }
        if(highWindow){
          block(1.6,3,w-13,s*(half-1),wy-a/2,cz,black);
          block(2,5,w-12,s*(half-3),wy+a/2-9,cz,0x343944,metal);
          for(const dz of sides)for(const dy of sides){
            rod(2.7,2,s*(half-1),wy+dy*(a/2+6),cz+dz*(w/2+6),grey,'x');
            rod(1.3,1,s*(half-.5),wy+dy*(a/2+6),cz+dz*(w/2+6),pitch,'x',metal,6);
          }
          block(2,10,46,s*(half-1),foot+5,mid,black,polymer,2,'x');
        }else{
          for(const dz of sides)for(const dy of sides){
            rod(2.9,3,s*(half-1.5),wy+dy*(a/2-9),cz+dz*(w/2-11),slate,'x');
          }
        }
      }else if(xm){
        plateSide([[-.45,.96],[.45,.96],[0,.62]],white);
        plateSide([[-.45,.04],[0,.38],[.45,.04]],white);
        for(const t of sides){
          plateSide([[t*.46,.93],[t*.46,.07],[t*.124,.5]],white);
          for(const q of [.22,.78])rod(2.8,2,s*(half-1),foot+h*q,mid+t*.38*depth,grey,'x');
        }
        plateSide([[-.161,.864],[.161,.864],[.101,.805],[-.101,.805]],grey,2,.55);
        plateSide([[-.156,.863],[.156,.863],[.098,.85],[-.098,.85]],slate,2,0);
        for(const t of sides)for(const q of [.09,.91]){
          rod(2.7,2,s*(half-1),foot+h*q,mid+t*.35*depth,grey,'x');
        }
        label('QIDI',s*(half),foot+h*.18,mid,64,23,coal,s);
      }else if(xp){
        for(const t of sides)plateSide([[-.46,.5+t*.465],[.46,.5+t*.465],[.46,.5+t*.23],
          [.31,.5+t*.088],[.08,.5+t*.033],[-.29,.5+t*.085],[-.46,.5+t*.22]],white);
      }else if(q1){
        block(3,h-148,depth-64,s*(half-1.55),foot+h*.439,mid,black,polymer,27,'x');
        block(2,h-154,depth-70,s*(half-1),foot+h*.439,mid,0x373941,polymer,25,'x');
        block(3,14,89,s*(half-1.5),foot+44,mid,black,polymer,6,'x');
      }else if(k3){
        // Recessed side cover and narrow perimeter gasket, within the rolled shell.
        block(3,h-46,depth-22,s*(half-3),y,mid,0x878a90,polymer,22,'x');
        block(2,h-50,depth-26,s*(half-2.35),y,mid,0xc7c8cc,polymer,20,'x');
        block(1,10,114,s*(half-1.1),foot+31,mid-12,0x5b5c62,polymer,4,'x');
        // The standard K3 has two vertically stacked mounts per side.
        // 1/2 are on the printer's left, 3/4 on its right (front view).
        const mounts=root.userData.k3Holders??=[];
        const z=mid+2.5;
        for(const [slot,level] of [393,161].entries()){
          const id=(s<0?1:3)+slot;
          const mount={id,x:s*half,y:level,z};
          mounts.push(mount);
          if(loaded)k3Reel(mount);
          rod(96,1,s*(half-1.5),level,z,0x9ca0a7,'x',polymer,64);
          rod(93,1,s*(half-1.25),level,z,0xbcc0c5,'x',polymer,64);
          rod(80,.6,s*(half-1),level,z,0xd7d8da,'x',polymer,64);
          rod(27,1.4,s*(half-.75),level,z,silver,'x',metal,40);
          rod(21,1.2,s*(half-.6),level,z,slate,'x',metal,40);
          rod(16,1,s*(half-.5),level,z,pitch,'x',polymer,32);
          for(const sign of sides)block(1,9,7,s*(half-.5),level,z+sign*18,black);
          for(const sign of sides)for(const dy of [-12,0,12])
            rod(2.6,1.4,s*(half-.7),level+dy,z+sign*85,grey,'x',metal);
        }
        for(const sign of sides)rod(2.6,1.3,s*(half-.65),275+sign*22,rear+19,coal,'x',metal);
        block(1.5,10,26,s*(half-1.25),bodyTop-49,mid+129,coal,polymer,2,'x');
        block(1,3,19,s*(half-.5),bodyTop-49,mid+129,grey,metal);
      }else{
        block(2.4,h-54,depth-22,s*(half-1.5),y,mid,c,polymer,3,'x');
        if(k==='q2c'){
          for(let i=0;i<6;i++){
            const a=i*pi/3;
            const v=t=>vec(s*(half-1),y+39+31*Math.cos(t),mid+27*Math.sin(t));
            emit(new T.TubeGeometry(new T.LineCurve3(v(a),v(a+pi/3)),1,1,6,false),black);
          }
          label('Q',s*half,y+39,mid,25,28,pitch,s);
          label('QIDI TECH',s*half,y-9,mid,94,20,black,s);
        }
      }
      if(!darkWindow&&!legacyX&&!q1&&!k3){
        if(!highWindow)for(let j=0;j<10;j++)block(1,2.3,35,s*(half-.5),foot+30+j*4.7,rear+53,pitch);
        if(highWindow)for(let j=0;j<7;j++)block(1,10,2,s*(half-.5),foot+18,rear+32+4*j,pitch);
      }
      block(5,3,depth*.75,s*(half-17),bodyTop-18,mid,0xe4f4ff,light);
      block(18,h-24,11,s*(half-14),y,frontZ-7,coal);
    }
  }
  function facade(){
    const topBand=q3?66:k3?96:k2Shell?Math.round(W*.124):creality?52:xm?107:xp?91:xs?68:q1?89:bodyTop*(max?.15:five?.134:.14);
    const sill=q3?21:k3?26:plus?47:k2Shell?20:creality?24:xp?87:xm?78:q1?64:xs?36:bodyTop*.078;
    const stile=q3?36:creality?(k3?38:plus?24:19):xs?30:xm?42:xp?13:q1?52:W*(five?.105:.092);
    const right=q1?118:stile,cx=(stile-right)/2,cy=(foot+bodyTop+sill-topBand)/2;
    const w=W-stile-right,h=bodyTop-foot-sill-topBand;
    const round=q1?42:k3?30:k2Shell?caseRadius:xs?31:legacyX?14:2;
    const inner=q1?32:k3?5:xs?20:xp?23:xm?12:creality&&!plus?12:4;
    const trim=q3?0xd2d1d2:five?0x393f48:k==='q2c'?0x47484d:q1?coal:xm||xp?slate:xs||k3?white:k2Shell?0xc1c2c6:creality?0xb2b4b9:0xb6b7ba;
    const y=(foot+bodyTop)/2,bh=bodyTop-foot,seat=front-(k3?6:k2Shell?16:q1||creality||legacyX?9:18);
    // The mitres on Q3D, Q2, Max4 and Plus5 run forward from the case to the door.
    const raised=q3||k==='q2'||max||five,outerZ=raised?seat+3:front,backZ=raised?front-3:k2Shell?front-4:seat;
    const lipZ=raised||k2Shell?front:backZ;
    // The door sits behind the bevel. A narrow black reveal runs into the
    // metal chassis, independent of the glass, handle and hinge leaves.
    const finish=k3||q1||legacyX?polymer:metal;
    // A rolled outer edge on K2 / K3 and Q1, crisp mitres on the Q series.
    const rolled=creality||q1||xs,lip=k3?15:q1?8:plus?7:k2Shell?10:rolled?6:.8;
    rim(0,y,W,bh,round,k3?front-20:seat-1,0,y,W,bh,round,outerZ-lip,trim,finish,k2Shell?[0,0]:null);
    const steps=k2Shell?8:4;
    for(let j=0;j<steps;j++){
      const profile=t=>{
        const d=lip*(1-Math.cos(t));
        return [0,y,W-2*d,bh-2*d,round-d,outerZ-lip+lip*Math.sin(t)];
      };
      const start=j*pi/(2*steps),end=(j+1)*pi/(2*steps);
      rim(...profile(start),...profile(end),trim,finish,k2Shell?[start,end]:null);
    }
    if(k3){
      // Flat fascia with a small return. The screen is flush with this face.
      rim(0,y,W-2*lip,bh-2*lip,round-lip,front,cx,cy,w+8,h+8,inner+3,front,trim,finish);
      rim(cx,cy,w+8,h+8,inner+3,front,cx,cy,w+6,h+6,inner+2,backZ,grey,finish);
    }else rim(0,y,W-2*lip,bh-2*lip,round-lip,outerZ,cx,cy,w+8,h+8,inner+3,lipZ,trim,finish);
    if(!rolled&&!legacyX){
      for(const sign of sides)for(const d of sides){
        const from=vec(sign*(half-1.5),y+d*(bh/2-1.5),outerZ);
        const to=vec(cx+sign*(w/2+3),cy+d*(h/2+3),lipZ+.55);
        emit(new T.TubeGeometry(new T.LineCurve3(from,to),1,.49,6,false),grey);
      }
    }
    rim(cx,cy,w+(k3?6:8),h+(k3?6:8),inner+(k3?2:3),lipZ,cx,cy,w,h,inner,backZ-6,pitch);
    rim(cx,cy,w,h,inner,backZ-6,cx,cy,w-1,h-1,inner,backZ-19,black);
    for(const s of sides){
      const width=s<0?stile:right;
      block(width-3,bh-2*round,13,s*(half-width/2),y,seat-9,coal);
      block(W-round*2,(s<0?sill:topBand)-1,16,0,s<0?foot+sill/2:bodyTop-topBand/2,seat-9,coal);
    }
    const t=bodyTop-topBand*.49;
    if(!k3&&!k2Shell&&(q1||creality||legacyX)){
      // Dark reveal between the window seals and the wraparound fascia.
      rim(cx,cy,w+8,h+8,inner+3,backZ+.1,cx,cy,w+3,h+3,inner+1,backZ-1,black);
    }
    if(q1){
      block(81,bh-29,15,half-66,y+6,front+5,black,polymer,27);
      label('QIDI',half-66,t,front+13,46,17);
      label('Q1 Pro',half-66,t-22,front+13,54,16);
      lcd(half-66,t-94,front+13,60,77);
      block(52,8,2,half-66,t-161,front+13,pitch,polymer,3);
      for(const z of [-48,25]){
        block(5,bh*.72,7,half-66+z+10,y-18,front+8,slate,metal,2);
      }
      for(const j of [-1,0,1])rod(3.4,2,half-66+j*13,t-146,front+13,j===0?blue:grey,'z',light);
      polygon([[-W*.34,-16],[W*.34,-16],[W*.30,15],[-W*.30,15]],6,-12,foot+19,front,black);
      block(W*.56,3,2,-12,foot+33,front+3,slate);
    }else if(legacyX){
      if(!xs)polygon([[-W*.41,topBand*.46],[W*.41,topBand*.46],[W*.33,-topBand*.39],[-W*.33,-topBand*.39]],4,0,t,front+2,black);
      lcd(xm?-90:xs?25:0,t,front+9,xs?82:124,xs?47:66);
      if(xm||xs)label('QIDI',xm?60:-75,xm?t+13:t,front+5,xm?79:52,xm?29:17,xs?coal:white);
      if(xm){
        label('X-MAX 3',65,t-19,front+5,79,19);
        block(86,1.5,1,64,t-4,front+4.4,blue,light);
        for(const s of sides){
          polygon([[237,86],[273,55],[273,-262],[233,-224]].map(([x,y])=>[s*x,y]),5,0,bodyTop-153,front-6,0x3f4247);
          polygon([[191,-37],[224,-8],[256,-51],[226,-51]].map(([x,y])=>[s*x,y]),6,0,foot+59,front+1,white);
        }
      }
      if(xp){
        for(const sign of sides)block(25,95,15,sign*(half-14),bodyTop-54,front-2,white,polymer,10);
        for(const sign of sides){
          polygon([[.48,0],[.5,0],[.5,1],[.46,1]].map(([x,y])=>[sign*x*(W-3),y*74]),7,0,foot,front-1,white);
          polygon([[83,-14],[164,-14],[185,4],[117,-1]].map(([x,y])=>[sign*x,y]),6,0,t,front+4,pitch);
        }
        polygon([[-202,-21],[202,-21],[178,22],[-178,22]],5,0,foot+30,front,coal);
        label('X-Plus 3',0,foot+34,front+2.7,159,36);
      }
      if(xm)polygon([[-.44*W,-16],[.44*W,-16],[.395*W,16],[-.395*W,16]],5,0,foot+36,front+2,white);
    }else if(creality){
      if(k3){
        label('CREALITY',-128,bodyTop-38,front+.32,87,16,0x939599);
        block(17,12,.6,-79,bodyTop-38,front+.31,0x85898f,light);
        label('K3',-79,bodyTop-38,front+.76,15,12,white);
        lcd(109,bodyTop-49,front-4.9,113,66);
      }
      else{
        const x=half-(plus?118:113);
        label('CREALITY',-half+79,t+4,front+.25,88,14,white);
        if(pro||plus)label(name.toUpperCase(),-half+54,t-11,front+.25,38,8);
        else label('K2',-half+136,t+4,front+.25,19,13);
        block(70,22,16,x,bodyTop-13,front+4,slate,polymer,4);
        for(const t of sides){
          block(18,24,22,x+t*34,bodyTop-17,front+3,black,polymer,4);
          rod(6.6,13,x+t*43,bodyTop-14,front+5,steel,'x');
        }
        lcd(x,top-34,F-15,116,63,.29);
      }
    }else if(q3){
      // The display and model badge share the angle of the upper bevel.
      const slope=(lipZ-outerZ)/(topBand-4-lip),rake=Math.atan(slope);
      const z=lipZ-(t-bodyTop+topBand-4)*slope;
      lcd(92,t,z+5.1,106,59,rake);
      label('QIDI',-137,t,z+.55,51,16,pitch,0,rake);
      block(30,13,1,-100,t,z+.72,0x26262a,polymer,1.5,'z',rake);
      label('Q3D',-100,t,z+1.5,27,11,white,0,rake);
    }else{
      const x=max?-W*.235:0,w=max?133:five?114:111;
      const y=max||five?t:top-36;
      const rake=max||five?Math.atan2(lipZ-outerZ,topBand-4-lip):.083;
      const depthAtScreen=lipZ-(y-bodyTop+topBand-4)*Math.tan(rake);
      const z=max||five?depthAtScreen+4.85:front+1.5;
      block(w-13,47,24,x,y,z-14,coal,polymer,5);
      lcd(x,y,z,w,max?85:68,rake);
      if(max){
        // The nameplate follows the upper bevel rather than floating vertically.
        label('QIDI',W*.19,t,depthAtScreen+.55,58,21,pitch,0,rake);
        block(62,20,1.6,W*.302,t,depthAtScreen+.85,pitch,polymer,2,'z',rake);
        label('MAX4',W*.302,t,depthAtScreen+1.85,54,14,white,0,rake);
      }
      const bracketW=w*.73;
      if(!max&&!five){
        block(bracketW,9,12,x,bodyTop-8,front-8,black,polymer,3);
        for(const sign of sides)rod(4,13,x+sign*bracketW*.43,bodyTop-8,front-4,grey,'x');
      }
    }
    // Continuous recessed EPDM seal set behind the glass.
    rim(cx,cy,w-1,h-1,inner,backZ-3.4,cx,cy,w-2*7,h-2*7,Math.max(3,inner-4),backZ-2.9,0x1a1a1d);
    for(const j of sides){
      const x=cx+w/2-10,y=cy+j*h*.405;
      block(15,22,9,x,y,backZ-6,black,polymer,3);
      rod(3.5,4,x,y,backZ-3,grey,'z');
    }
    const moving=new Map([...batches].map(([key,b])=>[key,b.p.length/3]));
    const face=backZ+1;
    const door={pivot:[(cx-w/2)*.001,0,face*.001],spans:{}};
    const border=q3?15:k3?11:creality?14:q1?13:legacyX?14:9;
    for(const edge of sides){
      const y=cy+edge*(h/2-border*.59);
      block(w-inner*2-8,3,2,cx,y,face+1.9,black,polymer,1);
      for(const side of sides)rod(1.45,1.7,cx+side*(w/2-14),y,face+2.6,grey,'z',metal,6);
    }
    block(w-2,h-2,3,cx,cy,face,k3?0x14131a:smoke,glass,inner);
    rim(cx,cy,w-1,h-1,inner,face+1.8,cx,cy,w-2*border,h-2*border,Math.max(3,inner-4),face+2,pitch);
    for(const u of sides){
      const x=cx-w/2+5,y=cy+u*(q3?h/2-24:k3?h/2-32:h*.323);
      if(k3){
        block(8,53,7,x-2,y,face+4,black,polymer,3);
        block(50,15,5,x+24,cy+u*(h/2-16),face-4,black,polymer,3);
        for(const dx of [17,40]){
          rod(5.4,3,x+dx,cy+u*(h/2-16),face+3.1,coal,'z');
          rod(2,1,x+dx,cy+u*(h/2-16),face+4.5,pitch,'z',metal,6);
        }
      }else{
        block(q3?6:11,q3?44:37,7,x,y,face+4,q3?steel:coal,polymer,3);
        rod(3.4,39,x-4,y,face+5,black);
        for(const j of sides)rod(1.25,1,x+2,y+j*11,face+7.5,steel,'z');
        for(const j of sides)rod(3.5,1.15,x-4,y+j*10,face+5,grey,'y',metal,10);
      }
    }
    const handleX=cx+w/2-(q3?18:q2?23:k3?12:14),handleY=k==='q2'?cy+h*.14:cy;
    rim(cx,cy,w-2*border,h-2*border,Math.max(3,inner-4),face+2.02,cx,cy,w-2*border-2,h-2*border-2,Math.max(2,inner-5),face+2.28,slate,metal);
    // Terminate the grip at the front extent. No extra depth outside the saved footprint.
    if(q2){
      rod(17,F-face-3,handleX,handleY,(F+face-3)/2,black,'z',polymer,32);
      rod(16,2,handleX,handleY,F-3.2,steel,'z',metal,6);
      rod(13,1,handleX,handleY,F-1.77,slate,'z',metal,6);
      for(let j=0;j<6;j++){
        const a=pi*j/3;
        rod(1.1,1.6,handleX+12*Math.sin(a),handleY+12*Math.cos(a),F-1.9,black,'z');
      }
      const emblem=[[0,11],[9,6],[9,-5],[3,-9],[3,2],[-1,4],[-1,-10],[-9,-5],[-9,6],[0,11]];
      for(let i=1;i<emblem.length;i++){
        const end=([u,v])=>vec(handleX+u,handleY+v,F-1.17);
        emit(new T.TubeGeometry(new T.LineCurve3(end(emblem[i-1]),end(emblem[i])),1,1.17,8,false),white,metal);
      }
    }else if(q3){
      for(const dy of [-23,23])block(9,12,4,handleX,cy+dy,face+4,coal,polymer,2);
      block(17,69,3,handleX,cy,F-4.5,slate,polymer,3);
      block(15,67,3,handleX,cy,F-1.5,silver,metal,3);
    }else if(k3){
      block(26,108,9,handleX,cy,face+6,0x111116,polymer,12);
      block(24,105,2,handleX,cy,F-1,0x222225,polymer,11.8);
    }else{
      const len=xm?154:k2Shell?(plus?106:pro?108:99):creality?95:q1?66:five?106:107;
      for(const s of sides)block(11,17,F-face-9,handleX,cy+len*.32*s,(F+face-9)/2,black,polymer,3);
      const pull=creality||max||xm?silver:coal;
      block(19,len,8,handleX,cy,F-5,black,polymer,9);
      block(k2Shell?21:17,len-2,k2Shell?2.5:3,handleX,cy,F-(k2Shell?1.75:1.5),k2Shell?0xd0d1d3:pull,metal,k2Shell?10:8);
      for(const s of sides){
        block(1.2,len-17,2,handleX+s*(k2Shell?9.8:8.3),cy,F-1.3,pull===silver?white:slate,metal);
        block(8,12,1,handleX,cy+s*len*.32,face-1.5,grey,metal,2);
        if(k2Shell)block(.95,len-22,1.1,handleX+s*8.4,cy,F-.55,s===1?0x83858b:white,metal);
      }
      for(const sign of sides)rod(3,4,handleX,cy+len*.32*sign,face-1,grey,'z');
      block(20,len+2,3,handleX,cy,F-10.5,pitch,polymer,9);
    }

    if(q2||five||k==='plus4'||xp){
      const wLabel=xp?56:five?104:89;
      const x=q2||xp?cx:cx+w/2-62;
      const badgeY=cy-h/2+(xp?74:q2?36:25);
      block(wLabel+9,20,1,x,badgeY,face+2,grey,polymer,3);
      block(wLabel+7,18,1,x,badgeY,face+2.55,pitch,polymer,2);
      if(xp)label('QIDI',x,badgeY,face+3.2,wLabel,15);
      else{
        const mark=five?52:40;
        block(mark,16,1,x+(wLabel-mark)/2,badgeY,face+3.1,silver,polymer,2);
        label('QIDI',x-mark/2,badgeY,face+3.3,wLabel-mark-4,16);
        label(name.toUpperCase(),x+(wLabel-mark)/2,badgeY,face+3.76,mark-2,13,pitch);
      }
    }
    for(const [key,b] of batches){
      const start=moving.get(key)??0,end=b.p.length/3;
      if(end>start)door.spans[key]=[start,end];
    }
    root.userData.frontPane=door;
  }
  function smart5(){
    const porcelain=0xe3e2e4,pearl=0xf7f5f5,lining=0x393743;
    // The screen on the brow and the window in the right panel are separate
    // from the door. The product photo shows loose sample spools beside it.
    block(322,20,327,0,16,-4.5,porcelain,polymer,16,'y');
    block(322,18,327,0,375,-4.5,porcelain,polymer,16,'y');
    block(294,3,293,0,385.5,-6,pearl,polymer,9,'y');
    block(306,340,8,0,196,-164,lining);
    block(263,300,6,0,185,-169,coal,polymer,7);
    for(const s of sides){
      for(const z of [-133,131])rod(9,6,s*128,3,z,pitch);
      // Radius continues around the two front pillars.
      block(38,340,38,s*142,196,140,porcelain,polymer,15,'y');
      block(38,340,38,s*142,196,-149,porcelain,polymer,15,'y');
      if(s<0)block(9,340,251,-156.5,196,-4.5,porcelain);
      else{
        block(9,207,251,156.5,129.5,-4.5,porcelain);
        block(9,49,251,156.5,341.5,-4.5,porcelain);
        for(const z of [-115,106])block(9,84,30,156.5,275,z,porcelain);
        for(const z of [-96,87])block(7,84,8,157,275,z,black);
        for(const y of [236,314])block(7,6,176,157,y,-4.5,black);
        block(1,72,178,160.5,275,-4.5,0x666776,glass,6,'x');
        for(let j=-3;j<=3;j++)block(1,2,164,159,275+j*8,-4.5,slate);
      }
      block(9,316,14,s*116,185,-135,coal);
      rod(4,304,s*104,178,-129,steel);
      block(8,3,218,s*134,361,1,0xf6f1ff,light);
      // Rear slides and a cantilever under the removable platform.
      block(24,28,24,s*104,86,-129,lining,polymer,3);
      rod(9,4,s*104,102,-129,grey);
      block(17,13,218,s*96,78,-24,lining);
      block(19,56,24,s*135,286,19,lining,polymer,3);
      block(12,14,238,s*135,311,0,lining,metal);
      for(const y of [262,311]){
        rod(8,20,s*22,y,19,slate,'x');
        rod(8,3,s*32,y,19,silver,'x');
      }
    }
    block(256,42,26,0,345,146,porcelain);
    block(272,3,284,0,28,-11,pitch);
    block(210,22,215,0,95,0,porcelain,polymer,5,'y');
    block(187,2,187,0,107,8,0x7262b1,metal,6,'y');
    printSurface(0,108,8,187,0,284,61,'line');
    block(70,4,12,0,106,107,steel,metal,2);
    label('MAKEBUDDY     SMART 5',0,91,107.6,124,7,coal);
    for(const y of [262,311])rod(4,286,0,y,19,steel,'x');
    block(46,84,53,0,284,48,pearl,polymer,6);
    block(37,40,11,0,279,77,pitch,polymer,18);
    fan(0,279,84,15);
    label('QIDI',0,313,75,24,8,black);
    block(21,11,16,0,237,52,black);
    for(const s of sides){
      block(10,19,25,s*15,246,62,slate,polymer,3);
      for(let n=0;n<3;n++)block(8,1.7,1,s*15,242+n*4,75,pitch);
      rod(2,1,s*16,304,75,grey,'z');
      block(7,1,1,s*15,237,75,grey,metal);
    }
    rod(5,3,0,231,52,steel,'y',metal,6);
    emit(new T.CylinderGeometry(3.5,.7,4,12).translate(0,227.5,52),0xb39461,metal);
    root.userData.toolCenter=[0,.279,.084];
    block(64,19,28,0,382,143,white,polymer,6,'x');
    const angle=.21;
    lcd(0,H-28*Math.cos(angle)-2*Math.sin(angle),155,106,54,angle);
    const moving=new Map([...batches].map(([key,b])=>[key,b.p.length/3]));
    const door={pivot:[-.12,0,.16],spans:{}};
    block(244,302,4,0,175,159,0x747281,glass,6);
    rim(0,175,244,302,6,161.2,0,192,231,254,4,161.2,black);
    for(const y of [75,175,275]){
      block(13,43,6,-119,y,162,steel,metal,3);
      rod(3,41,-124,y,166,grey);
    }
    block(9,75,11,124,187,166.5,coal,polymer,4);
    block(2,65,8,128,187,167,grey);
    label('QIDI  Smart5',0,44,161.5,106,15);
    for(const [key,b] of batches){
      const start=moving.get(key)??0,end=b.p.length/3;
      if(end>start)door.spans[key]=[start,end];
    }
    root.userData.frontPane=door;
  }

  function openFrame(){
    const y=(bodyTop+foot)/2,h=bodyTop-foot;
    for(const s of sides){
      for(const t of sides){
        const z=mid+t*(depth/2-12);
        block(25,h,24,s*(half-12.5),y,z,coal,metal,4,'y');
        block(4,h-18,4,s*(half-11),y,z+10.5,pitch);
      }
      for(const yy of [foot+23,bodyTop-15,bodyTop-179]){
        block(19,29,depth-14,s*(half-12),yy,mid,black,metal);
        block(2,4,depth-24,s*(half-2),yy+6,mid,slate);
        for(const t of sides)rod(2,2,s*(half-1),yy,mid+t*(depth/2-22),grey,'x');
      }
      for(const t of sides){
        const y=t>0?bodyTop:foot;
        polygon([[0,0],[57*s,0],[0,-55*t]],8,s*(half-6),y,mid-s*(depth/2-6),slate,true);
      }
      for(const z of [rear+22,front-22]){
        block(3,h-50,4,s*(half-2),y,z,black);
        for(let i=0;i<4;i++)rod(2,2,s*(half-1),foot+45+i*(h-95)/3,z,grey,'x');
      }
      for(const yy of [foot+19,bodyTop-18])rod(2,2,s*(half-12),yy,front-1,steel,'z');
    }
    block(W-36,48,depth,0,foot+24,mid,coal,polymer,8);
    block(W-24,29,24,0,bodyTop-14.5,front-12,slate,polymer,3);
    label('CREALITY',0,bodyTop-13,front+.4,90,15);
    // Exposed frame slides and pulley blocks on the SE.
    for(const t of sides){
      block(39,43,49,t*(half-44),bodyTop-59,front-37,slate,polymer,5);
      block(37,16,43,t*(half-44),bodyTop-83,front-37,coal);
      polygon([[-5,-3],[5,-3],[0,6]],2,t*(half-44),bodyTop-62,front-11,0xd4ae4a);
      rod(9,27,t*(half-47),bodyTop-34,front-55,steel);
      block(12,13,depth-56,t*(half-29),bodyTop-37,mid,slate,metal);
      block(5,6,depth-62,t*(half-38),bodyTop-37,mid,pitch);
      block(16,28,18,t*(half-9),foot+10,front-11,black,polymer,4);
    }

    block(97,43,29,half-81,foot+29,front+11,coal,polymer,4);
    lcd(half-81,foot+32,F-27.5*Math.sin(.25)-5*Math.cos(.25),109,55,.25);
    block(20,8,1,-109,foot+29,front+.3,pitch);
    block(8,3,1,-109,foot+29,front+1,silver);
    // The corners have distinct chamfered gussets on the front as well.
    for(const s of sides){
      polygon([[0,0],[s*43,0],[0,43]],5,-s*(half-13),foot+45,front-4,coal);
      polygon([[0,0],[s*35,0],[0,-34]],5,-s*(half-13),bodyTop-26,front-4,coal);
      for(const dy of [foot+51,bodyTop-34])rod(2.4,6,-s*(half-20),dy,front-3,grey,'z',metal,6);
    }
    if(!multi)return;
    // Right carrier and the two mounting rails connect the four seats
    // to the open frame. External spools are outside the case envelope.
    for(const t of sides){
      const z=mid+t*76;
      block(15,206,24,half-12,bodyTop-125,z,slate,metal,3,'x');
      block(5,187,12,half-6,bodyTop-128,z,black,metal);
      for(const y of [bodyTop-37,bodyTop-179])rod(3.5,6,half-5,y,z,steel,'x',metal,6);
    }
    block(82,19,57,half-45,bodyTop-8,91,black,polymer,5);
    block(61,68,43,half-40,bodyTop+35,91,white,polymer,6);
    block(54,59,5,half-40,bodyTop+36,113,silver,polymer,6);
    block(49,54,3,half-40,bodyTop+36,115,white,polymer,6);
    block(58,6,41,half-40,bodyTop+70,91,coal,polymer,2,'y');
    block(19,4,9,half-40,bodyTop+39,113,grey,polymer,1);
    for(const t of sides){
      for(let j=0;j<5;j++)block(2,2,25,half-40+t*30.2,bodyTop+23+5*j,91,slate);
      for(const d of sides)rod(1.7,2,half-40+t*19,bodyTop+36+21*d,117,grey,'z');
    }
    block(36,23,40,0,bodyTop-29.5,66,coal,polymer,4);
    const colors=[0x59b858,0xf58140,0x4773c6,0xfad054];
    for(let j=0;j<4;j++){
      const z=78+9*j,feedX=-12+j*8;
      rod(3.8,10,half-41,bodyTop+73,z,colors[j]);
      // Arcs with horizontal tangents at the crown keep the tube
      // bundle inside the nominal 4C height. External reels are optional.
      const y=H-2.3-6*j;
      rod(3.6,7,feedX,bodyTop-15,62,steel);
      const arcs=[new T.CubicBezierCurve3(vec(half-41,bodyTop+77,z),vec(half-41,y,z),vec(104,y,z),vec(74,y,z)),
        new T.CubicBezierCurve3(vec(74,y,z),vec(29,y,z),vec(feedX,y,62),vec(feedX,bodyTop-15,62))];
      for(const arc of arcs)emit(new T.TubeGeometry(arc,18,2.3,8,false),j===0?white:steel);
      const sy=bodyTop-67-147*(j%2),sz=mid+(j<2?1:-1)*76;
      block(17,48,49,half-11,sy,sz,black,polymer,9,'x');
      rod(18,6,half-3.7,sy,sz,slate,'x',metal,28);
      rod(10,5,half-2.5,sy,sz,black,'x');
      rod(4,4,half-2,sy,sz,steel,'x',metal,6);
      for(const t of sides)rod(2,4,half-2,sy+17*t,sz+17,grey,'x');
    }
  }
  // Closed QIDI BOX. The opaque case rises to the rear hinge. Its lid has
  // planar returns and a front slider. The four spools illustrate capacity.
  // https://wiki.qidi3d.com/en/QIDIBOX/basic-function
  function cfs(){
    // Closed CFS. Raised plinth leaves the printer's lid handle in place.
    const ash=0x77797f,trim=0x393b40,tint=0x535968;
    for(const s of sides){
      for(const z of [-101,101]){
        block(48,5,29,s*123,2.5,z,black,polymer,6,'y');
        block(54,12,34,s*123,11,z,trim,polymer,7,'y');
      }
      block(13,79,245,s*176,81.5,-1.5,ash,polymer,6);
      block(7,3,291,s*179,122,-1,black,polymer,1);
      block(6,23,39,s*185.5,107,108,slate,metal,5,'x');
      rod(6,2,s*188.5,109,115,silver,'x');
      rod(3.1,2.2,s*188.3,109,115,black,'x',polymer,6);
      for(const z of [-119,77])rod(2.5,1,s*182.6,100,z,steel,'x');
    }
    // Continuous rolled shoulders under the tray, and a deep front recess.
    block(315,17,245,0,25.5,-1.5,ash,polymer,8);
    for(const s of sides){
      const arc=[];
      for(let j=0;j<=12;j++){
        const a=j*pi/24;
        arc.push([s*(157.5+25*Math.sin(a)),42-25*Math.cos(a)]);
      }
      polygon([...arc,[s*157.5,42]],245,0,0,-1.5,ash);
    }
    block(365,104,22,0,69,-134.5,ash,polymer,23);
    block(365,104,17,0,69,129.5,trim,polymer,23);
    rim(0,69,365,104,23,138,0,69,365,104,23,151,ash);
    rim(0,69,365,104,23,151,0,69,361,100,21,153,steel,metal);
    rim(0,69,361,100,21,153,0,69,335,78,10,153,ash);
    rim(0,69,335,78,10,153,0,62,305,56,9,138.1,black);
    block(59,28,2,0,62,139,pitch,polymer,2);
    emit(new T.PlaneGeometry(53,25).translate(0,62,140.15),0xffffff,light,[486,0,244]);
    block(256,18,16,0,111,147.4,black,polymer,6);
    block(246,17,2,0,111,155.6,0x60646b,metal,5);
    for(const x of [-78,-26,26,78])rod(1.38,1,x,111,156.5,0xbfffe3,'z',light);
    // Four independent paths, spools and feeder tabs under the hood.
    for(let i=0;i<4;i++){
      const x=(i-1.5)*81,y=149,z=-7;
      const color=[0x8df447,0xffcf32,0xe2e7f1,0xff842e][i];
      const ring=(points,c,finish)=>emit(new T.LatheGeometry(points.map(([r,u])=>new T.Vector2(r,u)),40)
        .rotateZ(-pi/2).translate(x,y,z),c,finish);
      const layers=[[28,-32],[90,-32]];
      for(let j=0;j<22;j++)layers.push([91,-31+j*2.9],[90,-29.65+j*2.9]);
      ring([...layers,[90,32],[28,32],[28,-32]],color,polymer);
      for(const s of sides){
        const a=s*34;
        ring([[33,a-2],[99,a-2],[100,a-1],[100,a+1],[99,a+2],[33,a+2],[33,a-2]],steel,glass);
        ring([[26,a-2],[33,a-2],[33,a+2],[26,a+2],[26,a-2]],slate,polymer);
        rod(7,68,x,50,z+s*46,black,'x',polymer);
      }
      block(69,30,21,x,106,109,coal,polymer,4);
      block(12,22,9,x,132,111,slate,polymer,2);
      block(14,4,11,x,144,111,black,polymer,1.5);
      rod(2.6,1,x,144,116.5,steel,'z');
      for(let j=0;j<4;j++)block(2,33,1.5,x+16+j*5,74,-146,black,polymer,1);
      rod(7.5,7,x,71,-149,black,'z',polymer);
      rod(5,5,x,71,-154.5,steel,'z');
      rod(2.6,1,x,71,-156.47,pitch,'z',polymer);
    }
    // The smoke cover runs from the near-vertical nose over the reels
    // into a flat crown. The two end returns follow that same profile.
    const lid=lidSections(root,batches,122,-142);
    for(const s of sides)rod(7,48,s*117,122,-142,trim,'x',polymer);
    lid(()=>{
      const curve=[[145,121],[143,157]];
      for(let i=1;i<=24;i++){
        const a=i*pi/48;
        curve.push([14+129*Math.cos(a),157+119*Math.sin(a)]);
      }
      curve.push([-105,276]);
      for(let i=1;i<=10;i++){
        const a=i*pi/20;
        curve.push([-105-34*Math.sin(a),242+34*Math.cos(a)]);
      }
      curve.push([-144,121]);
      const p=[],idx=[];
      curve.forEach(([z,y],j)=>{
        for(const s of sides)p.push(s*172,y,z);
        const b=2*j;
        if(j)idx.push(b-2,b-1,b,b-1,b+1,b);
      });
      const hood=new T.BufferGeometry();
      hood.setAttribute('position',new T.Float32BufferAttribute(p,3));
      hood.setIndex(idx);hood.computeVertexNormals();emit(hood,tint,glass);
      for(const s of sides){
        const pane=new T.ShapeGeometry(new T.Shape(curve.map(([z,y])=>new T.Vector2(-s*z,y))));
        emit(pane.rotateY(s*pi/2).translate(s*172,0,0),tint,glass);
        const edge=new T.CurvePath();
        for(let i=1;i<curve.length;i++){
          const at=j=>vec(s*171,curve[j][1]-1.5,curve[j][0]);
          edge.add(new T.LineCurve3(at(i-1),at(i)));
        }
        emit(new T.TubeGeometry(edge,64,1.5,6),slate,metal);
      }
      block(331,4,44,0,273,-77,slate,metal,4,'y');
      block(349,3,10,0,121,141,trim,polymer);
      label('CREALITY  CFS',0,150,144.4,104,14,white,0,.055);
    });
    root.userData.rollCenter=[0,.149,-.007];
  }
  function box(){
    const satin=0xc9c9cc,trim=0x454650,clear=0x323342;
    const outline=[[-148,5],[150,5],[150,74],[141,85],[141,97],[-148,207]];
    for(const side of sides){
      for(const z of [-117,117])rod(10,5,side*142,2.5,z,black);
      polygon(outline,5,side*(half-2.5),0,0,satin,true);
      block(14,126,9,side*165,84,-134,grey,polymer,2);
    }
    polygon([[133,5],[150,5],[150,74],[141,85],[141,97],[133,97]],W-10,0,0,0,satin,true);
    block(W-10,15,272,0,12.5,-3,coal,polymer);
    block(W-10,201,8,0,105.5,-144,satin,polymer);
    label('QIDI',-142,55,150,31,12,black);
    block(21,11,.6,-115,55,149.56,black,polymer,2);
    label('BOX',-115,55,150,19,10);
    // A fine return along each fold keeps the transparent edges readable.
    const lid=lidSections(root,batches,209,-145);
    lid(()=>{
      const folds=[[141,98],[141,183],[-42,234],[-127,234],[-143,211],[-143,207]];
      for(let j=1;j<folds.length;j++){
        const [z0,y0]=folds[j-1],[z1,y1]=folds[j],h=Math.hypot(y1-y0,z1-z0);
        const plane=new T.PlaneGeometry(350,h).rotateX(Math.atan2(z1-z0,y1-y0));
        emit(plane.translate(0,(y0+y1)/2,(z0+z1)/2),clear,glass);
        for(const s of sides){
          const x=s*174.25;
          emit(new T.TubeGeometry(new T.LineCurve3(vec(x,y0-.73,z0),vec(x,y1-.73,z1)),1,.72,6),trim);
        }
        if(j!==3)rod(.8,349,0,y1-.9,z1,trim,'x',polymer);
      }
      for(const s of sides){
        const pane=new T.ShapeGeometry(new T.Shape(folds.map(([z,y])=>new T.Vector2(-s*z,y))));
        emit(pane.rotateY(s*pi/2).translate(s*175,0,0),clear,glass);
      }
    });
    for(const s of sides){
      const seam=new T.LineCurve3(vec(s*175,97,141),vec(s*175,207,-145));
      emit(new T.TubeGeometry(seam,1,1.5,8),coal);
      rod(4.3,32,s*143,209,-145,grey,'x',polymer);
      rod(2.8,28,s*143,209,-145,slate,'x');
    }
    block(350,12,20,0,92,130,coal,polymer,2);
    block(350,2,11,0,98,136,trim,metal);
    block(46,19,5,0,93,144,trim,polymer,4);
    block(43,16,3.5,0,93,148,0xd6d7db,metal,3);
    for(let i=0;i<8;i++)block(.65,12,.45,5+i*1.8,93,149.77,grey,metal);
    for(let j=0;j<4;j++){
      const x=(j-1.5)*82,y=122,z=-17;
      const color=[0xf4f5fd,0x2646bd,0xffd42b,0xd62821][j];
      // The winding and the two flanges share the same axis.
      rod(90,62,x,y,z,color,'x',polymer,48);
      for(let i=0;i<22;i++)rod(90.45,.75,x-29+i*2.76,y,z,color,'x',metal,36);
      for(const s of sides){
        const edge=x+s*33;
        rod(98,3.4,edge,y,z,black,'x',polymer,56);
        rod(31,2,edge+2*s,y,z,slate,'x',polymer,32);
        rod(25,1,edge+3*s,y,z,pitch,'x',polymer,28);
        if(Math.sign(x)===s&&Math.abs(x)>100){
          label('QIDI',edge+s*1.8,y+63,z,40,13,grey,s);
          for(let n=0;n<22;n++){
            const a=2*pi*n/22;
            rod(2.7,.32,edge+s*1.79,y+92*Math.sin(a),z+92*Math.cos(a),slate,'x',polymer,8);
          }
        }
      }
      for(const t of [-1,1])rod(7,67,x,29,z+t*50,slate,'x',metal);
      block(66,18,28,x,88,109,black,polymer,3);
      block(24,8,13,x,100,111,coal,polymer,2);
      rod(3,1.3,x,104,111,pitch);
      rod(1.5,1.4,x,104,111,0xb5e4ff,'y',light);
    }
    // Looking at the back, signal ports are on the left, power on the right.
    for(const x of [-114,-41,49,111]){
      block(14,11,1.8,x,11,R+1.1,slate);
      rod(5,1.9,x,18,R+1,coal,'z',polymer);
      rod(2.8,1,x,18,R+.5,pitch,'z');
    }
    for(const y of [23,45]){
      block(y===45?16:10,8,2,141,y,R+1,black);
      for(const t of sides)block(2,4,.4,141+2.2*t,y,R+.2,steel,metal);
    }
    block(33,52,1,-151,34,R+1.5,slate,polymer,2);
    block(20,14,2,-151,46,R+1,black,polymer,2);
    block(12,11,2,-151,46,R+1,0x382024);
    block(22,19,2,-151,21,R+1,pitch,polymer,4);
    for(const y of [70,98]){
      rod(10,1.4,-103,y,R+1.3,coal,'z');
      rod(7,1.2,-103,y,R+.6,black,'z');
    }
    block(4,20,2,-103,84,R+1,coal);
    for(const x of [-151,-80,24,140])rod(2.4,1.3,x,199,R+1.5,grey,'z');
    root.userData.rollCenter=[0,.122,-.017];
  }
  // Tabletop Polar Cooler. Model the openings in the front guard and
  // perforated left cheek so that the recess casts a shadow at grazing angles.
  function polarCooler(){
    const satin=0xbdbeba,edge=0xa7aaa9,cx=-61,cy=147;
    function sheet(w,h){
      return new T.Shape([[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]].map(v=>new T.Vector2(...v)));
    }
    const frontPanel=sheet(224,185);
    for(const [a,b] of [[5.5,13.5],[17,23.5],[27,35]]){
      for(let j=0;j<4;j++){
        const lo=j*pi/2,hi=lo+pi/2,hole=new T.Path();
        for(const [r,rev] of [[a,false],[b,true]]){
          const space=Math.asin(2.45/r);
          for(let n=0;n<=12;n++){
            const t=lo+space+(hi-lo-2*space)*(rev?12-n:n)/12;
            // Keep aligned spoke edges collinear through the float32 triangulation.
            const x=Math.fround(cx+r*Math.cos(t)),y=Math.fround(cy-106.5+r*Math.sin(t));
            if(!rev&&!n)hole.moveTo(x,y);else hole.lineTo(x,y);
          }
        }
        hole.closePath();
        frontPanel.holes.push(hole);
      }
    }
    const press=shape=>new T.ExtrudeGeometry(shape,{depth:1.5,bevelEnabled:false});
    emit(press(frontPanel).translate(0,106.5,44.35),satin,metal);
    block(220,182,68,0,106,-10,0x17191b,polymer);
    rod(39,2,cx,cy,36,pitch,'z',polymer,40);
    for(let j=0;j<7;j++){
      const a=2*pi*j/7;
      polygon([[8,-3],[19,-12],[30,-15],[35,-5],[28,1],[10,3]].map(([u,v])=>
        [u*Math.cos(a)-v*Math.sin(a),v*Math.cos(a)+u*Math.sin(a)]),1.3,cx,cy,40,coal);
    }
    rod(11,5,cx,cy,39,black,'z',polymer,28);
    label('Polar Cooler',49,160,F,99,16,0x17191a);
    label('QIDI',56,141,F,33,13,black);
    const hex=r=>Array.from({length:6},(_,j)=>new T.Vector2(r*Math.sin(pi*j/3),r*Math.cos(pi*j/3)));
    const badge=new T.Shape(hex(7.5));
    badge.holes.push(new T.Path(hex(5.4)));
    emit(new T.ShapeGeometry(badge).translate(28,141,45.98),black,light);
    // Two folded returns meet the recessed edge panels.
    for(const side of sides)for(const z of [-40,40]){
      block(5,185,12,side*114.5,106.5,z,edge,metal);
    }
    const cheek=sheet(68,185);
    for(let j=0;j<17;j++)for(let i=0;i<(j%2?8:9);i++){
      const hole=new T.Path(),z=(i-(j%2?3.5:4))*6.55,y=cy-106.5+(j-8)*5.45;
      for(let k=0;k<10;k++){
        const t=k*pi/5,x=Math.fround(z+2.24*Math.cos(t)),v=Math.fround(y+2.24*Math.sin(t));
        if(!k)hole.moveTo(x,v);else hole.lineTo(x,v);
      }
      hole.closePath();cheek.holes.push(hole);
    }
    emit(press(cheek).rotateY(-pi/2).translate(-115.5,106.5,0),satin,metal);
    block(1.5,185,68,116.25,106.5,0,satin,metal);
    block(1,71,55,-116.46,58,0,coal);
    label('QIDI',-117,86,-12,22,9,white,-1);
    for(let i=0;i<11;i++){
      const w=[47,41,43,38][i%4];
      block(.28,1.1,w,-116.86,77-i*4.4,w/2-23,grey,metal);
    }
    block(224,185,1.5,0,106.5,-45.25,satin,metal);
    block(234,3,92,0,200.5,0,edge,metal,3,'y');
    block(234,8,92,0,10,0,edge,metal,3,'y');
    block(228,1.4,85,0,5.6,0,black,polymer,2,'y');
    for(const x of [-105,105])for(const z of [-35,35]){
      rod(10,5,x,2.5,z,black,'y',polymer,20);
      rod(6,.8,x,.52,z,slate,'y');
    }
    // Unconnected outlet, isolator and the two hose barbs.
    for(const [radius,y,h,col] of [[8,203,2,coal],[5,205,2,slate],[3.4,209.5,7,black],[4,208,1,coal],[3.7,211,1,coal],[3,213.5,1,pitch]])
      rod(radius,h,99,y,3,col,'y',polymer);
  }
  // Freestanding printers with right-hand reels. The chassis is offset within
  // the overall layout footprint, including the reel hubs and tubing above it.
  function sideFeedMachine(){
    const ad=k==='ad5x',cc=spec.family==='elegoo',combo=k==='centauri-carbon-2-combo';
    const hood=k==='creator-5-pro',creator=!cc&&!ad,closed=cc||hood;
    const width=cc?398:ad?363:hood?442:436,roof=cc?(combo?481:474):ad?413:463;
    const back=R+6,nose=cc?F-38:ad?F-39:F-21;
    const l=-half,r=l+width,c=(l+r)/2,z=(nose+back)/2,d=nose-back;
    const graphite=0x383940,skin=cc?(combo?0x797b7d:0x525358):ad?0x696a70:0xbfc0c1;
    const cap=cc?0x48494d:skin,frame=cc?0x222328:hood?0x45464d:skin;
    const shoe=ad?7:11,base=cc?67:ad?42:44,bar=cc?47:ad?36:54,post=cc?25:ad?33:37;
    const caseH=roof-shoe,bay=roof-bar-base,center=base+bay/2,opening=width-post*2;
    const toolX=c+(ad?0:cc?74:90),toolY=roof-bar-39;
    const screw=(x,y,face)=>{rod(2.3,.9,x,y,face,black,'z');rod(1.1,1,x,y,face,grey,'z');};
    for(const x of [l+22,r-22])for(const f of [back+21,nose-21]){
      rod(13,shoe,x,shoe/2,f,pitch,'y',polymer,20);
      rod(14,3,x,shoe-1.5,f,graphite,'y');
    }
    // Folded front rails, a recessed build chamber and two return panels.
    block(width-6,base-shoe-4,d-8,c,(base+shoe)/2,z,coal,metal,6,'y');
    block(width-6,caseH-3,7,c,shoe+caseH/2,back+3.5,graphite,metal,4);
    for(const s of sides){
      const edge=s===1?r:l,x=edge-s*post/2;
      block(post,caseH,31,x,shoe+caseH/2,nose-15.5,skin,metal,cc?6:3,'y');
      block(post-3,caseH-9,23,x,shoe+caseH/2,back+12,coal,metal,3,'y');
      block(6,caseH-8,12,edge-s*(post-2),shoe+caseH/2,nose-23,black,metal);
      for(const sign of sides){
        const y=sign===1?roof-13:base-10;
        block(14,19,d-36,edge-s*13,y,z-3,frame,metal);
      }
      if(closed||s===1){
        block(5,caseH-1,d-27,edge-s*3,shoe+caseH/2,z-12,cc?cap:hood?graphite:slate,metal,3,'x');
        for(const y of [base+6,roof-45])block(.7,1.3,d-45,edge-s*.48,y,z-11,pitch);
        for(let i=0;i<12;i++)block(.8,2.1,57,edge-s*.45,base+28+i*5,back+63,black);
      }
      for(const y of [base+25,roof-63]){
        screw(x,y,nose-.8);
        if(ad)for(let i=1;i<=4;i++)rod(1.7,1,x+s*8,y-17+6*i,nose-.3,black,'z');
      }
    }
    block(opening+7,base-shoe,26,c,(base+shoe)/2,nose-14,skin,metal,2);
    block(opening+7,bar,26,c,roof-bar/2,nose-14,skin,metal,2);
    block(opening-4,1,d-42,c,base-1,z-5,black);
    // Machined edges and narrow returns around the extrusion channels.
    for(const sign of sides){
      const edge=c+sign*opening/2;
      block(2,bay,3,edge+sign*1.5,center,nose-2,cc?slate:grey,metal);
      block(3,bay,5,edge+sign*1.6,center,nose-25,pitch);
      block(opening-6,1.4,2,c,center+sign*(bay+2)/2,nose-1.5,cc?slate:steel,metal);
      if(ad){
        for(const dy of [-136,-92,-45,27,62,108,149]){
          const y=center+dy;
          rod(3.3,.6,edge+sign*9,y,nose-.27,slate,'z');
          rod(1.8,.75,edge+sign*9,y,nose-.25,pitch,'z',polymer,6);
        }
        block(1.8,bay-15,1.2,edge+sign*(post-4),center,nose-.54,steel,metal);
      }
      if(creator){
        block(1.4,bay-4,2,edge+sign*(post-4),center,nose-1,grey,metal);
        block(14,bay-40,1,edge+sign*post/2,center,nose-2,skin,metal);
      }
      if(cc){
        const y=roof-47;
        block(1,7,90,c+sign*(width/2-.55),y,z,cap,metal);
        for(const dz of [-1,1])rod(2.2,1,c+sign*(width/2-.5),y,z+dz*(d/2-39),black,'x',polymer,8);
      }
    }
    if(!closed){
      block(opening+2,13,13,c,roof-bar+2,nose-24,graphite);
      for(let i=0;i<6;i++)block(35,1,3,c+i*40-100,base-7,nose-2,grey);
    }
    const bed=base+41;
    block(plate+8,19,plate+8,c,bed-11,z,graphite,metal,6,'y');
    const a=plate/2+2.5,g=a*.54;
    block(plate+4,2.1,plate+4,c,bed-.45,z,coal,metal,4,'y');
    const grip=cc?[[g+12,a],[g,a+11],[-g,a+11],[-g-12,a]]:
      [[g-4,a],[g-4,a+6],[g,a+6],[g,a+14],[g-2,a+16],
        [-g+2,a+16],[-g,a+14],[-g,a+6],[-g+4,a+6],[-g+4,a]];
    const backEdge=cc?[[-24,-a],[-19,-a-6],[19,-a-6],[24,-a]]:[];
    profile([[-a,-a+4],[-a+4,-a],...backEdge,[a-4,-a],[a,-a+4],[a,a-4],
      [a-4,a],...grip,[-a+4,a],[-a,a-4]],.9,c,bed+1.05,z,cc?0x35363a:0x977b47,true);
    if(!cc)block(g*2,4,11,c,bed-.3,z+a+11,ad?white:steel,polymer,1.8,'y');
    printSurface(c,bed+1.5,z,plate+5,toolX,toolY,z+52,cc?'line':'bars');
    const stripe=cc?0x37343a:0x413b38;
    for(const s of sides){
      block(plate-36,.38,7,c,bed+1.68,z+s*(plate/2-2),stripe);
      block(3,.38,plate-27,c+s*(plate/2-2),bed+1.68,z,stripe);
    }
    label(cc?'ELEGOO':'FLASHFORGE',c-plate*.29,bed+2.03,z+plate/2-2,cc?33:47,5,white,0,pi/2);
    for(let j=0;j<5;j++)block(2,.25,4,c+plate*.34-j*4,bed+1.98,z+plate/2-2,0xbba473,metal);

    // Stepped build-plate edge with a brushed metal carrier and locating tabs.
    block(plate+3,11,4,c,bed-8,z+plate/2+5,creator?silver:slate,metal,2);
    block(plate-5,1.5,1,c,bed-12,z+plate/2+7,black);
    for(const s of sides){
      const x=c+s*(plate/2-16);
      rod(2.8,1,x,bed-8,z+plate/2+7,coal,'z',metal,8);
      block(8,23,29,x,bed-10,z-plate/2+8,black,polymer,2);
    }
    if(creator)label('CREATOR 5',c-35,bed-8,z+plate/2+7.3,37,5,coal);
    for(const dx of [-1,1]){
      block(24,23,32,c+dx*plate*.47,roof-bar-4,back+21,coal,metal,3);
      block(22,9,31,c+dx*plate*.47,base+4,back+21,slate);
      rod(5,bay,c+dx*plate*.47,center,back+30,silver,'y');
      block(12,16,d-45,c+dx*(width/2-26),toolY,z,steel,metal);
      block(16,bay,12,c+dx*58,center,back+14,black);
      // Tie the platform into the rear guides and the crossbeam into the
      // two side runners. These are stationary parts of the chassis.
      const lift=c+dx*plate*.47,slide=c+dx*(width/2-26);
      block(26,34,27,lift,bed-11,back+30,coal,polymer,3);
      for(const sign of sides)rod(10,4,lift,bed-11+sign*19,back+30,grey);
      block(19,13,d/2-30,lift,bed-25,(back+30+z)/2,slate,metal);
      block(29,33,53,slide,toolY,z+12,coal,polymer,4);
      block(21,22,4,slide,toolY,z+40,graphite,metal,2);
      rod(4,3,slide,toolY,z+43,silver,'z');
      block(6,2,d-54,slide,toolY+9,z,pitch);
      if(closed){
        block(13,8,d-46,slide,roof-18,z,graphite);
        block(4,2,d-67,slide,roof-23,z,0xf4f6fe,light);
      }
    }
    block(width-51,18,19,c,toolY,z+14,grey,metal);
    block(width-51,4,6,c,toolY+2,z+25,black);
    block(width-67,2,3,c,toolY-6,z+24,steel,metal);
    block(81,26,13,toolX,toolY,z+25,coal,metal,3);
    for(const s of sides){
      const x=toolX+s*22;
      block(13,23,28,x,toolY-30,z+45,slate,polymer,3);
      block(10,4,1,x,toolY-39,z+59,pitch);
      if(creator)for(const dy of [-22,25])screw(x,toolY+dy,z+68);
      for(let j=0;j<6;j++)block(1,1.6,19,toolX+s*28.5,toolY-9+j*4,z+47,pitch);
    }
    const faceY=toolY+(cc?-9:5);
    block(55,65,35,toolX,toolY,z+38,graphite,polymer,5);
    // Distinct intake positions and a recessed impeller. The lower edge
    // narrows around the nozzle on the AD5X.
    const bottom=ad?[[19,-37],[10,-37],[8,-31],[-8,-31],[-10,-37],[-19,-37]]:
      [[19,-34],[-19,-34]];
    profile([[-19,35],[19,35],[24,32],[26,25],[26,-27],...bottom,[-26,-27],[-26,25],[-24,32]],
      14,toolX,toolY,z+61,ad?0xdadbdc:creator?steel:0x35363b,false,1,[0,faceY-toolY,15]);
    rod(16,2,toolX,faceY,z+56,black,'z',polymer,28);
    for(let j=0;j<16;j++)emit(new T.BoxGeometry(1.7,7,1.5).rotateZ(-.51)
      .translate(0,10,0).rotateZ(j*pi/8).translate(toolX,faceY,z+58),grey,metal);
    emit(new T.TorusGeometry(14,.9,5,32).translate(toolX,faceY,z+65),graphite,metal);
    rod(8,7,toolX,faceY,z+60,coal,'z',polymer,24);
    if(cc){
      for(const s of sides)emit(new T.TorusGeometry(4.1,.86,5,20)
        .translate(toolX+s*4.1,toolY+20,z+68.5),silver,metal);
      for(let i=-3;i<=3;i++)block(24,.85,1,toolX,faceY+i*3,z+65,black);
    }else if(ad){
      block(29,8,.7,toolX,toolY-20,z+68.2,white);
      for(let j=-1;j<=1;j++)polygon([[-3.8,-3],[0,3],[3.8,-3]],.6,toolX+j*8,toolY-20,z+68.7,0xe7af28);
      for(let j=0;j<24;j++)emit(new T.BoxGeometry(.9,4,.6).rotateZ(.47)
        .translate(0,19,0).rotateZ(j*pi/12).translate(toolX,faceY,z+68.2),0x96989b,metal);
    }
    block(32,16,28,toolX,toolY-39,z+44,graphite,metal,3);
    for(const s of sides){
      profile([[-8,5],[6,10],[6,-1],[1,-8],[-8,-8]].map(([x,y])=>[s*x,y]),
        26,toolX+s*20,toolY-37,z+48,graphite);
      block(9,4,1,toolX+s*18,toolY-41,z+61.5,pitch);
      block(9,.8,1,toolX+s*18,toolY-44,z+61.5,grey,metal);
      rod(1.6,1,toolX+s*19,toolY+27,z+68.1,black,'z',metal,8);
    }
    rod(5,3,toolX,toolY-48,z+44,steel,'y',metal,6);
    emit(new T.CylinderGeometry(3.7,.8,4,12).translate(toolX,toolY-51.5,z+44),0xc89942,metal);
    root.userData.toolCenter=[toolX*.001,toolY*.001,(z+70)*.001];
    // Front of the visible carriage. The nozzle and fan share the same datum.

    if(creator)for(let i=-2;i<=2;i++)block(3,10,1,toolX+i*5,toolY-21,z+68,pitch);
    if(creator)for(let i=0;i<3;i++){
      const x=c-111+73*i;
      block(55,66,54,x,toolY,back+55,slate,polymer,5);
      block(47,31,5,x,toolY+9,back+84,steel,metal);
      block(48,23,22,x,toolY+18,back+18,black);
      for(let j=-4;j<=4;j++)block(2,17,1,x+j*4,toolY+9,back+87,pitch);
      for(const s of sides)screw(x+s*19,toolY-19,back+82);
      block(19,10,21,x,toolY-31,back+55,black,polymer,3);
      rod(6,3,x,toolY-37,back+55,steel,'y',metal,6);
      rod(4,9,x,toolY-37,back+55,0xc89942);
    }
    for(const y of [base+67,roof-100]){
      fan(c+96,y,back+9,37);
      for(let j=-5;j<=5;j++)block(78,2.8,2,c+96,y+j*6,back-1,black);
    }
    block(52,27,6,c-113,base-19,R+3,black,polymer,2);
    block(11,17,3,c-97,base-19,R+1.6,0x9e3d2b);
    for(let j=-6;j<=6;j++)block(2,17,2,c+55+j*6,base-20,back-1,pitch);

    if(closed){
      const face=nose-3;
      rim(c,center,opening+3,bay+3,4,nose-.4,c,center,opening-15,bay-13,4,face-3,coal);
      const starts=new Map([...batches].map(([key,b])=>[key,b.p.length/3]));
      const door={pivot:[(c-opening/2)*.001,0,face*.001],spans:{}};
      block(opening-6,bay-6,2.8,c,center,face,smoke,glass,3);
      for(const s of sides){
        block(11,bay-4,4,c+s*(opening/2-7),center,face,black);
        block(opening-12,12,4,c,center+s*(bay/2-7),face,black);
        block(9,22,8,c-opening/2+6,center+s*bay*.38,face+2,coal,metal);
      }
      const grip=c+opening/2-19;
      block(21,82,12,grip,center,face+7,graphite,metal,6);
      block(13,77,6,grip,center,face+15,hood?silver:grey,metal,5);
      if(cc){
        // The dark printed border follows the glass and its chamfered grip.
        for(const j of sides){
          block(opening-24,8,1.1,c,center+j*(bay/2-7),face+1.6,pitch);
          for(const dx of sides)rod(2,1,c+dx*(opening/2-20),center+j*(bay/2-7),face+2.3,slate,'z',metal,8);
          block(5,64,3,grip+j*5,center,face+17,steel,metal,2);
        }
        block(1.5,bay*.69,1,grip-9,center-bay*.075,face+2.3,steel);
        emit(new T.BoxGeometry(1.5,26,1).rotateZ(-.76).translate(grip,center+bay*.27,face+2.3),steel);
        for(let i=0;i<17;i++){
          const line=new T.BoxGeometry(16,1.7,.45).rotateZ(.8);
          emit(line.translate(grip,base+22+i*6.1,face+1.7),steel);
        }
        label(combo?'Centauri Carbon 2':'Centauri Carbon',grip-50,roof-bar-22,face+1.7,82,7);
      }
      for(const [key,b] of batches){
        const start=starts.get(key)??0,end=b.p.length/3;
        if(end>start)door.spans[key]=[start,end];
      }
      root.userData.frontPane=door;
    }
    if(cc){
      label('ELEGOO',l+58,roof-24,nose+.15,63,13);
      for(let i=0;i<3;i++)emit(new T.BoxGeometry(3.6,11,1).rotateZ(.42).translate(l+94+5*i,roof-24,nose-.2),black);
      block(17,5,2,c-6,base-24,nose,pitch);
      block(105,1,1,c-69,base-24,nose,silver);
    }else{
      label(name,l+(ad?81:89),roof-bar*.5,nose+.1,ad?50:hood?98:77,14);
      label('FLASHFORGE',c+8,(base+shoe)/2,nose+.1,105,13);
      emit(new T.BoxGeometry(10,10,1).rotateZ(pi/4).translate(c-56,(base+shoe)/2,nose),white);
      emit(new T.BoxGeometry(5,5,1).rotateZ(pi/4).translate(c-56,(base+shoe)/2,nose+1),grey);
    }
    // Seat the tilted screen by its actual forward-most corner.
    const tx=r-(cc?104:ad?103:88),ty=cc?43:ad?410:451,tilt=cc?.58:.31;
    const offsets=new Map([...batches].map(([key,v])=>[key,v.p.length]));
    lcd(tx,ty,0,cc?132:ad?124:118,cc?68:ad?62:67,tilt);
    let dz=-Infinity;
    for(const [key,v] of batches)for(let i=(offsets.get(key)??0)+2;i<v.p.length;i+=3)dz=Math.max(dz,v.p[i]);
    dz=F*.001-dz;
    for(const [key,v] of batches)for(let i=(offsets.get(key)??0)+2;i<v.p.length;i+=3)v.p[i]+=dz;
    root.userData.panelCenter[2]=dz;
    const mount=dz*1000-nose;
    block(73,22,Math.max(6,mount-3),tx,ty-13,nose+(mount-6)/2,pitch,polymer,2);

    // The two closed machines have different cowls. The Carbon 2 leans
    // back from the front rail and tapers over the feed module.
    if(hood||combo){
      const rise=H-roof,footZ=back+3,near=nose-5;
      const slope=combo?48:0,bevel=combo?81:0;
      const points=[[footZ,roof],[near,roof],[near-slope,H-3],[footZ+bevel,H-3]];
      if(combo)points.push([footZ,H-3-bevel]);
      const narrow=combo?19:5,hoodW=width-2*narrow;
      for(const side of sides){
        const x=c+side*(hoodW/2-1.5);
        polygon(points,3,x,0,0,smoke,true,glass);
        for(let j=1;j<points.length;j++){
          const [za,ya]=points[j],[zb,yb]=points[(j+1)%points.length];
          block(4,Math.hypot(yb-ya,zb-za),4,x,(ya+yb)/2,(za+zb)/2,coal,metal,0,'z',Math.atan2(za-zb,yb-ya));
        }
        block(narrow+3,6,d-11,c+side*(width-narrow-3)/2,roof-2,z,coal,metal);
        for(const f of [near-20,footZ+17])block(13,9,19,x,roof,f,black,polymer,2);
      }
      block(hoodW-5,rise-3-bevel,3,c,roof+(rise-3-bevel)/2,footZ+1.5,smoke,glass);
      if(combo)block(hoodW-5,bevel*Math.SQRT2,3,c,H-3-bevel/2,footZ+bevel/2,smoke,glass,0,'z',-pi/4);
      block(hoodW-5,Math.hypot(rise-3,slope),3,c,roof+(rise-3)/2,near-slope/2-1.5,smoke,glass,0,'z',Math.atan2(slope,rise-3));
      const lid=near-footZ-bevel-slope;
      block(hoodW,3,lid,c,H-1.5,footZ+bevel+lid/2,smoke,glass);
      for(const s of sides)block(hoodW,3,4,c,H-1.5,footZ+bevel+lid/2+s*(lid/2-2),coal);
    }else if(cc){
      block(width-4,5,d-5,c,roof,z,coal,metal,5,'y');
      block(width-25,3,d-30,c,roof+3,z,smoke,glass,4,'y');
      block(74,12,9,c,H-6,nose-27,graphite,metal,3);
    }
    sideSpools();
    function sideSpools(){
      const reach=half-r,hub=r+reach/2+1,colors=ad?[0xf2812b,0xc1c5c9,0x009bd9,0x6867bd]:
        cc?[0x3bc0c9,0x8e8d90,0xeb90bd,0x6742a5]:[0x9288dd,0xb4b7b7,0xe57e36,0x77a57b];
      const n=cc&&!combo?1:4,rad=ad?97:99;
      if(!cc)spoolFace=new T.Vector4(hub+29.5,ad?241.5:237,ad?104.5:108,ad?101:108);
      for(let i=0;i<n;i++){
        const y=n===1?169:(ad?137:cc?137:129)+(i>=2?ad?209:216:0);
        const zc=n===1?z+16:(ad?101:108)*(i%2?-1:1);
        const along=(x,radius,length,col,finish=polymer,steps=32)=>rod(radius,length,x,y,zc,col,'x',finish,steps);
        along(hub,rad-8,58,n===1?coal:colors[i],polymer,44);
        // Fine winding lines are shaded at pixel scale, keeping the drum smooth.
        for(const off of sides)along(hub+off*28.75,rad-7,1.5,n===1?slate:colors[i],polymer,44);
        along((r+half)/2,12,reach,pitch);
        for(const s of sides){
          const face=hub+31*s;
          if(cc||s<0)along(face,rad,3,cc?0xb58c5d:black,polymer,44);
          else{
            for(const radius of [rad-3,27]){
              const ring=new T.TorusGeometry(radius,3,6,48);
              emit(ring.rotateY(pi/2).translate(face,y,zc),pitch);
            }
            const spokes=ad?6:3;
            const tint=new T.Color(colors[i]).multiplyScalar(.54);
            for(const radius of [38,48,58,68,78,85])
              emit(new T.RingGeometry(radius,radius+.8,40).rotateY(pi/2).translate(hub+29.6,y,zc),tint);
            for(let j=0;j<spokes;j++){
              const a=j*2*pi/spokes+.16;
              for(const t of sides){
                const web=new T.BoxGeometry(4,65,ad?5:7).rotateX(t*(ad?.05:.16))
                  .translate(0,59,t*(ad?4:9)).rotateX(a);
                emit(web.translate(face,y,zc),black);
              }
              rod(2.2,2,face+2,y+27*Math.cos(a),zc+27*Math.sin(a),slate,'x',metal,8);
            }
          }
        }
        if(cc){
          label('ELEGOO',hub+32.7,y+64,zc,64,13,0x413525,1);
          for(let j=0;j<3;j++)emit(new T.BoxGeometry(1,45,6).translate(0,60,0)
            .rotateX((j*2+1)*pi/3).translate(hub+32.6,y,zc),0x523e2c);
          for(let j=0;j<3;j++)block(.5,2,33+j*4,hub+32.8,y+36-j*5,zc,0x594431);
          // Remaining-filament gauge printed on the fibre flange.
          for(let j=0;j<12;j++){
            const a=1.13+j*.083;
            emit(new T.BoxGeometry(.45,j%3?4:9,1.15).translate(0,81,0).rotateX(a)
              .translate(hub+32.7,y,zc),0x503423);
          }
          for(let j=0;j<3;j++)rod(3,1,hub+32.7,y+87*Math.cos(j*2*pi/3),zc+87*Math.sin(j*2*pi/3),coal,'x');
        }
        along(hub+33,23,7,graphite);
        along(half-2,15,4,black);
        along(half-1,9,2,slate);
      }
    }
    if(ad||creator||combo){
      const x=r-(combo?58:26);
      const y=roof+(combo?70:ad?20:18);
      if(combo){
        // Bridge the inboard tube fittings to the outboard CANVAS inputs.
        block(61,18,151,r-26,roof+7,z,black,metal,3,'x');
        block(17,48,143,r-14,roof+35,z,slate,metal,3,'x');
        block(74,36,144,r-43,y,z,graphite,polymer,5,'x');
        block(55,51,166,r+19,y,z,black,polymer,6,'x');
        label('CANVAS',r+46.7,y+10,z,68,11,steel,1);
      }else{
        block(63,43,146,r-31,y,z,black,polymer,5);
        for(const end of sides){
          block(52,25,3,r-31,y,z+end*73,coal,polymer,2);
          for(const offset of sides)rod(2,1,r-31+offset*20,y,z+end*74.5,slate,'z');
        }
      }
      for(let i=0;i<4;i++){
        const inlet=z-51+34*i;
        rod(5,24,x,y+27,inlet,slate);
        rod(3.5,9,x,y+42,inlet,black);
        if(!combo){
          rod(7,9,x,y+25,inlet,coal);
          for(let j=0;j<3;j++)rod(5.8,1.7,x,y+31+j*3,inlet,grey);
          block(16,2.5,12,r-9,y+22,inlet,steel,metal,1,'y');
        }
        if(combo){
          block(18,26,24,r+26,y-32,inlet,slate,polymer,3,'x');
          rod(6,12,r+26,y-49,inlet,silver);
          block(1.2,3,10,r+46.2,y-11,inlet,0xb2d3ca,light);
        }
        const dest=creator?c-110+i*73:toolX-6+4*i;
        const destZ=creator&&i!==3?back+55:z+43;
        const peak=H-(hood?38:combo?34:0)-i*10;
        // Tangents enter the fittings vertically. Keep the crest smooth on
        // the short fourth run as well as the long cross-machine runs.
        const radius=ad?2.25:3,start=vec(x,y+45,inlet),end=vec(dest,toolY+32,destZ);
        const a=start.clone(),b=end.clone(),curve=new T.CubicBezierCurve3(start,a,b,end);
        const rise=peak-Math.min(start.y,end.y);
        a.y=b.y=peak+rise*.34;
        for(let j=0;j<7;j++){
          let high=-Infinity;
          for(const p of curve.getPoints(96))high=Math.max(high,p.y);
          a.y=b.y=a.y+(peak-radius-high)*4/3;
        }
        const tube=new T.TubeGeometry(curve,40,radius,8,false);
        tube.computeBoundingBox();
        tube.translate(0,peak-tube.boundingBox.max.y,0);
        emit(tube,ad?[0x4ec1ea,0xff9740,black,slate][i]:pitch);
      }
    }
  }

  // AXILOOP MC8 series, static layout view. Eight separate routes to seven
  // docks and the working tool. +Z is the front and Y is the table normal.
  function mc8(){
    const enclosed=k==='mc8-pro',roof=enclosed?545:541,backZ=F-(enclosed?595:553);
    const satin=0xa0a3a7,edge=0x676d74,rubber=0x17181b,paper=0xc99962,skin=0x959da3;
    const frameFront=F-5.32,base=10,height=roof-base,center=(roof+base)/2;
    const lite=0xd6f4ff,doorY=233,opening=394;
    // Single faced annulus with a real opening; continue the inner returns
    // into the bay, leaving the standard front and roof unobstructed.
    rim(0,center,466,height,19,frameFront-3,0,center,460,height-6,16,frameFront,satin,metal);
    rim(0,center,460,height-6,16,frameFront,0,doorY,opening,404,6,frameFront,satin,metal);
    rim(0,doorY,opening,404,6,frameFront,0,doorY,381,391,5,frameFront-8,rubber);
    // Continuous rolled sides following the same corner centres as the fascia.
    function jacket(z0,z1,color){
      const span=z1-z0,z=(z1+z0)/2;
      for(const s of sides){
        block(10,height-38,span,s*228,center,z,color,metal);
        for(const t of sides){
          const a=s>0?t>0?0:3:t>0?1:2;
          const g=new T.CylinderGeometry(19,19,span,10,1,true,a*pi/2,pi/2);
          // Cylinder angle zero maps to +X and then toward +Y.
          g.rotateX(pi/2).rotateZ(pi/2).translate(s*214,center+t*(height/2-19),z);
          emit(g,color,metal);
        }
      }
      block(428,9,span,0,base+4.5,z,color,metal);
    }
    const lip=frameFront-3;
    jacket(backZ,lip-27,satin);jacket(lip-27,lip,coal);
    block(428,9,27,0,roof-4.5,lip-13.5,coal,metal);
    block(428,9,25,0,roof-4.5,lip-39.5,satin,metal);
    for(const s of sides){
      block(17,9,lip-52-backZ,s*205.5,roof-4.5,(backZ+lip-52)/2,satin,metal);
      block(9,18,lip-backZ,s*218.5,roof-9,(backZ+lip)/2,satin,metal);
      block(22,height-38,lip-backZ-2,s*212,center,(backZ+lip)/2,coal);
      block(19,409,40,s*200,doorY,frameFront-28,black);
      block(2,258,5,s*232.7,285,lip-13,lite,light,2,'x');
      block(2,23,12,s*232.8,82,lip-13,silver,metal,5,'x');
      block(2,20,9,s*233.2,82,lip-13,black,polymer,4,'x');
      for(const z of [F-51,backZ+45]){
        emit(new T.CylinderGeometry(13,17,10,20).translate(s*193,5,z),rubber);
      }
    }
    block(386,22,39,0,20.5,frameFront-27.5,coal);
    block(400,roof-436,42,0,(roof+430)/2,frameFront-29,black);
    block(418,28,lip-backZ-43,0,33,(lip+backZ-43)/2,coal);
    block(428,height,15,0,center,backZ+7.5,slate,metal);
    block(403,roof-53,20,0,(roof+41)/2,backZ+25,black);
    block(394,9,56,0,roof-4.5,backZ+43,edge,metal);
    lcd(-132,roof-54,F-5.32,110,70);
    label('AXILOOP',118,roof-46,frameFront+.25,132,24,0x585b61);
    label(enclosed?'MC8 PRO':'MC8',enclosed?142:160,roof-74,frameFront+.25,enclosed?85:48,18);
    for(const s of sides){
      rod(7,414,s*179,253,F-85,silver);
      rod(5,415,s*163,254,backZ+100,steel);
      block(22,17,412,s*183,456,F-255,slate,metal);
      block(4,4,377,s*175,468,F-262,silver,metal);
      block(9,3,374,s*184,504,F-261,lite,light);
      for(const y of [55,450])block(29,16,30,s*179,y,F-85,rubber);
    }
    // Heated platform with two shoulders and a shallow centre cut-out.
    const deck=F-255;
    block(320,20,315,0,76,deck,black,metal,9,'y');
    for(const s of sides)block(28,25,358,s*167,73,deck,slate,metal,4,'y');
    block(310,4,310,0,88,deck,edge,metal,5,'y');
    profile([[-151,-149],[-148,-153],[-71,-153],[-65,-158],[65,-158],[71,-153],[148,-153],
      [151,-149],[151,149],[143,156],[59,156],[50,150],[-50,150],[-59,156],[-143,156],[-151,149]],
      1.4,0,90.7,deck,0xb89154,true);
    const travel=F-188,active=2,hy=415,toolY=421;
    block(359,22,18,0,toolY,travel,coal,metal);
    block(342,9,3,0,toolY+2,travel+10,silver,metal);
    block(356,5,2,0,toolY+18,travel,0x784936);
    for(const s of sides)block(37,39,45,s*178,433,travel,black,metal,4);
    block(38,38,10.5,-63,toolY,travel+16.75,slate,metal,3);
    const dockZ=backZ+83;
    block(351,19,16,0,409,dockZ-28,grey,metal);
    for(let i=0;i<8;i++){
      const x=(i-3.5)*42,z=i===active?travel+36:dockZ;
      block(31,82,14,x,436,dockZ-21,coal,polymer,3);
      rod(8,4,x,412,dockZ-13,0xc3a16f,'z');
      block(35,65,28,x,hy+5,z,skin,polymer,4);
      block(31,10,26,x,hy-32,z,rubber,polymer,2);
      block(24,17,2,x,hy-18,z+15,pitch,polymer,2);
      for(let j=-4;j<=4;j++)block(.9,15,1,x+2.55*j,hy-18,z+16,edge,metal);
      block(23,5,19,x,455,z,rubber,polymer,2);
      rod(6,8,x,461,z,steel);
      rod(4,6,x,375,z,0xcc9854);
      if(i===active)label('AXILOOP',x,hy+5,z+14.2,26,5,coal);
      // Dedicated parallel feed lanes; keep tangencies vertical at both ends.
      const tail=enclosed?backZ-27:R+4,high=enclosed?832:H;
      // Allocate two straight runs and 24 crown segments independently.
      // The semicircle parameter includes the crest and both tangencies.
      const ry=i===active?167:91,rz=(z-tail)/2,rise=high-4-ry;
      const angle=u=>pi*(26*u-1)/24;
      const lane=new T.Curve();
      lane.getPointAt=u=>u===0?vec(x,465,z):u===1?vec(x,roof-32,tail):
        vec(x,rise+ry*Math.sin(angle(u)),tail+rz*(1+Math.cos(angle(u))));
      lane.getTangentAt=u=>u<=1/26?vec(0,1,0):u>=25/26?vec(0,-1,0):
        vec(0,ry*Math.cos(angle(u)),-rz*Math.sin(angle(u))).normalize();
      emit(new T.TubeGeometry(lane,26,4,8,false),rubber);
      block(22,26,backZ-R,x,roof-45,(backZ+R)/2,slate,metal,3);
      rod(7,6,x,roof-29,tail+(enclosed?0:3),black);
    }
    root.userData.toolCenter=[-.063,hy*.001,(travel+50)*.001];
    printSurface(0,91.4,deck,300,-63,hy,travel+50);
    for(const s of sides){
      const loaderZ=backZ+47;
      block(62,92,85,s*264,271,loaderZ,edge,metal,8,'x');
      block(3,79,73,s*295,271,loaderZ,grey,polymer,5,'x');
      for(const j of [-1,1])for(const t of [-1,1]){
        const y=t===1?430:112,z=F-(j===1?130:390),cx=s*274;
        const color=(s===1?[0x91b63a,0xf5b21c,0xe33648,0x2c65ce]:[0x52cc98,0xef5366,0xf57935,0xe8e4d7])[(j+1)+(1-t)/2];
        // Cardboard flanges and a separate winding on the cross-shaft.
        function ring(inner,outer,start,end,tint,segments=36){
          const path=[[inner,start],[outer,start],[outer,end],[inner,end],[inner,start]];
          for(let n=0;n<4;n++){
            const p=path.slice(n,n+2).map(([a,b])=>new T.Vector2(a,b));
            emit(new T.LatheGeometry(p,segments).rotateZ(-s*pi/2).translate(cx,y,z),tint);
          }
        }
        ring(26,100,-34,-31.5,paper);
        ring(26,100,31.5,34,paper);
        ring(26,30,-31.5,31.5,0x885631,20);
        ring(30,89,-31.5,31.5,color);
        rod(13,80,s*273,y,z,coal,'x',polymer,24);
        rod(16,4.5,s*315.25,y,z,black,'x',polymer,24);
        rod(10,.65,s*317.175,y,z,slate,'x',metal,16);
        label('AXILOOP',s*308.2,y+59,z,70,13,0x493528,s);
        label('PLA  1 kg',s*308.2,y+43,z,47,7,0x5c412b,s);
        block(.4,6,33,s*308.2,y-4,z-s*58,0x694628);
        block(.4,3.5,29,s*308.65,y-4,z-s*58,color);
        for(let m=0;m<3;m++)block(.4,1.2,27-m*4,s*308.2,y-14-5*m,z-s*58,0x845734);
        for(let j=0;j<8;j++){
          const a=(j+.5)*pi/4;
          rod(2.4,.5,s*308.25,y+92*Math.sin(a),z+92*Math.cos(a),0x73502e,'x',polymer,7);
        }
        const inY=271+22*t,feedX=s*(266+9*j);
        rod(5,7,feedX,inY,loaderZ+46,black,'z',polymer,10);
        const curve=new T.CubicBezierCurve3(vec(cx,y-t*89,z),vec(cx,y-t*127,z-55),
          vec(feedX,inY,loaderZ+85),vec(feedX,inY,loaderZ+49.5));
        emit(new T.TubeGeometry(curve,14,1.12,6,false),color);
      }
    }
    if(enclosed){
      const face=frameFront-2;
      const starts=new Map([...batches].map(([name,b])=>[name,b.p.length/3]));
      const door={pivot:[-.194,0,face*.001],spans:{}};
      block(390,400,3,0,doorY,face,0x25212d,glass,5);
      for(const s of sides){
        block(6,396,1,191*s,doorY,face+2,rubber);
        block(379,6,1,0,doorY+s*196,face+2,rubber);
        block(7,28,4,-191,doorY+166*s,face+3,silver,metal,2);
      }
      block(8,69,5,191,doorY,face+3,coal,metal,3);
      for(const [key,b] of batches){
        const start=starts.get(key)??0,end=b.p.length/3;
        if(end>start)door.spans[key]=[start,end];
      }
      root.userData.frontPane=door;
      const topFront=frameFront-1;
      const rearCap=R+7,shade=0x262336;
      block(405,6,7,0,542,rearCap+3.5,edge,metal);
      for(const s of sides)block(9,6,backZ-rearCap,s*201,542,(rearCap+backZ)/2,edge,metal);
      // Folded smoked canopy with a narrower rear return over the inlets.
      for(const s of sides){
        block(4,322,topFront-backZ-5,s*230,706,(topFront+backZ-5)/2,shade,glass);
        block(23,322,4,s*217,706,backZ+2,shade,glass);
        block(4,322,backZ-rearCap,s*203.5,706,(rearCap+backZ)/2,shade,glass);
        block(3,326,4,s*230,708,topFront-2,slate,metal);
      }
      block(457,322,4,0,706,topFront-2,shade,glass);
      block(405,322,4,0,706,rearCap+2,shade,glass);
      block(464,4,topFront-backZ,0,869,(topFront+backZ)/2,shade,glass,4,'y');
      block(411,4,backZ-rearCap,0,869,(backZ+rearCap)/2,shade,glass,3,'y');
    }
  }

  if(spec.family==='axiloop')mc8();
  else if(spec.family==='elegoo'||spec.family==='flashforge')sideFeedMachine();
  else if(k==='smart5')smart5();
  else if(plate){
    feet();back();chamber();
    if(se)openFrame();
    else{sidesAndRoof(front-(k3?20:k2Shell?17:q1||creality||legacyX?10:19));facade();}
  }else if(k==='cfs')cfs();
  else if(k==='box')box();
  else if(k==='polar-cooler')polarCooler();
  else throw new RangeError('Missing Layout equipment geometry');
  for(const [key,{p,n,i,c,uv}] of batches){
    const g=new T.BufferGeometry();
    for(const [attr,data] of [['position',p],['normal',n],['color',c]])g.setAttribute(attr,new T.Float32BufferAttribute(data,3));
    g.setIndex(i);
    if(uv.length)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    const glazed=key===glass,isMetal=key===metal;
    const mat=key===light?new T.MeshBasicMaterial({vertexColors:true,map:atlas(),alphaTest:.32,toneMapped:false}):
      new T.MeshStandardMaterial({vertexColors:true,roughness:glazed?.16:isMetal?.34:.5,metalness:isMetal?.43:.07,
        transparent:glazed,opacity:glazed?(k==='cfs'?.33:!plate?.45:k3?.28:creality||five?.4:.34):1,depthWrite:!glazed});
    if(key!==light){
      // The reflections share the scene's up direction. Case coordinates keep
      // the lower contact shadow stable when orbiting or rotating the printer.
      const kind=glazed?'glass':isMetal?'metal':'moulding';
      const reels=loaded||spec.family==='axiloop'||spec.family==='flashforge'||spec.family==='elegoo';
      mat.customProgramCacheKey=()=> 'layout-desktop-surface-v7-'+kind+(plate?'-printer':'')+(k3?'-k3':spec.family==='axiloop'?'-mc8':'')+(k2Shell?'-k2':q3?'-q3d':k==='cfs'?'-cfs':'')+(spoolFace?'-open':'')+(reels?'-reels':'');
      if(glazed&&(plate||k==='cfs'))keepGlazing(mat);
      mat.onBeforeCompile=shader=>{
        shader.uniforms.rigScale={value:vec(1000/W,1000/H,1000/D)};
        if(spoolFace)shader.uniforms.rigReel={value:spoolFace};
        shader.vertexShader='varying vec3 rigPoint;\n'+shader.vertexShader.replace(
          '#include <begin_vertex>','#include <begin_vertex>\nrigPoint=position;');
        const surface=`varying vec3 rigPoint;
          uniform vec3 rigScale;
          ${spoolFace?'uniform vec4 rigReel;':''}
        `;
        const lighting=`
          vec3 point=rigPoint*rigScale;
          vec3 eye=normalize(vViewPosition);
          vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
          float fresnel=pow(clamp(1.-abs(dot(eye,normal)),0.,1.),3.);
          float span=ray.x*.87+ray.z*.38+ray.y*.25+dot(point.xz,vec2(.43,.29));
          float height=ray.y+.44*(point.y-.5);
          float windowLight=(1.-smoothstep(.105,.17,abs(span-.12)))*smoothstep(-.45,.43,height);
          float rimLight=1.-smoothstep(.007,.064,abs(span+.64));
          float sky=smoothstep(-.21,.7,height);
          vec3 tint=vec3(.84,.925,1.);
        `;
        const finish=glazed?`
          float falloff=1.-smoothstep(.64,.78,height);
          float band=height+.21*span;
          float strip=smoothstep(.33,.37,band)*(1.-smoothstep(.41,.55,band));
          float edgeLight=1.-smoothstep(.003,.029,abs(band-.347));
          float pane=windowLight*(.56+.44*smoothstep(.005,.023,abs(span-.13)));
          float diagonal=point.x*.85+point.z*.47+.42*point.y+.13*ray.x;
          float overhead=smoothstep(.2,.49,point.y)*(.5+sky*.5);
          float soft=smoothstep(.25,.27,diagonal)*(1.-smoothstep(.34,.52,diagonal));
          float frame=1.-smoothstep(.0,.011,abs(diagonal-.233));
          // A broad reflection falls off into the smoked lower door. The
          // narrow return tracks the viewer as the room orbits.
          float offset=span+.24*point.y-.51;
          float broad=1.-smoothstep(.02,.61,abs(offset));
          float returnStrip=1.-smoothstep(.008,.036,abs(offset+.19));
          float shine=(.076*broad+.035*returnStrip)*smoothstep(.06,.72,point.y)+.028*sky+.11*pane*falloff+.049*rimLight+.09*strip+.048*edgeLight+
            overhead*(.09*soft+.046*frame);
          outgoingLight=outgoingLight*.26+tint*(.0016+shine+fresnel*.162);
          ${k3?'outgoingLight=vec3(.0023,.0019,.0037)+vec3(.84,.83,1.)*(.009*sky+.36*shine+.085*fresnel+.004*overhead);':''}
          float sideGlass=smoothstep(.41,.475,abs(point.x));
          diffuseColor.a=min(.94,diffuseColor.a+.19*fresnel+.55*shine+.17*sideGlass);
          ${k==='mc8-pro'?`
            if(rigPoint.y>.545){
              outgoingLight=vec3(.011,.01,.02)+vec3(.78,.78,.97)*(.22*shine+.035*sky+.06*fresnel);
              diffuseColor.a=.78+.14*fresnel;
            }
          `:''}
          ${q3?'outgoingLight=.68*outgoingLight+.006*sky*tint;diffuseColor.a=min(.87,diffuseColor.a+.04);':''}
          ${k2Shell?`
            // The lateral glass is darker than the door and roof. A grazing
            // reflection wraps up the side without shading the metal frame.
            float flank=smoothstep(.481,.49,abs(point.x));
            float fade=smoothstep(.07,.83,point.y);
            float reflection=1.-smoothstep(.0,.64,abs(span+.34*point.y-.42));
            vec3 smoke=vec3(.005,.0054,.0068)+tint*(.004+.34*shine+.025*reflection+.055*fresnel)*fade;
            outgoingLight=mix(outgoingLight*.68,smoke,flank);
            diffuseColor.a=mix(min(.89,diffuseColor.a),.93,flank);
          `:''}
          ${plate?`
          float doorWash=smoothstep(.28,.4,point.z)*smoothstep(.1,.52,point.y);
          outgoingLight+=tint*doorWash*(.052*soft+.21*frame+.024*pane);
          diffuseColor.a*=1.-.22*doorWash;
          `:''}
        `:isMetal?`
          float stroke=sin(4100.*rigPoint.y)*max(0.,1.-fwidth(rigPoint.y)*950.);
          float glint=1.-smoothstep(.015,.22,abs(span-.46*point.y+.36));
          float roll=.685+.187*cos(span*5.+height*2.)+.02*stroke+.21*point.y+.16*glint;
          outgoingLight*=roll;
          outgoingLight+=diffuseColor.rgb*tint*(.042+sky*.15+windowLight*.22+rimLight*.16);
          outgoingLight+=tint*(.069*fresnel+.033*glint*smoothstep(.02,.48,point.y));
        `:`
          float wall=max(abs(point.x),abs(point.z));
          float cavity=(1.-smoothstep(.34,.465,wall))*smoothstep(.014,.17,point.y)*(1.-smoothstep(.82,.995,point.y));
          float occlusion=mix(.54,1.,smoothstep(.0,.12,point.y))*(1.-.26*cavity);
          float sideSheen=1.-smoothstep(.0,.55,abs(point.z-.25*point.y+.34));
          outgoingLight*=occlusion*(.69+.225*point.y+.125*sideSheen);
          outgoingLight+=tint*(.022*windowLight+.014*rimLight+.026*fresnel)*occlusion;
        `;
        shader.fragmentShader=surface+shader.fragmentShader.replace('#include <opaque_fragment>',
          lighting+finish+(plate&&!glazed?`
            float planeLight=1.-smoothstep(.01,.31,abs(span-.39*height+point.y*.53-.12));
            float edgeGlow=1.-smoothstep(.0,.043,abs(span-.39*height+point.y*.53-.03));
            float outside=smoothstep(.376,.47,max(abs(point.x),abs(point.z)));
            outgoingLight+=tint*outside*(.035*planeLight+.017*edgeGlow)*smoothstep(.0,.69,point.y);
          `:'')+(k==='cfs'&&key===polymer?`
            // Resolve the turns on the four windings only at close range.
            float r=length(rigPoint.yz-vec2(.149,-.007));
            float lane=mod(rigPoint.x,.081)-.0405;
            float turns=lane/.0029;
            float groove=1.-smoothstep(.32,.9,fwidth(rigPoint.x)/.0029);
            if(r>.089&&r<.092&&abs(lane)<.0321)
              outgoingLight*=1.+groove*(.23*cos(6.283185*(turns-.31))-.035);
          `:'')+(reels&&key===polymer?`
            // Filter narrow turns before they alias at room scale.
            float chroma=max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b)-min(min(diffuseColor.r,diffuseColor.g),diffuseColor.b);
            float turns=rigPoint.x*490.;
            float coverage=1.-smoothstep(.18,.56,fwidth(turns));
            float wrap=smoothstep(.18,.43,chroma)*smoothstep(.001,.022,fwidth(turns));
            outgoingLight*=1.+wrap*(.092*cos(6.283185*turns)*coverage+.15*rimLight-.15*abs(ray.y));
          ${spoolFace?`
            vec3 mmReel=1000.*rigPoint;
            vec2 radial=abs(mmReel.yz-vec2(rigReel.y,0.))-rigReel.zw;
            float radius=length(radial);
            float turnsEnd=radius/1.85;
            float resolved=1.-smoothstep(.17,.57,fwidth(turnsEnd));
            if(abs(mmReel.x-rigReel.x)<.03&&radius>28.&&radius<93.){
              float edgeShade=smoothstep(27.,39.,radius)*(1.-smoothstep(78.,94.,radius));
              outgoingLight*=.55+.42*edgeShade+resolved*.19*cos(6.283185*turnsEnd);
              outgoingLight+=vec3(.137)*pow(abs(radial.x)/radius,8.)*edgeShade;
            }
          `:''}
          `:'')+(k3&&!glazed?`
            // The light bar illuminates the head and leading edge inside the enclosure.
            float litBay=1.-smoothstep(.36,.43,abs(point.z));
            vec3 litInk=max(diffuseColor.rgb-vec3(.11),vec3(0.));
            outgoingLight+=litInk*(.69*litBay+.16);
          `:'')+'\n#include <opaque_fragment>');
        if(!glazed)shadeChamber(shader,'rigPoint');
      };
    }
    const part=new T.Mesh(g,mat);
    part.name=key;part.castShadow=!glazed;part.receiveShadow=!glazed;root.add(part);
  }
  return root;
}

// Fixed display poses from the K3 installation diagrams and the U1 toolhead
// cable guide. Keep detachable leads separate from the measured body meshes.
// https://wiki.creality.com/en/k3-flagship-series/k3/user-manual
// https://wiki.snapmaker.com/en/snapmaker_u1/troubleshooting/toolhead_replacement_guide
// Original, millimetre-scale planning geometry. The shell, hatch and filter
// details follow the store views, with the 307 mm hood seated at 446 mm.
// https://shop.snapmaker.com/products/top-cover-for-snapmaker-u1
function topCoverParts(T,{block,polymer,hose,emit}){
  const seal=0x30343a,edge=0x747c85,clear=0xb8c3cb,filter=0x22252b;
  const bar=(w,h,d,x,y,z,c=seal,r=0,tilt=0)=>block(w,h,d,x,y,z,c,polymer,r,'z',tilt);
  const gasket=(y,w,d,h,r)=>{
    const ring=(path,a,b,k)=>path.moveTo(-a+k,-b).lineTo(a-k,-b).quadraticCurveTo(a,-b,a,-b+k)
      .lineTo(a,b-k).quadraticCurveTo(a,b,a-k,b).lineTo(-a+k,b).quadraticCurveTo(-a,b,-a,b-k)
      .lineTo(-a,-b+k).quadraticCurveTo(-a,-b,-a+k,-b);
    const frame=ring(new T.Shape(),w,d,r);
    frame.holes.push(ring(new T.Path(),w-5,d-5,r-5));
    const g=new T.ExtrudeGeometry(frame,{depth:h,bevelEnabled:false,curveSegments:5});
    emit(g.rotateX(-Math.PI/2).translate(0,y,-14),seal,polymer);
  };
  gasket(441.3,208,251,5,16);
  gasket(446,212,255,4,17);
  bar(380,2.5,2,0,625,-260,edge);
  // Replaceable cartridges sit beside the four parked feed loops.
  for(const s of [-1,1]){
    const x=151*s;
    bar(64,109,79,x,687,-212,filter,6);
    bar(59,94,8,x,687,-169,seal,4);
    bar(53,60,10,x,689,-254,seal,8);
    for(let k=-4;k<=4;k++)bar(41,3,2,x,689+5.5*k,-259,0x101319,1);
    for(let k=-5;k<=5;k++)bar(45,3,3,x,688+6*k,-164,0x101319,1);
    bar(2,2.5,351,s*204,625,-74,edge);
    bar(16,2.5,2,s*183,625,113,edge);
    for(const z of [-240,-138,-36,68])bar(13,5,14,s*198,625,z,seal,2);
    for(const z of [-225,-148,-74])bar(10,8,11,s*193,749,z,edge,2);
    for(const z of [-244,94])bar(2,176,4,s*204,537,z,clear);
    // Edge of the folded side panel follows the sloping face into the roof.
    hose([[s*202,451,234],[s*201,509,230],[s*195,623,110],[s*192,719,5],
      [s*189,743,-31],[s*187,750,-64],[s*187,750,-156],[s*187,750,-239]],1.45,edge);
    bar(2,105,4,s*198,679,-241,edge);
  }
  bar(31,40,6,0,704,-259,seal,5);
  hose([[0,699,-263],[0,630,-265],[0,516,-266],[0,452,-267]],2,seal);
  bar(9,13,6,0,452,-266,filter,2);
  // A separate fine lip, pulls and magnet catches trace the front hatch.
  const tilt=Math.atan(1.1),c=Math.cos(tilt),s=Math.sin(tilt);
  const hatch=(w,h,d,x,v,q,color)=>bar(w,h,d,x,623+c*v+s*q,116.2-s*v+c*q,color,1,tilt);
  for(const sign of [-1,1]){
    hatch(4,248,4,sign*168,0,2,edge);
    hatch(336,4,4,0,sign*124,2,edge);
    hatch(3,242,2,sign*164,0,4,clear);
    hatch(328,3,2,0,sign*120,4,clear);
    hatch(9,49,8,sign*173,9,7,clear);
    for(const v of [-13,31])hatch(10,7,8,sign*173,v,4,edge);
    for(const x of [-89,0,89])hatch(9,6,4,x,sign*124,3,seal);
  }
  const p=[],index=[],steps=5,stride=4*(steps+1);
  // The upper front rolls back to a flat roof. Keep the underside open.
  for(const [y,w,front,rear,r] of [[446,211,240,-268,16],[515,209,235,-265,16],
    [625,205,114,-261,15],[726,201,2.9,-257,14],[739,200,-14,-256,13],
    [748,199,-32,-255,12],[752,198,-50,-254,11],[753,196,-61,-252,10]]){
    const start=p.length/3;
    for(let corner=0;corner<4;corner++)for(let k=0;k<=steps;k++){
      const angle=(corner+k/steps)*Math.PI/2;
      p.push(((corner===0||corner===3?w-r:r-w)+r*Math.sin(angle))/1000,y/1000,
        ((corner<2?front-r:rear+r)+r*Math.cos(angle))/1000);
    }
    if(start)for(let i=0;i<stride;i++){
      const a=start+i,b=start+(i+1)%stride;
      index.push(a-stride,b-stride,a,b-stride,b,a);
    }
  }
  const top=p.length/3;p.push(0,.753,-.1565);
  for(let i=0;i<stride;i++)index.push(top,top-stride+i,top-stride+(i+1)%stride);
  const shell=new T.BufferGeometry();
  shell.setAttribute('position',new T.Float32BufferAttribute(p,3));shell.setIndex(index);shell.computeVertexNormals();
  const hood=new T.Mesh(shell,new T.MeshStandardMaterial({color:0x98a7b4,transparent:true,opacity:.23,
    depthWrite:false,side:T.DoubleSide,roughness:.19,metalness:.12}));
  hood.name='Snapmaker U1 Top Cover';return hood;
}

export function createToolheadLeads(T,id,variant,topCover=false){
  const k3=id==='creality-k3'||id==='creality-k3-4';
  if(!k3&&id!=='snapmaker_u1_layout_reference')return null;
  const batches=new Map(),parts=createModelParts(T,batches,64),{polymer,block,rod,hose}=parts;
  const cable=0x23242a,boot=0x41444d,collar=0x656975,white=0xe0e1e4;
  const cap=(x,y,z,r,h,color)=>rod(r,h,x,y+h/2,z,color,'y',polymer,12);
  const sleeves=[0xd3999a,0xd0b987,0x87aec8,0x91bbaa];
  if(k3){
    // Four nozzle sockets at the rear rail. The independent black lead
    // goes from the right shoulder to the carriage, not to a fifth socket.
    block(112,42,13,0,491,-247.5,boot,polymer,5);
    block(148,80,48,0,481,-278,white,polymer,6);
    block(144,77,2,0,481,-302.5,0xeeedef,polymer,5);
    block(78,3,13,0,522,-278,cable,polymer,5,'y');
    for(let j=0;j<4;j++){
      const x=60*j-90,a=x*.325,s=Math.sign(x),top=j===0||j===3?726:717;
      cap(x,536,-211,4.6,8,boot);
      cap(x,474.5,-148,3.7,7,collar);
      cap(a,523.5,-278,3.8,4,boot);
      hose([[x,544,-211],[x,580,-211],[x,top-78,-190],[x,top-54,-166],
        [x,top-72,-128],[x+s*4,562,-118],[x+s*6,467,-130]],3.05,0xb8babe);
      hose([[a,527,-278],[a,581,-272],[x*.7,top-40,-244],[x*.94,top-8,-210],
        [x*1.08,top,-172],[x*1.1,top-29,-141],[x,573,-143],[x,481,-148]],2.18,sleeves[j]);
    }
    // The four side guides feed the underside of the automatic loader (2.5).
    if(id==='creality-k3-4')for(const s of sides)for(const high of [true,false]){
      const y=high?289:261,x=s*(high?30:11),z=high?-281:-271;
      cap(x,437,z,4,4,collar);
      hose([[s*229,y,-205],[s*229,y,-223],[s*219,y,-246],[s*162,y+2,z],
        [s*(high?68:48),y+42,z],[x,390,z],[x,437,z]],2.3,0xc3c9ce);
    }
    cap(186,536,51,5.2,6,cable);
    cap(49,438.5,72,5.4,7,boot);
    hose([[186,542,51],[180,597,54],[163,639,54],[119,646,60],[70,608,68],[49,445,72]],3.6,cable);
    block(15,12,10,-81.5,471,-278,boot,polymer,2);
    hose([[-89,471,-278],[-108,468,-278],[-124,419,-271],[-138,281,-262],
      [-112,155,-264],[-55,82,-276],[41,54,-273],[116,53,-260],[127,53,-240]],2.8,cable);
  }else{
    // Four parked heads. The rear connectors and the strain reliefs on the
    // heads share the same authored datum in both U1 reference variants.
    for(let j=0;j<4;j++){
      const x=(j-1.5)*69,s=Math.sign(x),h=724-(j%3===0?0:6),sway=s*(j%3===0?6:10);
      block(57,57,67,x,403,-159,0x24262c,polymer,5,'y');
      block(55,9,59,x,434,-158,boot,polymer,4,'y');
      block(9,11,18,x-23,439,-156,0xe7a328,polymer,2);
      block(24,4,19,x,443.3,-216,cable,polymer,3,'y');
      cap(x,445,-216,7.4,10,boot);
      cap(x,438.5,-170,5.6,10,boot);
      cap(x,438.5,-148,6.2,5,collar);
      hose([[x,455,-216],[x,539,-216],[x+sway*.5,622,-214],[x+sway,h-29,-207],
        [x+sway,h-7,-185],[x+sway,h-26,-160],[x+sway*.65,622,-160],[x,546,-169],[x,448,-170]],3.05,cable);
      hose([[x,445,-231],[x,533,-232],[x+sway*.5,618,-230],[x+sway,h-24,-222],
        [x+sway,h+2,-185],[x+sway,h-27,-146],[x+sway*.65,622,-146],[x,539,-149],[x,443,-148]],2.4,sleeves[j]);
      cap(x,441.3,-231,4,4,collar);
      for(const [y,z,dx] of [[551,-159,.08],[633,-153,.7],[550,-224,.08],[633,-221,.53]])
        block(8,6,25,x+sway*dx,y,z,boot,polymer,2,'y');
      // PopStation removes the side feeders. Leave no dangling feed lines.
      if(variant!=='docked'){
        const outer=j===0||j===3,y=outer?158:136;
        const port=[-94,-28,38,105][j];
        rod(4.4,14,port,405,-268,boot,'z',polymer);
        hose([[port,405,-274],[port,401,-278],[port,367,-279],[port+s*8,313,-280],
          [s*(outer?164:121),y+75,-276],[s*222,y+15,-253],[s*236,y,-229],[s*236,y,-195]],2.25,sleeves[j]);
        block(10,10,7,s*236,y,-198,boot,polymer,2);
      }
    }
  }
  const hood=!k3&&topCover?topCoverParts(T,parts):null;
  const {p,n,c,i}=batches.get(polymer),g=new T.BufferGeometry();
  for(const [attr,data] of [['position',p],['normal',n],['color',c]])g.setAttribute(attr,new T.Float32BufferAttribute(data,3));
  g.setIndex(i);
  const mesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.52}));
  mesh.name='Toolhead leads';
  if(hood)mesh.add(hood);
  mesh.castShadow=mesh.receiveShadow=true;
  return mesh;
}

// Fixed planning previews. Coordinates below are mm, Y up, +Z towards the door.
// Landmarks are from the numbered manifest leaves, using the matching GLB
// node and root matrices, POSITION bounds and material colours. Centre the
// complete assembly on XZ, including projecting handles, tubes and holders.
// Keep the three finish batches local to the usual Layout preview cache.
function createCadPlacement(T,spec){
  const batches=new Map(),root=new T.Group();
  const {emit,block,rod,vec,profile,metal,glass}=createModelParts(T,batches);
  const pane=0xbac8cf,rail=0xcbcbcb,off=0x161a1d,graphite=0x404040,mid=0x818181;
  const {width,depth,height}=spec.dimensionsMm;

  // The central web and four lips leave a slot along all four faces.
  function extrusion(axis,length,size,x,y,z,color){
    const lip=size*.36,offset=(size-lip)/2;
    function section(a,b,u,v){
      if(axis==='x')block(length,a,b,x,y+u,z+v,color,metal);
      if(axis==='y')block(a,length,b,x+u,y,z+v,color,metal);
      if(axis==='z')block(a,b,length,x+u,y+v,z,color,metal);
    }
    section(size*.75,size*.75,0,0);
    for(const i of sides)for(const j of sides)section(lip,lip,i*offset,j*offset);
  }
  function strut(a,b,d,color,round=false){
    const start=vec(...a),end=vec(...b),line=end.clone().sub(start),length=line.length();
    const g=round?new T.CylinderGeometry(d/2,d/2,length,10):new T.BoxGeometry(d,length,d);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(vec(0,1,0),line.normalize()));
    emit(g.translate(...start.lerp(end,.5).toArray()),color);
  }
  function fan(x,y,z,r,axis='z',rim=graphite,sign=1){
    const face=(radius,step,c)=>rod(radius,1,x+(axis==='x'?sign*step:0),y,
      z+(axis==='z'?sign*step:0),c,axis,metal,20);
    face(r,0,rim);face(.84*r,.9,off);face(.34*r,1.8,mid);
    for(let i=0;i<7;i++){
      const angle=i*2*pi/7;
      const point=(a,d)=>{
        const u=r*d*Math.cos(a),v=r*d*Math.sin(a);
        return axis==='x'?[x+sign*1.6,y+v,z+u]:[x+u,y+v,z+sign*1.6];
      };
      strut(point(angle,.3),point(angle+.46,.78),r*.15,graphite);
    }
  }
  function vents(x,y,z,count,pitch){
    for(let i=0;i<count;i++)for(const j of sides)
      rod(pitch*.43,1,x+(i-(count-1)/2+j*.19)*pitch,y+j*pitch*.46,z,off,'z',metal,6);
  }
  function handle(x,y,z,color){
    block(10,72,8,x,y,z-4,color);
    for(const s of sides)strut([x,y+s*34,z-4],[x,y+s*49,z-23],8,color);
  }
  function tower(x,y,z,h,w,d,color){
    // Cowling outline, indented lower ducts and the two front fan openings.
    const a=w/2,b=h/2;
    profile([[-a,-.47*b],[-.77*a,-b],[-.43*a,-b],[-.27*a,-.75*b],[.27*a,-.75*b],
      [.43*a,-b],[.77*a,-b],[a,-.47*b],[a,.64*b],[.62*a,b],[-.62*a,b],[-a,.64*b]],
      d,x,y,z,color);
    const front=z+d/2+.35;
    fan(x,y-.31*b,front,.32*w);
    fan(x,y+.54*b,front,.23*w,'z',color);
    block(w*.82,h*.64,24,x,y+b*.33,z-d/2-12,graphite);
  }
  const parts={T,emit,block,rod,profile,metal,glass,pane,rail,off,graphite,mid,
    extrusion,strut,fan,vents,handle,tower,width,height,depth};
  switch(spec.variant){
    case 'tridex':tridexPreview(parts);break;
    case 'legacy':legacyPreview(parts);break;
    case 'salad180':saladPreview(parts);break;
    case 'tri120':triZeroPreview(parts);break;
    case 'velta':veltaPreview(parts);break;
    default:throw new RangeError('Unknown CAD reference');
  }
  root.name=spec.label;
  for(const [finish,{p,n,c,i}] of batches){
    const geometry=new T.BufferGeometry();
    for(const [key,data] of [['position',p],['normal',n],['color',c]])
      geometry.setAttribute(key,new T.Float32BufferAttribute(data,3));
    geometry.setIndex(i);
    const clear=finish===glass;
    const material=new T.MeshStandardMaterial({vertexColors:true,roughness:clear?.18:.48,
      metalness:finish===metal?.35:.04,transparent:clear,opacity:clear?.17:1,depthWrite:!clear});
    const mesh=new T.Mesh(geometry,material);
    mesh.name=finish;mesh.castShadow=mesh.receiveShadow=!clear;root.add(mesh);
  }
  return root;
}

// Tridex v13. Leaves 512–695 frame, 737–902 panels, 1265/1297 independent heads.
function tridexPreview({block,rod,metal,glass,pane,rail,off,graphite,extrusion,fan,vents,tower}){
  const red=0xd60e00,frame=0x191919;
  for(const s of sides){
    const x=s*245;
    for(const z of [-154.5,235.5]){
      extrusion('y',500,20,x,331,z,frame);
      const f=z>0?1:-1;
      block(46,67,45,s*232,48.5,40.5+f*182.5,graphite);
      block(43,7.4,45,s*233.5,11.3,40.5+f*182.5,red);
      rod(19.5,19,s*231.5,9.5,40.5+f*179.5,off);
      block(10,35,20,s*260,331,z,graphite);
    }
    for(const y of [91,441,571]){
      extrusion('z',370,20,x,y,40.5,frame);
      if(y!==441)block(10,20,35,s*260,y,40.5,graphite);
    }
    block(20,7,35,x,584.5,40.5,graphite);
    block(3,473,383,s*259.5,331,40.5,pane,glass);
    block(241,473,3,s*120.75,331,247,pane,glass);
    for(const y of [114,331,548]){
      block(26.6,40,6.6,s*241.3,y,249.2,graphite);
      rod(3,2,x,y,253,rail,'z');
    }
    for(const y of [94.5,567.5])block(39,27,7,s*20,y,253,graphite);
    block(20,66,320,x,48.5,40.5,graphite);
    for(const z of [-19.5,100.5])fan(s*255.6,50,z,30,'x',0xc43527,s);
    block(164,66,20,s*141.5,48.5,235.5,graphite);
    vents(s*137,48,245.7,8,18);
    block(9,300,6.5,x,260,222.25,rail,metal);
    block(57,35.9,49,s*226.76,376.9,201,graphite);
    block(57,4,49,s*226.76,356.95,201,red);
    block(50,32,44,s*192,441,-138.67,red);
    block(46,40,51,s*232,436,216,graphite);
    block(55,41,47,s*223,436,-42,graphite);
    block(53,59,26,s*100,488,-34,off);
    tower(s*100,455.86,19.3,126.8,65.14,31.8,red);
  }
  for(const z of [-154.5,235.5]){
    for(const y of [91,571])extrusion('x',470,20,0,y,z,frame);
    block(35,7,20,0,584.5,z,graphite);
  }
  extrusion('y',330,20,0,266,-154.5,frame);
  extrusion('x',340,20,0,441,-150.5,frame);
  extrusion('x',430,20,0,441,-55.5,frame);
  block(400,12,8,0,441,-42.7,rail,metal);
  block(9,300,6.5,0,260,-141.25,rail,metal);
  for(const [x,z] of [[-213,203.5],[213,203.5],[0,-114.6]]){
    block(42.2,40.6,42.2,x,79.7,z,rail,metal);
    rod(4,333,x,231.5,z,rail);
  }
  block(33,40,85,0,375,-121,frame);
  extrusion('x',470,20,0,357.65,164.7,frame);
  extrusion('z',232,20,0,357.65,38.8,frame);
  block(254,6.35,254,0,378.83,79.7,0xf5f5f6,metal);
  block(254,1.5,254,0,382.75,79.7,off);
  block(254,.75,262,0,383.88,83.7,0xc88e07,metal);
  block(469,3,369,0,99.5,40.5,frame);
  block(483,473,3,0,331,-167,frame);
  block(483,3,383,0,583.5,40.5,pane,glass);
  block(430,66,20,0,48.5,-154.5,graphite);
  block(117,68,19,0,47,236,red);
  block(103,48,2,0,46,246,off);
  block(58,39,1,-13,46,247.5,0x303740);
  rod(14,7,33,46,250,graphite,'z');
  block(155,144,45,0,489,-191,graphite);
  block(135,73,7,0,496,-212.3,red);
  block(13,45.4,12,248.5,481,-164,graphite);
  for(const y of [471.61,490.41])rod(3,92,248.5,y,-210.5,rail,'z');
  block(13,34,4,248.5,481,-254.5,graphite);
}

// Legacy: the open front cross member (6) sits below the top rails. The
// outboard spool support (538) shifts the frame 48.5 mm left of centre.
function legacyPreview({T,emit,block,rod,metal,rail,off,mid,extrusion,fan,height,depth}){
  const frame=0x6c6b6b,cx=-48.5,cz=24;
  for(const s of sides){
    const x=cx+s*195,z=cz+s*195;
    for(const f of sides)extrusion('y',370,20,x,205,cz+f*195,frame);
    for(const y of [10,400]){
      extrusion('z',370,20,x,y,cz,frame);
      extrusion('x',370,20,cx,y===400&&s===1?340:y,z,frame);
      for(const f of sides)block(20,20,20,x,y,cz+195*f,frame,metal);
    }
    const sx=cx+156*s;
    block(42,40.6,42,sx,30.25,49,mid,metal);
    rod(4,333,sx,178,49,rail);
    for(const f of sides){
      const rz=49+75*f;
      rod(4,320,sx,201.25,rz,0xf5f5f6);
      for(const y of [33.6,371])block(59,39,20,sx+19*s,y,rz,mid);
      block(62,44,44,sx-18*s,274,49+60*f,mid);
      block(16,15,16,sx-51*s,299,49+60*f,rail,metal);
    }
    block(20,20,130,cx+133*s,273.5,49,rail,metal);
    for(const h of [380,420]){
      rod(4,320,cx+175*s,h,36,rail,'z');
      block(34,20,59,cx+158*s,h,29,mid);
    }
    block(35,60,11,cx+168*s,400,64,mid);
    block(79,30,63,cx+145*s,400,-149.5,mid);
    block(42,49,42,cx+139*s,362.5,-139,off);
    block(38,36,35,cx+175*s,400,205,mid);
    rod(8,13,cx+175*s,419,205,rail);
  }
  block(228.6,6.35,228.6,-48.7,308.67,49,0xf5f5f6,metal);
  block(228.6,1.02,228.6,-48.7,312.46,49,0xc69f4a,metal);
  block(215,136,60,29,74.2,-151,mid);
  block(215,115,30,-126,82.5,-166,rail,metal);
  fan(89,81,-181.5,30,'z',mid,-1);
  block(124,54,31,69,55,213,mid);
  block(58,38,3,53,60,230,off);
  rod(14.96,18,103,70,depth/2-9,off,'z');
  for(const h of [380,420])rod(4,320,cx,h,9.8,rail,'x');
  block(44,69,44,cx,405,21,mid);
  block(44,85,22,cx,464,30,mid);
  block(60,58,38,cx,393,64,mid);
  block(55,59,44,cx,452,57,mid);
  block(55,59,16,cx,452,87,0xffffff);
  block(60.58,66,12,cx,397,89.5,0xffffff);
  fan(cx,403,96,20);fan(cx,458,96,15);
  block(98,12,13,204.5,151,-167.5,mid);
  for(const y of [141.77,160.57])rod(2,86,209.5,y,-167.5,rail,'x');
  for(const x of [162.5,247.5])block(12,45,13,x,151,-167.5,mid);
  block(14,66.83,84.98,182.9,342,-depth/2+42.49,mid);
  block(41,46,46,159,351,-222,off);
  rod(25,16,194,351,-183,rail,'x');
  block(23,67,38,171,342,-180,mid);
  // Leaf 777 is the tallest part. Set the crown from the exported tube
  // bound, independently of the sampling of the curved centreline.
  const path=new T.CatmullRomCurve3([new T.Vector3(cx,503,36),new T.Vector3(-35,577,28),
    new T.Vector3(53,627,-61),new T.Vector3(153,580,-161),new T.Vector3(168,375,-179)]);
  const tube=new T.TubeGeometry(path,40,2,8,false);
  tube.computeBoundingBox();tube.translate(0,height-tube.boundingBox.max.y,0);
  emit(tube,0xdde0e3);
}

// Salad Fork 180: 15 mm extrusions (1–5, 45–74), three lead screws,
// green cowling (616), skirt and corner retainers (728–1016).
function saladPreview({block,rod,metal,glass,pane,rail,off,graphite,mid,extrusion,fan,vents,tower,width,depth,height}){
  const green=0x99e98d,al=0xa0a0a0,cx=-1.67,cz=-7.26;
  for(const s of sides){
    const x=cx+s*152.5,z=cz+s*167.5;
    for(const y of [67,452]){
      extrusion('x',290,15,cx,y,z,al);
      extrusion('z',320,15,x,y,cz,al);
    }
    for(const f of sides){
      const post=cz+f*167.5;
      extrusion('y',400,15,x,259.5,post,al);
      rod(9,9,cx+s*145.2,4.5,cz+f*160,graphite);
      block(28,51,28,cx+s*145,34.5,cz+f*160,green);
      block(15,46,101,x,37,cz+f*102,green);
      for(const y of [80,448]){
        block(41,41,9,cx+148.5*s,y,cz+179.5*f,green);
        block(9,41,39,cx+164.5*s,y,cz+162.5*f,green);
        rod(3,2,x,y,cz+185*f,rail,'z');
      }
      block(41,9,32,cx+148.5*s,464,cz+159*f,green);
    }
    extrusion('z',320,15,x,313,cz,al);
    block(7,4.8,250,x,303,-19,rail,metal);
    block(7,200,4.8,x,180.5,150.34,rail,metal);
    block(53.3,26.8,48,cx+s*134.35,226,128.46,green);
    block(65,11,65,cx+127.5*s,75,135,green);
    block(87,27,35,cx+116.5*s,313,-161.75,green);
    block(39,53,39,cx+114.5*s,275,-161.75,graphite);
    block(34,23,33,cx+138*s,303,-26.5,green);
    block(27,26,35,x,313,136,green);
    block(13,47,103,cx+153.5*s,36.7,cz,green);
    for(const f of sides)fan(cx+s*160.5,36.2,cz+28*f,20,'x',mid,s);
    block(95,46.5,15,cx+90*s,37.25,160.24,green);
    vents(cx+90*s,37,168,7,12);
    block(3,382,332,cx+164.1*s,259.5,cz,pane,glass);
  }
  extrusion('y',229,15,cx,189,cz-167.5,al);
  block(7,200,4.8,cx,180.5,-165,rail,metal);
  block(80,21,70,cx,70,-147,green);
  for(const [x,z] of [[-124.67,130.74],[121.33,130.74],[cx,-139.11]]){
    block(42.3,41,42.3,x,64,z,mid,metal);rod(4,185,x,177,z,rail);
  }
  block(38,26,64,cx,217,-130,green);
  extrusion('x',290,15,cx,216.88,95.46,al);
  extrusion('z',190,15,cx,216.88,-7.04,al);
  block(180,6.15,187.9,cx,235.46,11.51,al,metal);
  for(const s of sides)for(const f of sides)rod(4,8,cx+80*s,228.38,11.5+80*f,rail);
  extrusion('x',260,15,cx,312.9,-26.53,al);
  block(230,9,6.5,cx,313,-15.78,rail,metal);
  tower(cx,323.54,12.59,98.56,57.95,36.14,green);
  block(289,3,319,cx,73,cz,0x606060);
  block(300,380,3,cx,259.5,-186.36,0x606060);
  block(302,382,3,cx,259.5,171.84,pane,glass);
  block(305,3,335,.32,463.6,-8.76,pane,glass);
  block(33.5,56,9.5,width/2-16.75,260.5,172.5,green);
  rod(2.85,13.65,-width/2+6.825,452,-157,rail,'x');
  rod(2.85,41.65,-165.18,height-20.825,171.24,graphite);
  block(110,70,11,cx,424.5,-185.76,green);
  rod(5.94,9.5,cx,419.5,-depth/2+4.75,mid,'z');
  block(317,46,15,cx,37,-174.76,green);
  block(84,46,15,cx,37,160,green);
  block(84.4,39,29,cx,40,178.7,green);
  block(40,23,2,-16,43,194,mid);
  rod(10,11,17.58,46.35,depth/2-5.5,mid,'z');
  block(10,12,1,31,38,193.5,off);
}

// Tri-Zero Alpha 6. The clear panes belong to the raised, tapered top hat
// (1355–1363). The lower opening has corner hardware and a left pull.
function triZeroPreview({T,emit,block,rod,metal,glass,pane,rail,off,graphite,mid,
  extrusion,strut,fan,handle,tower,width,depth}){
  const green=0x008000,cz=31.16;
  for(const s of sides){
    const x=s*107.5;
    for(const f of sides){
      const z=cz+107.5*f;
      extrusion('y',200,15,x,175,z,green);
      rod(19,21,94*s,10.5,cz+94*f,graphite);
      block(43.2,4,42,s*93.4,23,cz+94*f,mid);
      block(f>0?56:43,50,95,s*(f>0?87:93.4),50,cz+f*67.5,graphite);
      for(const [y,h] of [[90,30],[291.5,63]]){
        block(33,h,5,s*102,y,cz+117*f,mid);
        block(5,h,33,s*116.5,y,cz+102*f,mid);
      }
      rod(4,9.65,s*(width/2-4.825),315.5,cz+f*92.5,graphite,'x');
      strut([112*s,323,cz+111*f],[100*s,388,cz+111*f],13,mid);
      strut([100*s,388,cz+111*f],[90*s,400,cz+111*f],12,mid);
    }
    for(const y of [82.5,267.5,315.5])extrusion('z',200,15,x,y,cz,green);
    extrusion('y',200,15,s*34.5,175,-24.34,green);
    block(4.8,7,150,s*97.6,267.5,44.16,rail,metal);
    block(7,150,4.8,x,165,128.76,rail,metal);
    block(7,150,4.8,s*34.5,165,-14.44,rail,metal);
    block(12.4,212.2,6,s*92.8,151.4,127.66,off);
    block(22,26,20,s*95,227,123,mid);
    for(const y of [287,296])block(3,6,210,s*109,y,cz,0x472703);
    block(61,48,50,s*84.5,299,-58.84,mid);
    block(35,54,35,s*82.5,250,-64.34,graphite);
    fan(s*115.5,50,cz,20,'x',mid,s);
    block(15,50,40,x,50,cz,graphite);
    block(14,14,220,s*94,401,cz,mid);
    block(181,14,14,0,401,cz+s*111,mid);
    block(200,73,2,0,359,cz+s*116,pane,glass);
    emit(new T.BoxGeometry(2,73,207).rotateZ(s*.175).translate(s*109.59,359.08,cz),pane,glass);
  }
  block(181,2,212,0,405,cz,pane,glass);
  for(const [y,z] of [[82.5,138.66],[82.5,-39.34],[267.5,-39.34],[289.5,-24.04]])
    extrusion('x',200,15,0,y,z,green);
  block(150,6.5,9,1,300.25,-24.04,rail,metal);
  block(36,37,28,-9,300,-21.54,graphite);
  tower(-10.03,298.02,6.92,92.83,53,36.49,mid);
  block(118,50,14.5,0,50,138.91,graphite);
  block(230,170,3,0,177.23,-33.35,graphite);
  block(212,248,3,0,199.61,-85.42,graphite);
  block(209,3,172,0,82.5,50.16,graphite);
  block(102,30.8,22.5,7,227,-15.99,graphite);
  extrusion('x',200,15,0,221.7,111.26,0x056e11);
  extrusion('z',100,15,0,221.7,46.67,0x056e11);
  block(100,1.5,100,0,240.45,69.76,0xe77108);
  block(120,6.15,120,0,244.28,69.76,0xeff0f1,metal);
  block(120,1.5,120,0,248.1,69.76,rail);
  block(120,.5,125,0,249.1,72.26,graphite,metal);
  for(const x of [-48,48])rod(3,12,x,235,111,rail);
  handle(-95.5,177.04,depth/2,mid);
  for(const z of [-83,-depth/2+3])block(9,39.4,6,110,185.35,z,mid);
  for(const y of [175.95,194.75])rod(2.1,91,110,y,-127.66,rail,'z');
}

// Doron Velta R2 frame. The six links (67, 78, 147, 158, 227, 238)
// terminate at the supplied bearings. This export contains no toolhead.
function veltaPreview({T,emit,block,rod,profile,metal,glass,pane,rail,off,graphite,
  mid,strut,handle,width,depth,height}){
  const cx=width/2-176.72,cz=depth/2-143.26,red=0xc00000,trim=0x464646;
  // The spool arm and the rear Bowden bracket shift the centre of the
  // triangular frame away from the centre of the rectangular envelope.
  const cap=[[-171.59,88],[-24,-173],[-11,-184.29],[11,-184.29],[24,-173],
    [171.59,88],[171.59,102],[151,117.21],[-151,117.21],[-171.59,102]];
  for(const y of [20.6,106.6,532.6,621.6])
    profile(cap,3,cx,y,cz,y===20.6?mid:graphite,true);
  for(const s of sides){
    rod(2.85,4.65,cx+s*148.75,height-2.325,cz+85.86,rail);
    rod(19.5,19,cx+s*138.7,9.5,cz+80.06,off);
    // Opposite corner cheeks (16, 90) project beyond the top panel.
    block(28.17,60.8,34.36,cx+s*(176.72-28.17/2),s>0?589.7:49.4,cz+42.07,0xa0a0a0,metal);
  }
  rod(19.5,19,cx,9.5,cz-160.18,off);
  for(const [y,h,r,c] of [[127.35,1.5,85,0xa24100],[130.6,5,100,0xf5f5f6],
    [133.85,1.5,99.7,0x272727],[135.1,1,100,0xf4e5a7]])rod(r,h,cx,y,cz,c,'y',metal,48);
  for(let j=0;j<3;j++){
    const a=j*2*pi/3;
    function place(g,x,y,z,c,finish){
      emit(g.translate(x,y,z).rotateY(a).translate(cx,0,cz),c,finish);
    }
    function bar(w,h,d,x,y,z,c,finish){
      place(new T.BoxGeometry(w,h,d),x,y,z,c,finish);
    }
    function joint(x,y,z){
      return [cx+x*Math.cos(a)+z*Math.sin(a),y,cz+z*Math.cos(a)-x*Math.sin(a)];
    }
    // Front and two slanted sides. The opposite tower is drawn in the
    // same local coordinates so all three pairs of ball links converge.
    for(const y of [95.1,544.1])bar(235,20,40,0,y,97.21,graphite,metal);
    bar(252,423,3,0,319.6,115.49,pane,glass);
    for(const y of [52.5,586.7]){
      bar(229,66.8,20,0,y,107.21,trim);
      for(let k=-5;k<=5;k++)for(const s of sides)
        place(new T.CylinderGeometry(8.9,8.9,1,6).rotateX(pi/2),k*19+s*4.5,y+s*9,117.42,off);
      for(const s of sides)bar(28,60.8,4,s*112,y,119,mid,metal);
    }
    bar(20,500,20,0,319.55,-162.29,graphite,metal);
    bar(9,350,6.5,0,j===1?343.1:348,-149.04,rail,metal);
    bar(13.48,530.6,9,0,327.5,-131.23,off);
    bar(43.2,42.9,15.5,0,436.53,-134.46,trim);
    for(const s of sides){
      const upper=joint(s*27.6,430.84,-127.42),lower=joint(s*27.6,279.16,-32.42);
      strut(upper,lower,6,0x191919,true);
      strut(joint(s*27.6,448,-138),joint(s*27.6,415,-117.5),9,rail,true);
      strut(joint(s*27.6,295,-42.4),joint(s*27.6,262,-21.7),9,rail,true);
    }
    bar(64,9,14,0,448,-136,trim);
    bar(70,37,34,0,126.5,-116,red);
    bar(64,37,34,0,512.5,-122,red);
    bar(52,7.4,42,0,15.3,-158,red);
    // Corner covers narrow towards each tip of the triangular cap.
    for(const [y,h,c] of [[63.5,89,trim],[182,148,trim],[321,130,j===0?trim:red],
      [458.55,145.1,trim],[575.6,89,trim]]){
      bar(30,h,31,0,y,-168,c);
      for(const s of sides)
        place(new T.BoxGeometry(13,h,54).rotateY(s*pi/6),s*22,y,-155,c);
    }
  }
  handle(cx-121.54,319.6,depth/2,trim);
  for(const y of [182.2,458.71])block(21,23,14,cx+118,y,cz+120,red);
  block(128,20,24,cx,544.16,cz-163,graphite);
  block(17,20,76,cx,544.16,-depth/2+38,graphite);
  strut([-width/2+5,550,cz-105],[cx-98,550,cz-46],9,trim);
  block(10,32,10,-width/2+5,550,cz-105,trim);
}
