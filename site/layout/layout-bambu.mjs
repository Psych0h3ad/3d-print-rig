import {perchCatalog,buildPerch} from './layout-panda.mjs?v=0e6e4ed7ef5c27ee4005';
import {createModelParts,lidSections} from './layout-model-parts.mjs?v=74993db94ac412264eb6';
// Original static layout references in mm, Y up, +Z front. No vendor geometry.
// The catalog follows Bambu Studio's BBL machine_model_list. Sizes refer to the
// product envelope, not the working clearance or a printable assembly.
const specs=(slug,page='specs')=>'https://bambulab.cn/zh-cn/'+slug+'/'+page;
const guide='https://cdn1.bambulab.com/documentation/quick-start-2024-01-17/Quick-Start-';
const xGuide=guide+'X1%26X1C_en.pdf#page=14';
const amsManual='https://csm.bblcdn.com/hub/';
export const BAMBU=Object.freeze([
  ['a1-mini','A1 mini',347,315,365,specs('a1-mini','tech-specs')],
  ['a1','A1',465,410,430,specs('a1','tech-specs')],
  ['a2l','A2L',544,529,505,specs('a2l')],
  ['p1p','P1P',386,389,458,'https://public-cdn.bambulab.com/store/bambulab-P1P-tech-specs.pdf'],
  ['p1s','P1S',389,389,458,guide+'P1S_en.pdf#page=14'],
  ['p2s','P2S',392,406,478,specs('p2s')],
  ['p3c','P3C',413,538,540,specs('p3c','faq')],
  ['x1','X1',389,389,457,xGuide],
  ['x1c','X1 Carbon',389,389,457,xGuide],
  ['x1e','X1E',389,389,457,'https://cdn1.bambulab.com/x1e/spec/Bambu%20Lab%20X1E%20Technical%20Specification.pdf'],
  ['x2d','X2D',392,406,478,specs('x2d')],
  ['h2s','H2S',492,514,626,specs('h2s','tech-specs')],
  ['h2d','H2D',492,514,626,specs('h2d','tech-specs')],
  ['h2d-pro','H2D Pro',492,514,626,'https://www.brule.co.jp/learn/wp-content/uploads/2025/10/Bambu-Lab-H2D-Pro-Tech-Spec.pdf'],
  ['h2c','H2C',492,514,626,specs('h2c')],
  ['h3c','H3C',493,571,587,specs('h3c','faq')],
  ['p3c-combo','P3C + AMS 3P',413,538,935,specs('p3c','faq')],
  ['h3c-combo','H3C + AMS 3H',493,571,1016,specs('h3c','faq')],
  ['ams','AMS',368,283,224,'https://us.store.bambulab.com/products/ams'],
  ['ams-lite','AMS lite',397,208,342,amsManual+'54c0cbecaa5f428b8dd3b09b69f7bc39.pdf#page=48'],
  ['ams-2-pro','AMS 2 Pro',372,280,226,'https://store.bblcdn.com/s3/default/02bc9c24b207476a9608a314b8039509/AMS_2_Pro-EN.pdf'],
  ['ams-3p','AMS 3P',405,505,425,specs('p3c','faq')],
  ['ams-3h','AMS 3H',480,562,460,specs('h3c','faq')],
  ['e1','E1 Air Purifier',182,261,345.5,amsManual+'3a9dc502d7c64b20a8391d0c3113fe76.pdf#page=17'],
].map(([variant,name,width,depth,height,sourceURL])=>Object.freeze({
  id:'bambu-'+variant,label:'Bambu Lab '+name,variant,family:'bambu',available:true,
  category:variant==='e1'?'air-purifier':variant.startsWith('ams')?'filament-system':'printer',sourceURL,
  dimensionsMm:Object.freeze({width,depth,height}),
})));
export const PANDA_PERCH=perchCatalog(BAMBU);
export const getBambu=id=>BAMBU.find(row=>row.id===id)??PANDA_PERCH.find(row=>row.id===id);

const ink=0x171b20,black=0x090c11,graphite=0x33383e,grey=0x606469,pearl=0xe2e4e5,
  white=0xf7f8fa,steel=0xadb5ba,alloy=0xc7cbd0,green=0x45d184,gold=0xd9a952,
  tint=0x354052,amber=0xffaa2b;
// Bake the individual primitives once in metres. One shared draw per finish,
// including the display backlight and the clear covers, even on dual-bank AMS.
export function createBambuModel(T,row){
  if(getBambu(row.id)?.variant!==row.variant)throw new RangeError('Unknown Bambu Lab model');
  const kit=getBambu(row.id).perch;
  if(kit){
    const host=getBambu(kit.base),root=createBambuModel(T,host),rack=buildPerch(T,kit);
    root.name=row.label;
    rack.position.y=Math.fround((host.dimensionsMm.height-kit.inset)*.001);
    root.add(rack);
    for(let i=0;i<kit.count;i++){
      const feeder=createBambuModel(T,getBambu('bambu-'+kit.ams));
      feeder.position.set((i-(kit.count-1)/2)*(kit.h2?.378:.376),rack.position.y+Math.fround(kit.height*.001),kit.feedZ*.001);
      root.add(feeder);
    }
    return root;
  }
  const root=new T.Group(),batches=new Map();
  root.name=row.label;
  const {width:W,height:H,depth:D}=row.dimensionsMm;
  const key=row.variant,model=key.replace('-combo','');
  const h2=model.startsWith('h2');
  const {vec,polymer,metal,light,glass,emit,block,rod,hose,printSurface,shadeChamber,keepGlazing,profile}=createModelParts(T,batches);
  const lettering=[],spoolDetail=[];
  function mark(text,x,y,z,col,size=1.8,side=0){
    // Keep lettering on its original panel even at macro zoom.
    const length=(side?8:h2&&text.startsWith('H2')?text.length+3:text.length)*4*size,top=260+lettering.length*34;
    if(top>478)throw new Error('Panel lettering overflow');
    const label=text==='BAMBU'?'Bambu Lab':text.replace('CARBON','Carbon').replace('PRO','Pro');
    const width=Math.min(482,Math.ceil(label.length*20)+(h2&&label.startsWith('H2')?48:0));
    lettering.push({label,top,width});
    const g=new T.PlaneGeometry(length,(side||text==='BAMBU'?5.25:6)*size);
    if(side)g.rotateY(side*Math.PI/2);
    emit(g.translate(x+(side?0:length/2),y,z),col,light,[width,top,32]);
  }
  // Draw our own status panel. The white gutter is sampled by the LEDs in
  // the same batch. No network font, imported firmware art or live telemetry.
  let displayType=null;
  function panelMap(){
    if((!displayType&&!lettering.length)||typeof document==='undefined')return null;
    const sheet=document.createElement('canvas');
    sheet.width=512;sheet.height=512;
    const ctx=sheet.getContext('2d');
    if(!ctx)return null;
    const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
    const text=(t,x,y,size,c)=>{ctx.font='600 '+size+'px Arial';ctx.fillStyle=c;ctx.fillText(t,x,y);};
    const active='#55d398',muted='#a8b0b6',fg='#eef1f2';
    function glyph(index,x,y,s,c){
      ctx.save();ctx.translate(x,y);ctx.scale(s,s);
      ctx.strokeStyle=c;ctx.fillStyle=c;ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=1.8;
      const join=pts=>{ctx.beginPath();for(const p of pts)ctx.lineTo(...p);ctx.stroke();};
      const ring=(x,y,r)=>{ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.stroke();};
      if(index===0){
        join([[-10,-4],[0,-10],[10,-4],[0,2],[-10,-4],[-10,5],[0,11],[10,5],[10,-4]]);
        join([[0,2],[0,10]]);
      }else if(index===1){
        ring(0,0,9);ring(0,0,3);join([[0,9],[11,9]]);
      }else if(index===2){
        for(let i=0;i<3;i++){
          const x=i*8-8,y=i===1?-4:3;
          join([[x,-9],[x,y-2.5]]);ring(x,y,2.4);join([[x,y+2.5],[x,9]]);
        }
      }else if(index===3){
        join([[-10,-7],[-3,-7],[-1,-4],[10,-4],[10,8],[-10,8],[-10,-7]]);
      }else{
        ring(0,0,6);ring(0,0,2);
        for(let k=0;k<8;k++){ctx.rotate(Math.PI/4);join([[0,6],[0,9]]);}
      }
      ctx.restore();
    }
    if(displayType==='e1'){
      rect(0,0,244,244,'#12181a');
      text('FDM',144,45,27,fg);
      text('0',13,165,117,'#434848');text('25',80,165,117,'#2ff982');
      text('PM2.5',139,211,24,active);
      for(let j=0;j<3;j++)rect(24+18*j,204-8*j,10,11+8*j,fg);
    }else if(displayType==='h2'){
      // Original illustration for the H2 control panel, not live readings.
      rect(0,0,486,256,'#0c0e10');
      rect(5,6,48,244,'#181b1f');
      for(let j=0;j<5;j++)glyph(j,29,30+49*j,.96,j===2?active:muted);
      rect(5,112,3,31,active);
      text('Control',73,31,18,fg);
      text('Motion',308,31,16,muted);
      for(let i=0;i<4;i++)rect(430+i*6,26-3*i,4,4+i*3,fg);
      for(let i=0;i<4;i++){
        const a=i*Math.PI/2;
        ctx.beginPath();ctx.arc(174,139,89,a-.75,a+.75);
        ctx.arc(174,139,43,a+.75,a-.75,true);ctx.closePath();
        ctx.fillStyle='#24282c';ctx.fill();
        ctx.save();ctx.translate(174+66*Math.cos(a),139+66*Math.sin(a));ctx.rotate(a);
        ctx.beginPath();ctx.moveTo(-4,-6);ctx.lineTo(4,0);ctx.lineTo(-4,6);
        ctx.strokeStyle='#d3d7d8';ctx.lineWidth=2.7;ctx.stroke();ctx.restore();
      }
      ctx.fillStyle='#183529';ctx.beginPath();ctx.arc(174,139,37,0,Math.PI*2);ctx.fill();
      glyph(0,174,139,1.55,active);
      for(const [j,title] of ['Z','E'].entries()){
        const x=302+j*85;
        rect(x,51,73,174,'#212429');rect(x,106,73,63,'#191c20');
        text('+',x+27,88,26,fg);text(title,x+28,145,21,muted);
        rect(x+29,197,15,2,fg);
      }
    }else if(displayType==='mini'){
      rect(0,0,329,256,'#0b0d0f');
      rect(28,20,264,187,'#171c21');
      text('Ready',42,40,12,muted);
      for(let j=0;j<4;j++)rect(258+4*j,37-j*2,2,j*2+2,fg);
      rect(42,51,236,1,'#32383d');
      glyph(0,160,84,1.6,fg);
      ctx.textAlign='center';
      text('Print files',160,126,15,fg);
      for(const [i,title] of ['Filament','Control','Settings'].entries()){
        const x=80+80*i;
        glyph([1,2,4][i],x,162,.9,i===1?active:muted);
        text(title,x,189,11,fg);
      }
      text('Bambu Lab',160,240,18,'#dbdbdb');
      ctx.textAlign='left';

    }else if(displayType==='pad'){
      for(const [n,line] of ['PLA       0.4 mm','Nozzle     22 C','Bed        21 C','Ready'].entries())
        text(line,21,52+n*59,43,'#bde9e6');
    }else{
      rect(0,0,54,256,'#21292d');
      for(let i=0;i<5;i++)glyph(i,27,30+i*49,1.09,i?muted:active);
      rect(0,12,4,36,active);
      text('PLA',75,33,19,fg);text('0.4 mm',132,33,18,muted);
      for(let i=0;i<4;i++)rect(436+i*7,27-4*i,4,4+i*4,fg);
      rect(74,52,169,139,'#263034');
      const poly=(pts,c)=>{ctx.fillStyle=c;ctx.beginPath();for(const [x,y] of pts)ctx.lineTo(x,y);ctx.closePath();ctx.fill();};
      poly([[99,148],[154,122],[218,145],[161,174]],'#56646a');
      for(let j=0;j<3;j++){
        const y=129-j*23,x=125+j*6,w=34-j*6;
        poly([[x,y-17],[159,y],[159,y+19],[x,y+3]],'#96c9b5');
        poly([[159,y],[159+w,y-17],[159+w,y+3],[159,y+19]],'#4a9585');
        poly([[x,y-17],[159,y-33],[159+w,y-17],[159,y]],'#d1f5e5');
      }
      text('64%',269,98,40,fg);text('28 min',367,97,18,muted);
      text('Nozzle',269,139,19,muted);text('220 C',378,139,19,fg);
      text('Bed',269,177,19,muted);text('55 C',378,177,19,fg);
      rect(75,214,383,9,'#455359');rect(75,214,245,9,active);
    }
    rect(490,0,22,512,'white');
    for(const {label,top,width} of lettering){
      ctx.fillStyle='#fff';ctx.font='600 25px Arial';ctx.textAlign='center';
      if(h2&&label.startsWith('H2')){
        ctx.textAlign='left';ctx.font='bold 13px Arial';
        ctx.fillText('Bambu',0,top+14,38);ctx.fillText('Lab',0,top+27,38);
        ctx.font='bold italic 27px Arial';
        ctx.fillText(label,44,top+26,width-45);
      }else ctx.fillText(label,width/2,top+26,width-2);
    }
    const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;
    map.anisotropy=4;return map;
  }
  function screen(x,y,z,w,tilt,pad=false){
    root.userData.panelCenter=[x*.001,y*.001,z*.001];
    const u=w/100,h=pad?28:56,cs=Math.cos(tilt),sn=Math.sin(tilt);
    function rect(a,b,d,dx,dy,dz,c,r=0,mat=polymer){
      block(a*u,b*u,d*u,x+dx*u,y+(dy*cs+dz*sn)*u,z+(dz*cs-dy*sn)*u,c,mat,r*u,'z',tilt);
    }
    rect(100,h,12,0,0,0,graphite,4);
    rect(pad?61:97,h-3,1,pad?-18:0,0,6.5,black,2);
    if(pad){
      for(const [r,d,c] of [[10.8,8,0x25282a],[9.9,8.8,0x646566],[5.3,9,0x242729],[4.5,10,steel]])
        rod(r*u,2*u,x+31*u,y,z+d*u,c,'z',polymer,28);
      for(let k=0;k<4;k++){
        const a=k*Math.PI/2;
        emit(new T.BoxGeometry(.7*u,4.3*u,.6*u).rotateZ(a+.78)
          .translate(x+u*(31-5.4*Math.sin(a+.78)),y+5.4*u*Math.cos(a+.78),z+10*u),graphite);
      }
      for(const dx of [16,45]){
        rod(2.91*u,2*u,x+dx*u,y+8*u,z+7*u,ink,'z');
        rod(2.4*u,2*u,x+dx*u,y+8*u,z+8*u,grey,'z');
      }
    }
    displayType=pad?'pad':'touch';
    const g=new T.PlaneGeometry((pad?53:88)*u,(pad?20:44)*u);
    g.rotateX(-tilt).translate(x-(pad?18:0)*u,y+7.3*sn*u,z+7.3*cs*u);
    emit(g,white,light,[486,0,256]);
  }
  // The open A-series carriage has a narrow face, a braced rear yoke
  // and two air outlets that sweep in from the sides below the cover.
  function aCarriage(x,y,z){
    const face=z+30;
    const rib=(ax,ay,az,bx,by,bz,w,t,c)=>{
      const a=vec(x+ax,y+ay,z+az),b=vec(x+bx,y+by,z+bz);
      const g=new T.BoxGeometry(w,a.distanceTo(b),t);
      g.applyQuaternion(new T.Quaternion().setFromUnitVectors(vec(0,1,0),b.clone().sub(a).normalize()));
      emit(g.translate(...a.lerp(b,.5).toArray()),c);
    };
    block(36,40,29,x,y+2,z-6,0x74767b,metal,3);
    block(32,28,10,x,y,z-21,steel,metal,3);
    block(34,49,22,x,y+12,z+9,steel,metal,3);
    block(37,52,12,x,y+12,z+18,ink,polymer,4);
    block(37,53,7,x,y+12,z+21,0x9fa2a1,polymer,3);
    const windowX=x+4;
    profile([[-15,38],[15,38],[17,35],[17,-11],[15,-14],
      [12,-14],[12,-12],[10,-12],[10,-14],[-10,-14],
      [-10,-12],[-12,-12],[-12,-14],[-15,-14],[-17,-11],[-17,35]],
      6,x,y,face-3,0xf3f3f1,false,.55,[4,13,10.3]);
    for(const s of [-1,1]){
      const xx=x+s*20;
      block(4,45,11,xx,y+8,z+15,0xb0b3b5,metal,1.5);
      block(4,6,38,xx,y+45,z-4,pearl,polymer,2,'x');
      block(4,32,6,xx,y+31,z-20,pearl,polymer,2,'x');
      block(4,5,36,xx,y+16,z-4,pearl,polymer,2,'x');
      rib(s*20,17,-16,s*20,44,11,4,5,pearl);
      block(5,12,9,xx,y+39,z+11,steel,metal,2);
      for(const k of [0,1]){
        rod(k?1.5:2.4,k?1:2,xx,y+40,z+16+k,k?ink:alloy,'z',metal,12);
        rod(k?1.7:2.7,k?1:2,xx+s*(2+k),y+41,z+9,k?ink:alloy,'x',metal,12);
      }
      for(let j=0;j<4;j++)block(3,1.1,6,xx,y-9+j*2.7,z+20,graphite);
      // Molded lower duct and inner lip.
      const outlet=new T.Shape();
      outlet.moveTo(8,-28);outlet.lineTo(22,-28);outlet.quadraticCurveTo(24,-28,24,-25);
      outlet.lineTo(22,-15);outlet.lineTo(13,-15);outlet.lineTo(7,-24);
      outlet.quadraticCurveTo(6,-28,8,-28);
      const g=new T.ExtrudeGeometry(outlet,{depth:32,bevelEnabled:true,bevelSegments:2,bevelSize:.9,bevelThickness:.9,curveSegments:4});
      if(s<0)g.rotateY(Math.PI);
      emit(g.translate(x,y,z+(s>0?-8:24)),0x393b3c);
      block(9,2,17,x+s*12,y-29,z+12,ink,polymer,.95);
      // Recessed mouths with a narrow lower lip on either side of the tip.
      block(12,5,1,x+s*15,y-24,z+25,0x111214,polymer,2);
      block(10,.8,.7,x+s*15,y-26,z+25.5,grey,metal);
      for(const n of [-1,1])block(.65,4,.8,x+s*15+n*2,y-24,z+25.45,0x54575b);
      block(2,17,9,xx,y-8,z+3,grey,metal);
    }
    block(16,10,17,x,y-19,z+11,ink,polymer,2);
    rod(6,2,x,y-24,z+11,graphite);
    emit(new T.CylinderGeometry(3.6,.7,4,12).translate(x,y-27,z+11),gold,metal);
    for(const [r,d,c] of [[10.1,-5,0xb4b6b7],[9.5,-4,0x797c80],[8.7,-3,ink],[5.5,-2,0x252727],[2.1,-1,steel]])
      rod(r,1.1,windowX,y+13,face+d,c,'z',metal,40);
    // Three lobes of the visible feed indicator.
    for(let i=0;i<3;i++){
      const a=i*2*Math.PI/3;
      const lobe=new T.Shape();
      lobe.absarc(0,0,7.8,a+.12,a+1.43);
      lobe.absarc(0,0,4.9,a+1.33,a+.35,true);
      emit(new T.ShapeGeometry(lobe,15).translate(windowX,y+13,face-1.3),0xffb733,metal);
    }
    mark('BAMBU',x-12.5,y-6,face+.15,graphite,1.25);
    // Fine register marks on the front cover and a knurled locator.
    for(const k of [-1,1]){
      rod(1.4,.4,x+k*14.5,y+34,face-.38,0xbbbdbd,'z',metal,12);
      rod(.76,.4,x+k*14.5,y+34,face-.17,grey,'z');
      block(.8,5.5,.6,x+k*14.8,y-9,face-.03,0xd8d9d8,polymer,.3);
    }
    for(const [a,b] of [[27,18],[29,12]])block(b,.65,.32,x-9+b/2,y+a,face+.06,0xa2a6aa);
    emit(new T.TorusGeometry(10.1,.62,6,48).translate(windowX,y+13,face-.12),alloy,metal);
    rod(1.47,.5,windowX,y+13,face-.36,grey,'z',metal,6);
    block(1.1,4,.5,windowX,y+11,face-.71,0x858a90,metal);
    mark('BAMBU',x+10,y-23,z+25.1,alloy,.56);
    block(18,5,20,x-1,y+41,z+12,0xd5d6d5,polymer,2);
    rod(6,7,x-2,y+46,z+12,steel);
    rod(6.5,24,x-2,y+59,z+12,pearl,'y',polymer,24);
    rod(6.6,2,x-2,y+71,z+12,graphite,'y',polymer,24);
    for(const q of [-1,1])for(const k of [-1,1])rod(2.1,2,x-2+q*2.65,y+72,z+12+k*2.65,ink);
    for(let j=0;j<3;j++)block(2,.9,1,x-2,y+54+5*j,z+18,grey);
    block(15,14,19,x+9,y+49,z-8,pearl,polymer,2);
    rod(5,8,x+9,y+58,z-9,graphite);
    rod(3,7,x+9,y+64,z-9,ink);
    block(5,26,6,x-22,y+26,z+14,0x878a8f,metal,2,'x');
  }
  function springSheet(x,top,z,size,mini=false){
    const a=size/2,wide=model.startsWith('h');
    // Traverse the rear (wiping edge) from left to right, then the pull
    // edge right to left. The H sheet has two shoulders instead of a tab.
    const back=wide?[[-a+34,-a],[-a+39,-a+4],[a-39,-a+4],[a-34,-a]]:
      mini?[[-56,-a],[-51,-a-6],[-29,-a-6],[-24,-a],[24,-a],[29,-a-6],[51,-a-6],[56,-a]]:
      [[-32,-a],[-25,-a-8],[25,-a-8],[32,-a]];
    const front=wide?[[a-3,a+10],[56,a+10],[43,a],[-43,a],[-56,a+10],[-a+3,a+10]]:
      [[a-3,a+10],[-a*.37,a+10],[-a*.37-9,a],[-a+3,a]];
    profile([[-a,-a+3],[-a+3,-a],...back,[a-3,-a],[a,-a+3],
      [a,a+7],...front,[-a,wide?a+7:a-3]],.9,x,top-.45,z,0x957443,true);
    if(!wide&&!mini)block(36,.15,3,x,top+.07,z-a-4,steel,metal);
    // Registration marks on the exposed lip, clear of the heater below.
    for(const side of wide?[-1,1]:[1]){
      for(let j=0;j<3;j++)block(j===1?9:3,.2,4,x+side*(a-10-8*j),top+.09,z+a+5,pearl);
    }
    block(wide?55:a*.9,.18,3,x+(wide?a*.63:7),top+.08,z+a+5,0x685a45,metal);
  }
  function aPlate(x,y,z,size){
    const a=size/2;
    block(size-15,5,size-17,x,y-7,z,ink,polymer,6,'y');
    block(size-4,3,size-6,x,y-3.6,z,0x333437,polymer,5,'y');
    block(size,1.6,size,x,y-1.15,z,steel,metal,3,'y');
    block(size-2,.18,size-2,x,y-.35,z,ink,metal,3,'y');
    springSheet(x,y+.635,z,size-1,key==='a1-mini');
    block(38,2,11,x,y-2,z-a-4,steel,metal,2,'y');
    for(const s of [-1,1]){
      block(18,5,8,x+s*(a-15),y-1.8,z-a-3,graphite,polymer,1.6,'y');
      block(1,.25,14,x+s*(a-3),y+.8,z-a+11,grey);
      block(4,4,8,x+s*14,y-1,z-a-4,ink,polymer,1.4);
      block(9,.26,.6,x+s*(a-9),y+.79,z+a-5,steel);
      // Steel spring sheet above the heater, with two bearing pads below.
      block(18,4,16,x+s*(a-25),y-10,z+a-25,graphite,polymer,2,'y');
      rod(6,2,x+s*(a-25),y-13,z+a-25,alloy);
      rod(3,2,x+s*(a-25),y-15,z+a-25,ink,'y',metal,6);
    }
    if(key==='a1-mini')for(let j=0;j<13;j++)block(1.2,.3,9,x+(j-6)*1.9,y-.23,z-a-5,0xb5b8ba);
    // Print markings use the same local atlas as the screen and bezel.
    for(const [text,dx,dz,angle] of [['Bambu Textured PEI Plate',-a+5,-a+50,Math.PI/2],['Bambu Lab',a-27,a-5,0]]){
      const top=260+lettering.length*34,width=text.length*18;
      lettering.push({label:text,top,width});
      const g=new T.PlaneGeometry(text.length*1.94,3.8);
      emit(g.rotateZ(angle).rotateX(-Math.PI/2).translate(x+dx,y+.82,z+dz),white,light,[width,top,32]);
    }
    const t=new T.Shape();
    t.moveTo(-3,0);t.lineTo(3,0);t.lineTo(0,5);t.closePath();
    emit(new T.ShapeGeometry(t).rotateX(-Math.PI/2).translate(x+a-8,y+.9,z+a-5),steel);
  }

  function blower(x,y,z,r){
    const disc=(a,l,d,c,m=polymer)=>rod(a*r,l,x,y,z+d,c,'z',m,28);
    disc(1.08,2,1,grey,metal);disc(1,2,2,ink);disc(.9,2,2.3,black);
    const vanes=13;
    for(let j=0;j<vanes;j++){
      const a=2*Math.PI*j/vanes;
      const blade=new T.BoxGeometry(r*.126,r*.57,1.1).rotateZ(a-.4);
      emit(blade.translate(x-Math.sin(a)*r*.59,y+Math.cos(a)*r*.59,z+3.8),0x50545a,metal);
    }
    disc(.4,1.3,4,graphite,metal);disc(.206,1.4,4.4,grey);
    for(const f of [.44,.86])
      emit(new T.TorusGeometry(f*r,.67,4,f<.5?16:24).translate(x,y,z+5),graphite);
  }
  function tool(x,y,z,dual){
    root.userData.toolCenter=[x*.001,y*.001,(z+27)*.001];
    const shroud=dual||h2;
    const w=dual?79:58;
    block(w-2,57,40,x,y+2,z,ink,polymer,5);
    block(w-8,8,22,x,y+33,z+12,graphite,polymer,2);
    if(shroud){
      // Faceted dark front insert over the finned hotends.
      const r=w/2-9;
      for(const sign of [-1,1]){
        profile([[0,24],[9,19],[8,-8],[0,-19]].map(([a,b])=>[a*sign,b]),
          29,x+sign*(r-1),y+4,z+7,0x73767b,false,.8);
      }
      profile([[-r+6,35],[r-6,35],[r,29],[r,-11],[r-6,-16],
        [-r+6,-16],[-r,-11],[-r,29]],12,x,y,z+24,0x484e56,false,1);
      profile([[-r+7,32],[r-7,32],[r-3,28],[r-3,-9],[r-8,-13],
        [-r+8,-13],[-r+3,-9],[-r+3,28]],1,x,y,z+30.5,0x1c2026);
      for(const side of [-1,1])rod(1.6,1,x+side*(r-8),y+26,z+31,grey,'z');
      for(const sign of [-1,1]){
        block(3,14,1,x+sign*(r-9),y+13,z+31.3,0x2d3238);
        rod(2,1,x+sign*6,y+15,z+31.1,0x14161a,'z');
        block(1.4,2.1,.7,x+sign*6.4,y+15.4,z+31.65,0x596575,metal);
      }
      block(9,4,1,x,y+8,z+31,0x111214,polymer,1);
      mark('BAMBU',x-10,y-5,z+31.25,pearl,1);
      for(const dx of dual?[-15,15]:[0]){
        rod(3,16,x+dx,y+38,z+10,grey);
        block(21,23,7,x+dx,y-28,z+22,0x23252a,polymer,3);
        for(let j=0;j<4;j++)block(18,1,2,x+dx,y-19-2*j,z+26,0x62666c,metal);
        for(let j=-1;j<=1;j++)block(1,4,1,x+dx+2.4*j,y-32,z+25.9,0xe29e4f);
      }
    }else{
      // The fan sits inside the circular opening, behind the return lip.
      const cover=model.startsWith('p')?0x3a3d42:0xe0e0df;
      profile([[-20,34],[20,34],[25,31],[27,26],[27,-23],[24,-27],
        [-24,-27],[-27,-23],[-27,26],[-25,31]],13,x,y,z+24,cover,false,1.2,[0,-3,18]);
      blower(x,y-3,z+20,14);
      emit(new T.TorusGeometry(16.4,.8,5,32).translate(x,y-3,z+29),graphite,metal);
      mark('BAMBU',x-11,y+22,z+30.8,model.startsWith('p')?alloy:ink,1.08);
    }
    for(const dx of dual?[-15,15]:[0]){
      block(19,15,22,x+dx,y-34,z+10,ink,polymer,3);
      rod(6,3,x+dx,y-43,z+10,steel);
      emit(new T.CylinderGeometry(4,1,6,12).translate(x+dx,y-47,z+10),gold,metal);
    }
    for(const sign of [-1,1]){
      block(9,21,27,x+sign*(w/2-5),y-28,z+11,black,polymer,3);
      for(let j=0;j<3;j++)block(6,1.3,1,x+sign*(w/2-5),y-28+j*3,z+25,grey);
      const outlet=x+sign*(w/2-10);
      profile([[-10,4],[10,4],[10,0],[6,-4],[-6,-4],[-10,0]],24,outlet,y-38,z+10,0x41464c);
      profile([[-8,2],[8,2],[5,-2],[-5,-2]],.8,outlet,y-38,z+22.4,0x0e0f12);
      block(11,.8,1,outlet,y-40.8,z+22.4,grey,metal);
      if(!shroud)for(const n of [-1,1])block(.85,4,1,outlet+n*2.5,y-38,z+22.9,grey);
      if(!shroud)rod(1.6,1.2,x+sign*22,y+25,z+30.7,grey,'z');
    }
    block(14,13,14,x,y+36,z,graphite,polymer,3);
    for(const sign of [-1,1]){
      block(5,25,12,x+sign*(w/2-1),y-1,z+7,graphite,polymer,2);
      for(let k=0;k<4;k++)block(1,2,9,x+sign*(w/2+1.5),y+6-k*4,z+7,grey);
      block(14,4,10,x+sign*(w/2-6),y-30,z-13,grey,metal);
    }
    if(!shroud)for(const sign of [-1,1]){
      const dx=x+sign*15;
      profile([[-11,5],[11,5],[11,-5],[6,-11],[-7,-11],[-11,-7]],13,
        dx,y-31,z+20,0x242629,false,.65);
      block(12,4,1,dx,y-36,z+26.5,0x111213);
    }
  }
  function feet(w,d,z,h,offset=0){
    for(const sx of [-1,1])for(const sz of [-1,1])
      rod(15,h,offset+sx*(w/2-25),h/2,z+sz*(d/2-25),ink,'y',polymer);
  }
  function bed(x,y,z,size){
    block(size-4,15,size-6,x,y-11,z,graphite,polymer,5,'y');
    block(size+4,3,size+4,x,y-2,z,steel,metal,5,'y');
    block(size,.6,size,x,y-.2,z,graphite,metal,4,'y');
    springSheet(x,y+1,z,size-5);
    for(const side of [-1,1])block(1.4,.2,size-64,x+side*(size/2-6),y+1.09,z,0xc5ad77,metal);
    for(const s of [-1,1]){
      const xx=x+s*(size/2-19);
      block(19,9,2,xx,y-10,z+size/2-2,ink);
      block(16,1,1,xx,y-14,z+size/2-.6,grey,metal);
      rod(1.8,1,xx,y-9,z+size/2-.6,steel,'z',metal,6);
    }
  }
  // A stack of rounded horizontal sections, each [y,width,front,rear,radius].
  // The front can sweep back independently of the two side walls.
  function shell(x,sections,col,finish=polymer,steps=7,centerY=null){
    const g=new T.BufferGeometry(),p=[],ids=[],stride=(steps+1)*4;
    for(const [k,[y,w,front,rear,r]] of sections.entries()){
      for(let n=0;n<4;n++)for(let j=0;j<=steps;j++){
        const a=(n+j/steps)*Math.PI/2;
        p.push(x+(n===0||n===3?1:-1)*(w/2-r)+r*Math.cos(a),y,(n<2?front-r:rear+r)+r*Math.sin(a));
      }
      if(k)for(let j=0;j<stride;j++){
        const a=(k-1)*stride+j,b=(k-1)*stride+(j+1)%stride;
        ids.push(a,a+stride,b,b,a+stride,b+stride);
      }
    }
    // Separate normals for the two caps and the molded wall.
    for(const end of [0,sections.length-1]){
      const start=end*stride,c=p.length/3,[y,,f,b]=sections[end];
      p.push(x,y,(f+b)/2,...p.slice(start*3,(start+stride)*3));
      for(let j=0;j<stride;j++){
        const a=c+j+1,b=c+1+(j+1)%stride;
        ids.push(c,end?b:a,end?a:b);
      }
    }
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ids);
    if(centerY!==null)g.rotateX(Math.PI/2).translate(0,centerY,0);
    g.computeVertexNormals();emit(g,col,finish);
  }
  // Sweep an ordered side elevation along X. The end fillets follow the
  // profile normal at each sample, including along the sloping roof.
  function hood(profile,w,r,col,finish){
    const g=new T.BufferGeometry(),p=[],n=[],ids=[],stride=profile.length;
    let section=0;
    for(const side of [-1,1])for(let j=0;j<=4;j++,section++){
      const a=(side<0?4-j:j)*Math.PI/8,c=Math.cos(a),s=Math.sin(a);
      for(const [y,z,ny,nz] of profile){
        p.push(side*(w/2-r+r*s),y-r*(1-c)*ny,z-r*(1-c)*nz);
        n.push(side*s,c*ny,c*nz);
      }
      if(section)for(let i=0;i<stride-1;i++){
        const k=(section-1)*stride+i;
        ids.push(k,k+stride,k+1,k+1,k+stride,k+stride+1);
      }
    }
    for(const side of [-1,1]){
      const start=side<0?0:(section-1)*stride,offset=p.length/3;
      const polygon=[];
      for(let j=0;j<stride;j++){
        const i=3*(start+j);
        polygon.push(new T.Vector2(p[i+1],p[i+2]));
        p.push(...p.slice(i,i+3));n.push(side,0,0);
      }
      for(const [a,b,c] of T.ShapeUtils.triangulateShape(polygon,[])){
        ids.push(offset+a,offset+(side>0?b:c),offset+(side>0?c:b));
      }
    }
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
    g.setIndex(ids);emit(g,col,finish);
  }

  function miniCase(base,side){
    // The screen is flush with the raked front of the right-hand plinth.
    // Its face runs straight into the white shell along both sides.
    const nose=D/2,cx=side-94,tail=-D/2;
    shell(cx,[[1,81,nose-3,tail+4,6],[4,86,nose,tail+1,8],[6,86,nose-.8,tail,8]],graphite);
    shell(cx,[[5.9,86,nose-.8,tail,8],[8,88,nose-2,tail,8],
      [base-2,88,nose-(base-8)-2,tail,8],[base,85,nose-(base-8)-4,tail+2,7]],pearl);
    // A narrow recessed bridge ties the Y carriage to the electronics cover.
    shell(-12,[[6,107,nose-51,tail+17,6],[9,106,nose-48,tail+16,7],
      [base-4,106,nose-49,tail+16,7],[base-1,99,nose-51,tail+18,5]],0xc6c9cd);
    for(let i=0;i<12;i++)for(let j=0;j<7;j++)
      block(1,.45,6,-4+i*2.9,base-.9,nose-59-j*8,0x949599);
    const tilt=Math.PI/4,y=base/2+4,z=nose-base/2+2;
    const width=67,h=(base-8)*Math.SQRT2;
    root.userData.panelCenter=[cx/1000,y/1000,z/1000];
    displayType='mini';
    block(width+3,h+1,1,cx,y,z,0x696b70,polymer,3,'z',tilt);
    block(width,h-.7,.72,cx,y+.53,z+.53,0x15171b,polymer,2.8,'z',tilt);
    const face=new T.PlaneGeometry(width-6,h-5);
    face.rotateX(-tilt).translate(cx,y+1.01,z+1.01);
    emit(face,white,light,[320,0,256]);
    const wall=cx+44;
    block(1,15,47,wall,base*.48,29,0xbfc0c0,polymer,3,'x');
    for(const z of [17,30]){
      block(1.3,9,9,wall+.6,base*.48,z,ink,polymer,1.2,'x');
      block(1.1,5,6,wall+1,base*.48-4.5,z,black);
    }
    rod(3,1.1,wall+.8,base*.48,43,graphite,'x');
    block(.75,3,11,wall+.22,base*.57,59,ink);
    for(let i=0;i<10;i++)for(let j=0;j<6;j++)
      block(.6,2.1,2.6,wall,13.5+4.5*j,nose-62-i*4.2,graphite);
    // Broad, low runner with a single inset Y rail and a rounded leading edge.
    const x=-56;
    shell(x,[[0,69,nose-10,tail+6,7],[4,75,nose-6,tail+3,8],[6,75,nose-6,tail+3,8]],graphite);
    shell(x,[[5,75,nose-6,tail+3,8],[base-4,73,nose-7,tail+3,8],[base,68,nose-10,tail+5,6]],pearl);
    block(39,4,D-42,x,base+1,-2,alloy,metal,6,'y');
    block(42,9,13,x,base+4,nose-24,pearl,polymer,2.5);
    block(31,1,3,x,base+8,nose-26,steel);
    block(29,5,D-46,x,base+4,-2,grey,metal,4,'y');
    block(20,6,D-50,x,base+6,-2,steel,metal,3,'y');
    for(let j=0;j<9;j++)rod(1.8,.65,x,base+9,nose-41-j*28,graphite);
    for(const k of [-1,1])block(3,3,D-56,x+13*k,base+6,-2,ink);
    block(54,13,119,x,base+12,18,graphite,polymer,6,'y');
    block(86,5,110,x,base+14,18,black,polymer,6,'y');
    block(64,6,21,x,base+14,66,alloy,polymer,3);
    for(const s of [-1,1])block(8,7,38,x+s*28,base+17,47,ink);
  }

  // Rear service details stay inside the bare machine footprint. No external
  // holder, supply cord or PTFE run to a particular spool is assumed.
  function miniBack(post,rail,base,z,x){
    const back=-D/2;
    const dark=0x343638,trim=0x7e8183;
    // The rear of the column is a continuous satin extrusion. A short
    // radiused mounting shoe leads into the top of the electronics plinth.
    shell(post,[[base-.5,51,z+29,z-35,6],[base+2,51,z+29,z-35,6],
      [base+14,47,z+27,z-34,5],[base+16,45,z+27,z-32,4]],pearl);
    block(3,9,1,post-14,base+8,z-34,ink,polymer,1.4);
    for(const sign of [-1,1]){
      block(1.6,216,2,post+sign*17,164,z-26.2,0x898b8d,metal);
      block(2,205,1,post+sign*16,163,z-26.6,alloy,metal);
    }
    // Bed lead, ferrule and the two low round sockets. The parked lead
    // bends into the trough behind the rail without widening the base.
    for(const dx of [8,26]){
      block(15,15,7,dx,10,back+19.4,0xc7c8c7,polymer,5);
      rod(6.2,3,dx,10,back+15,graphite,'z',polymer,20);
      rod(3.8,2,dx,10,back+13.2,black,'z',polymer);
    }
    const join=vec(8,24,back+4);
    const boot=vec(x+56,base+19,-77);
    block(22,10,18,boot.x,boot.y,boot.z+3,graphite,polymer,3);
    rod(5.2,12,boot.x,boot.y,boot.z-9,dark,'z');
    const lead=new T.CubicBezierCurve3(boot.clone().add(vec(0,0,-12)),
      vec(boot.x,boot.y,back+4),vec(join.x,base+23,back+4),join);
    const elbow=new T.CubicBezierCurve3(join,vec(8,14,back+4),vec(8,10,back+5),vec(8,10,back+14));
    for(const route of [lead,elbow])emit(new T.TubeGeometry(route,25,2.6,10,false),0x252628);
    rod(4.4,4,8,10,back+12.5,graphite,'z');
    for(let i=0;i<4;i++)rod(4,.9,boot.x,boot.y,boot.z-16-i*2,ink,'z');
    // Recess and pivoting rocker on the back of the Y-axis foot.
    block(16,21,1.5,x+16,17,back+2.25,0x797c80,polymer,2);
    block(14,19,2,x+16,17,back+2.08,ink,polymer,2);
    block(10,15,1.8,x+16,17,back+1.36,0x414345,polymer,1,'z',.059);
    block(.7,4,.5,x+16,21,back+.29,alloy);
    emit(new T.TorusGeometry(1.68,.23,5,15).translate(x+16,13,back+.49),alloy,metal);
    for(let j=0;j<9;j++)block(1,10,.5,x-25+3*j,15,back+2.97,trim);
    // Shallow ribs on the bed saddle and rounded guides at the rear stop.
    for(const dir of [-1,1]){
      block(7,3,75,x+dir*31,base+1.45,-92,grey,metal,1.3,'y');
      block(7,6,21,x+dir*17,base+6,back+26,white,polymer,2,'y');
      rod(2.1,1,x+dir*17,base+9,back+26,steel);
      block(12,2,14,x+dir*78,base+24,-72,graphite,polymer,1.5,'y');
    }
    // Form the motor can and its lower ring around the back of the tool.
    const my=rail-20;
    rod(20.5,11,x,my,16,0x505256,'y',metal,40);
    rod(20.8,2,x,my-5,16,0x313236,'y',polymer,40);
    rod(17.5,1,x,my-6.5,16,dark,'y',polymer,36);
    block(34,4,33,x,my+7,16,ink,polymer,3,'y');
    block(41,36,6,x,rail+31,20,pearl,polymer,4);
    block(33,3,1.2,x,rail+18,17,0xd3d3d1);
    // Locator slot and top face on the Z end of the arm.
    block(28,2,26,post-8,rail+25,-17,0xdadbdc,polymer,4,'y');
    for(const k of [-1,1])rod(1.8,1,post-9+k*10,rail+26,-26,trim);

  }


  function bedslinger(){
    const mini=key==='a1-mini',large=key==='a2l',side=W/2,base=mini?46:large?62:53;
    const build=mini?180:large?320:256,bx=mini?-56:-13;
    const post=mini?side-92:side-62,rail=H*(mini?.609:.644),z=mini?-73:-40;
    const top=H-(mini?77:large?100:87);
    const carriage=build+44;
    if(mini){
      miniCase(base,side);
      miniBack(post,rail,base,z,bx);
    }
    else{
      const front=D/2;
      feet(carriage,D,0,9,bx);
      // Bottom reveal, flared skirt and inset bed track on the wide machines.
      shell(bx,[[7,carriage-18,front-9,-front+9,10],[10,carriage-6,front-3,-front+3,11],
        [14,carriage-1,front-1,-front+1,14]],0x57595c);
      shell(bx,[[13,carriage-2,front-1,-front+1,14],[16,carriage,front,-front,14],
        [base-6,carriage,front,-front,14],[base-2,carriage-6,front-4,-front+4,13],
        [base,carriage-13,front-7,-front+7,11]],0xececea);
      block(2*post+38,base-12,71,0,base/2+3,z,graphite,polymer,8,'y');
      for(const sign of [-1,1]){
        const x=bx+sign*build*.32;
        block(25,3,D-52,x,base,0,grey,metal,6,'y');
        block(16,2,D-59,x,base+1.4,0,graphite,polymer,5,'y');
        block(18,13,178,x,base+9,24,ink,polymer,3);
        for(let j=0;j<10;j++)block(1,1,2.8,bx+sign*(carriage/2-.4),27+j%2*4,-front+68+j*6,grey);
        block(36,3,D-53,bx+sign*37,base+.09,0,0xc0c4c6,metal,7,'y');
      }
      block(43,2,D-45,bx,base+.04,0,0xa6adb1,metal,5,'y');
      block(13,2,D-48,bx,base+.2,0,graphite,polymer,4,'y');
      block(110,14,145,bx,base+10,23,ink);
    }
    const bedY=base+(mini?26:31),bedZ=mini?18:23;
    block(build*.69,6,build*.53,bx,bedY-12,bedZ,graphite,polymer,5,'y');
    aPlate(bx,bedY,bedZ,build);
    for(const sx of mini?[1]:[-1,1]){
      const x=sx*post;
      block(41,top-13,53,x,(top+13)/2,z,alloy,metal,5,'y');
      block(6,top-51,32,x+sx*21,(top+45)/2,z,grey,metal);
      block(16,top-base-13,4,x,(top+base-7)/2,z+28,mini?steel:alloy,metal);
      for(const q of [-1,1])block(1.3,top-base-15,2,x+q*15,(top+base-7)/2,z+27,grey);
      if(!mini)block(7,top-base-14,3,x-sx*16,(top+base-7)/2,z-27,ink);
      if(!mini)rod(3.4,top-base-17,x-sx*11,(top+base-7)/2,z-30,steel);
      else{
        block(4,top-base-19,7,x-20,(top+base-8)/2,z-12,ink);
        rod(2.6,top-base-19,x-21,(top+base-8)/2,z-12,steel);
      }
      block(36,41,9,x,rail,z+28,graphite,polymer,3);
      for(let j=base+17;j<top-14;j+=27)rod(1.8,1,x,j,z+30.5,graphite,'z');
      shell(x,[[top-14,43,z+27,z-27,5],[top-4,43,z+27,z-27,5],[top-1,41,z+26,z-26,6],
        [top,38,z+24,z-24,6]],0x616366);
      block(43,39,56,x,32,z,grey,polymer,4,'y');
    }
    if(!mini){
      block(post*2-42,15,27,0,top-8,z,pearl,polymer,4);
      for(const s of [-1,1]){
        shell(post*s,[[top-17,43,z+28,z-28,4],[top-1,43,z+28,z-28,4],
          [top+1,40,z+26,z-26,4]],0x65676a);
        block(36,top-base-75,2,post*s,(top+base+10)/2,z+30,0xb8babd,metal);
        block(2,top-base-65,3,post*s+17,(top+base+9)/2,z+30,grey);
      }
    }
    const left=-side+10,right=mini?post+22:post+46;
    block(right-left,24,30,(right+left)/2,rail,0,pearl,polymer,4);
    block(right-left-8,14,5,(right+left)/2,rail,17,alloy,metal);
    for(let x=left+13;x<right-16;x+=24){
      rod(2.35,.8,x,rail,19.72,grey,'z',metal,12);
      rod(1.35,.5,x,rail,20.18,ink,'z',metal,6);
    }
    block(17,22,35,left,rail,1,grey,metal,3);
    block(12,14,2,left+1,rail,19,graphite,polymer,2);
    rod(3,2,left+2,rail,20,steel,'z');
    block(right-left-30,3,3,(right+left)/2,rail-10,16,grey,metal);
    block(right-left-24,2.4,2,(right+left)/2,rail-8,16,ink);
    const hx=bx+(mini?0:large?-36:9);
    for(const dy of [-1,1])block(36,3,7,hx,rail+dy*8.5,18,graphite,metal);
    block(right-left-32,4,5,(right+left)/2,rail+8,-16,ink);
    // The wiper is carried by a slanting arm at the free end of the rail.
    const tip=left-3;
    for(const zz of [1,16])emit(new T.BoxGeometry(6,24,4).rotateZ(-.32).translate(left+.4,rail-20,zz),grey,metal);
    block(43,10,24,-side+21.5,rail-36,10,0x38393d,polymer,2);
    block(18,4,17,tip+8,rail-29,9,steel,metal,1.5);
    for(let j=0;j<7;j++)block(1.3,4.2,12,tip+2+j*2,rail-26,9,grey);
    block(9,12,24,left+28,rail-36,10,ink,polymer,2);
    rod(2,1,tip,rail-36,22,alloy,'z');
    mark('BAMBU',left+4,rail-36,22.1,alloy,.71);
    for(const s of [-1,1])block(right-left-22,1,3,(right+left)/2,rail+s*5.6,19,0x929598,metal);
    if(mini){
      // Enclosed carriage, flush label and screened top of the Z drive.
      shell(post+6,[[rail-25,55,31,-48,5],[rail-22,60,33,-50,6],[rail+21,60,33,-50,6],
        [rail+25,56,31,-49,5]],pearl);
      shell(post+30,[[rail-21,12,-38,-101,3],[rail-17,16,-36,-102,4],
        [rail+18,16,-36,-102,4],[rail+22,11,-39,-99,3]],pearl);
      block(54,44,3,post+6,rail,33,0xecece9,polymer,3);
      mark('BAMBU',post-18,rail+11,34.6,graphite,.84);
      mark('A1 mini',post+1,rail+11,34.6,graphite,1.06);
      for(let j=0;j<3;j++)block(18,1,.5,post-7,rail-12+j*2,34.65,grey);
      for(let j=0;j<10;j++)block(34,.7,1,post+6,rail+25,9-j*3,0x92979b);
      block(11,21,17,post+40,rail+5,-54,graphite,polymer,4);
      rod(5,9,post+43,rail+11,-54,ink,'x');
      rod(3.7,33,post-24,rail+40,-20,pearl,'x');
      emit(new T.BoxGeometry(14,29,13).rotateZ(.47).translate(post-5,rail+33,-20),graphite);
      block(26,14,19,post-12,rail+39,-20,pearl,polymer,4);
      rod(9,5,post-8,rail+39,-9,grey,'z');
      rod(4,3,post-8,rail+39,-6,black,'z');
      rod(6,14,post+30,rail+33,17,grey);
      for(let i=0;i<3;i++)rod(5.5-i*.74,2.1,post+30,rail+40+i*2.2,17,graphite);
      block(8,1,33,post+24,rail+25,3,0xc6c9ca,polymer,3,'y');
      for(let j=0;j<6;j++)block(2,1.4,15,post+36,rail+11-3*j,-12,0xa8a8aa);
      for(let j=0;j<9;j++)block(9,.4,.8,post+30,rail+22,-61-j*4,0x989896);
      for(let j=0;j<3;j++)block(2.2,9,1,post+29+2.8*j,rail+12,-102,0x888a8a);
    }else block(55,49,62,right-23,rail,0,pearl,polymer,5);
    if(!mini){
      mark(large?'A2L':'A1',right-29,rail+10,31.5,graphite,1.65);
      for(let j=0;j<3;j++)block(16,1,1,right-32,rail-10-j*3,31.5,grey);
      for(let j=0;j<8;j++)block(1,2,26,right+4.7,rail+14-j*4,-5,grey);
      block(26,20,24,right-24,rail+28,4,alloy,polymer,4);
      rod(5,7,right-12,rail+39,3,graphite);
    }
    if(!mini)rod(12,38,right-16,rail,-48,ink,'z');
    root.userData.toolCenter=[hx*.001,(rail+14)*.001,.066];
    printSurface(bx,bedY+.635,bedZ,build-1,hx,rail+14,56);
    aCarriage(hx,rail,44);
    // The strain relief and cable land at opposite ends of a single arch.
    const crown=H-1.95,lead=hx+9,anchor=mini?post+30:right-12,az=mini?17:-10;
    const high=vec((lead+anchor)/2,crown,25);
    const rise=new T.CubicBezierCurve3(vec(lead,rail+64,35),vec(lead,crown-30,35),vec(high.x-50,crown,30),high);
    const drop=new T.CubicBezierCurve3(high,vec(high.x+50,crown,20),vec(anchor,crown-35,az),vec(anchor,rail+22,az));
    for(const piece of [rise,drop])emit(new T.TubeGeometry(piece,24,1.95,12,false),ink);
    emit(new T.SphereGeometry(1.95,12,8).translate(...high.toArray()),ink);
    if(mini){
      const exit=vec(side-3.2,48,-9);
      const strand=new T.CubicBezierCurve3(vec(post+30,rail,17),vec(post+28,rail-53,18),vec(side-3.2,93,-9),exit);
      const returnBend=new T.CubicBezierCurve3(exit,vec(side-3.2,16,-9),vec(side-14,18,-10),vec(post+43,18,-10));
      for(const path of [strand,returnBend])emit(new T.TubeGeometry(path,27,3.2,12,false),ink);
      emit(new T.SphereGeometry(3.2,12,8).translate(...exit.toArray()),ink);
      rod(6,10,post+46,18,-10,graphite,'x');
      for(let j=0;j<4;j++)rod(4.2,1.8,post+52+3*j,18,-10,ink,'x');
    }else{
      hose([[right-4,rail,-20],[side-12,rail*.55,-32],[side-11,base+22,-35],[post+25,base+13,-37]],2.7,graphite);
      rod(5,11,post+23,base+13,-37,ink,'x');
      for(let j=0;j<4;j++)rod(2,2,post+10+j*5,rail-17,31,grey,'z');
    }
    if(mini)return;
    const sx=side-47,sy=base+18;
    const mount=bx+carriage/2;
    block(sx-mount+28,15,52,(sx+mount)/2-2,base-13,D/2-68,0x85898c,polymer,5,'y');
    block(70,17,38,sx-7,sy-20,D/2-64,graphite,polymer,7,'y');
    rod(7,68,sx-6,sy-13,D/2-53,ink,'x');
    screen(sx,sy,D/2-43,94,.52);
    mark(large?'A2L':'A1',bx+carriage/2-40,base*.54,D/2-.16,grey,1.6);
  }
  // Thin split-panel emblem. Facets lie in the panel plane and follow
  // the same reading direction as the type on either side of the machine.
  function badge(x,y,z,width,side,c){
    const scale=width/16;
    for(const corners of [
      [[-8,12],[-.65,12],[-.65,1],[-8,-5.5]],
      [[-8,-7.4],[-.65,-.9],[-.65,-12],[-8,-12]],
      [[.65,12],[8,12],[8,4.4],[.65,10.5]],
      [[.65,8.6],[8,2.5],[8,-12],[.65,-12]],
    ]){
      const path=new T.Shape(corners.map(([a,b])=>new T.Vector2(a*scale,b*scale)));
      const g=new T.ShapeGeometry(path);
      if(side)g.rotateY(side*Math.PI/2);
      emit(g.translate(x,y,z),c);
    }
  }
  function sideBrand(w,v,z,sign,vintage){
    const x=sign*(w-.57),size=vintage?41:47;
    badge(x,v,z,size,sign,0x121314);
    mark('BAMBU',x,v-size,z,0x121314,vintage?3.25:3.6,sign);
  }
  // A single turned profile replaces the stack of separate ring meshes.
  function liftScrew(x,z,y,length){
    const path=[[4,0]];
    for(let i=0;i<13;i++){
      const at=17+5*i;
      path.push([4.35,at],[4,at+1.5]);
    }
    path.push([4,length]);
    const lathe=new T.LatheGeometry(path.map(p=>new T.Vector2(...p)),10);
    emit(lathe.translate(x,y,z),0x777a7e,metal);
  }

  // Form the powder-coated cheeks as continuous sheets. The dark window
  // sits behind a cutout with a radiused return, not over a solid side.
  function cheeks(w,d,face,top,side,finish,skin,model){
    const vintage=model.startsWith('x1')||model.startsWith('p1');
    const h=model.startsWith('h'),bank=model.endsWith('3c');
    const r=h2?34:vintage?Math.min(side-1,25):Math.min(side-1,21);
    const y0=h||!vintage?8:11,mid=(face-d)/2;
    const a=-d+r,b=face-r,l=(b-a)/2;
    const notch=h||!vintage;
    const cut=model==='x2d'||(h&&model!=='h2s');
    const bend=(path,x,y,rx,ry,t)=>{
      path.moveTo(x-rx+t,y-ry);path.lineTo(x+rx-t,y-ry);
      path.absarc(x+rx-t,y-ry+t,t,-Math.PI/2,0);
      path.lineTo(x+rx,y+ry-t);path.absarc(x+rx-t,y+ry-t,t,0,Math.PI/2);
      path.lineTo(x-rx+t,y+ry);path.absarc(x-rx+t,y+ry-t,t,Math.PI/2,Math.PI);
      path.lineTo(x-rx,y-ry+t);path.absarc(x-rx+t,y-ry+t,t,Math.PI,Math.PI*1.5);
    };
    for(const s of [-1,1]){
      // On the H2D, Pro and H2C the left opening only spans the gantry.
      const wh=h2?(s<0?150:309):bank||model==='x2d'?top*.245:top*.435;
      const v=top-(h2?60:bank?28:41)-wh/2,hw=h2?178:l*.895;
      const path=new T.Shape();
      path.moveTo(-l,y0);
      if(notch){
        const f=w*.37;
        path.lineTo(-f,y0);path.bezierCurveTo(-f+11,y0,-f+14,y0+20,-f+28,y0+20);
        path.lineTo(f-28,y0+20);path.bezierCurveTo(f-14,y0+20,f-11,y0,f,y0);
      }
      path.lineTo(l,y0);path.lineTo(l,top);path.lineTo(-l,top);path.closePath();
      if(cut){
        const hole=new T.Path();bend(hole,0,v,hw,wh/2,h2?23:15);path.holes.push(hole);
      }
      const plate=new T.ExtrudeGeometry(path,{depth:4,bevelEnabled:false,curveSegments:6});
      plate.translate(0,0,-2).rotateY(-Math.PI/2).translate(s*(w-2.81),0,mid);
      emit(plate,finish,skin);
      // Outer corner and the narrow leading edge share the vertical tangent.
      for(const q of [-1,1]){
        const p=[],norm=[],idx=[];
        for(let j=0;j<=14;j++){
          const theta=Math.PI*j/28,nx=s*Math.cos(theta),nz=q*Math.sin(theta);
          for(const y of [y0,top]){
            p.push(s*(w-r)+(r-.81)*nx,y,(q>0?b:a)+r*nz);norm.push(nx,0,nz);
          }
          if(j){
            const k=2*j;
            if(s===q)idx.push(k-2,k-1,k,k,k-1,k+1);
            else idx.push(k-2,k,k-1,k,k+1,k-1);
          }
        }
        for(const f of [0,1]){
          const i=p.length/3,ny=f?1:-1;
          p.push(s*(w-r),f?top:y0,q>0?b:a);norm.push(0,ny,0);
          for(let j=0;j<=14;j++){
            const k=(2*j+f)*3;
            p.push(p[k],p[k+1],p[k+2]);norm.push(0,ny,0);
            if(j)idx.push(i,i+j+(s*q===ny?1:0),i+j+(s*q===ny?0:1));
          }
        }
        const geo=new T.BufferGeometry();
        geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
        geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
        geo.setIndex(idx);emit(geo,finish,skin);
        block(side-r+1,top-y0,r,s*(w-(r+side-1)/2),(top+y0)/2,q>0?face-r/2:-d+r/2,finish,skin);
        block(9,top-y0-1,9,s*(w-r+1.5),(top+y0)/2,q>0?b+1.5:a-1.5,finish,skin);
      }
      if(notch){
        block(8,26,2*w*.37,s*(w-11),15,mid,ink,polymer,6,'x');
        block(2,2,2*w*.37-37,s*(w-6),23,mid,grey,metal);
      }
      if(h2&&cut){
        const gasket=new T.Shape(),opening=new T.Path();
        bend(gasket,0,0,hw+1,wh/2+1,23);
        bend(opening,0,-1,hw-12,wh/2-14,12);
        gasket.holes.push(opening);
        emit(new T.ExtrudeGeometry(gasket,{depth:3,bevelEnabled:false,curveSegments:6})
          .rotateY(-Math.PI/2).translate(s*(w-3)+1.5,v,mid),0x0f1013);
        block(2.6,wh-11,2*hw-11,s*(w-5.8),v,mid,0x18191d,glass,20,'x');
        block(1.3,16,84,s*(w-1.7),v+wh/2-10,mid,0x131417,polymer,5,'x');
        mark('BAMBU',s*(w-.94),v+wh/2-10,mid,0xefefed,1.81,s);
        // A recessed guide near the top is visible through both small windows.
        for(const a of [0,1])block(9,6,2*hw-34,s*(w-26),v+wh/2-34-17*a,mid,steel,metal);
        if(s>0){
          block(11,160,155,w-18,v-59,mid-38,ink,polymer,4,'x');
          for(let j=0;j<24;j++)block(11,152,2.5,w-17,v-59,mid-107+6*j,0x404143);
        }
      }else if(cut){
        block(3,wh+4,2*hw+3,s*(w-5.55),v,mid,0x080d11,glass,15,'x');
        for(const q of [-1,1]){
          block(6,12,2*hw-12,s*(w-10),v+q*(wh/2-6),mid,ink,polymer,4,'x');
          block(6,wh-12,11,s*(w-10),v,mid+q*(hw-6),ink,polymer,4,'x');
          for(const t of [-1,1])rod(2.2,1.5,s*(w-3),v+t*(wh/2-10),mid+q*(hw-12),grey,'x');
        }
        for(let j=0;j<4;j++)block(6,6,hw*1.95,s*(w-17),v+wh*.11-j*15,mid,0x191f25);
        if(bank){
          block(2.4,36,2*hw-22,s*(w-3.6),v+wh*.5-20,mid,0x1b1e21,polymer,5,'x');
          mark('BAMBU',s*(w-2.12),v+wh*.5-21,mid,alloy,1.98,s);
          for(const q of [-1,1])for(let i=0;i<6;i++)
            block(2,15,3,s*(w-1.98),v+wh*.5-22,mid+q*(hw-35-i*11),graphite);
        }
        if(bank)for(let j=0;j<4;j++)emit(new T.BoxGeometry(5,13,hw*.56).rotateX(j%2?.59:-.59)
          .translate(s*(w-11),v-wh*.12,mid+(j-1.5)*hw*.46),graphite);
      }else{
        if(h2){
          badge(s*(w-.49),top*.564,mid,62,s,0x1b1a1c);
          mark('BAMBU',s*(w-.5),top*.564-69,mid,0x19191a,3.76,s);
        }else sideBrand(w,top*.56,mid,s,vintage);
        if(bank){
          block(.44,49,2*l-31,s*(w-.68),top-48,mid,0x36393e,metal,6,'x');
          block(.48,46,2*l-34,s*(w-.45),top-48,mid,finish,metal,5,'x');
          for(let j=0;j<7;j++)block(.51,23,3,s*(w-.29),top-47,b-45-j*8,0x373b3e,polymer,1.2,'x');
          for(const q of [-1,1])for(const u of [-1,1])
            rod(2.7,.36,s*(w-.18),top-48+q*15,mid+u*(l-29),ink,'x',metal,12);
        }
      }
      // Mould line at the back of the wrap and inlet slots over the plinth.
      if(h2){
        block(4.6,17,151,s*(w-7.3),16,mid,0x202123,polymer,8,'x');
        block(2,8,117,s*(w-4.9),12,mid,black,polymer,3,'x');
      }else block(.9,top-y0-7,1.3,s*(w-.45),(top+y0)/2,mid-l+7,grey);
      if(vintage)for(let j=0;j<12;j++)block(1,19,2.5,s*(w-.53),55,a+18+j*5.5,0x52565d);
    }
  }

  // H2 family. The dark carrier sits between the two rolled side returns.
  // Keep the plate recessed to allow for the inlet collars within the published depth.
  function h2Rear(d,top,aperture,pro){
    const z=-d,port=-82,y=350;
    const plate=new T.Shape();
    const x=aperture/2;
    plate.moveTo(-x,10);plate.lineTo(x,10);plate.lineTo(x,top-4);plate.lineTo(-x,top-4);plate.closePath();
    const chute=new T.Path();
    chute.moveTo(port-30,y-61);chute.lineTo(port+30,y-61);
    chute.lineTo(port+30,y+61);chute.lineTo(port-30,y+61);chute.closePath();
    plate.holes.push(chute);
    emit(new T.ExtrudeGeometry(plate,{depth:3,bevelEnabled:false}).translate(0,0,z),0x27272a);
    for(const sign of [-1,1]){
      block(3,124,44,port+sign*31.5,y,z+19,ink);
      block(60,3,43,port,y+sign*62.5,z+19,black);
      block(3,122,1,port+sign*31.5,y,z-3.1,0x454447,metal);
      block(64,2.5,1,port,y+sign*62.5,z-3.1,graphite);
      block(136,64,1.1,sign*114,238,z-.66,0x28292b);
    }
    block(62,118,3,port,y,z+40,0x08080a);
    block(58,3,44,port,y-49,z+21,0x161619,polymer,0,'z',-.54);
    block(56,13,13,port,y+49,z+23,ink);
    // Exhaust flap, its five separate louvres and captive corner screws.
    block(150,132,3,114,350,z-1.6,0x111115,polymer,4);
    for(let i=0;i<5;i++)
      block(141,24.5,3,114,300+i*25,z-5.2,0x303033,polymer,1.3,'z',.104);
    function screw(x,y,r=3.7){
      rod(r+1,1,x,y,z-.52,0x161619,'z',polymer,12);
      rod(r,.9,x,y,z-1.3,0x444349,'z',metal,12);
      rod(r*.56,.3,x,y,z-1.94,black,'z',polymer,6);
    }
    for(const sign of [-1,1]){
      for(const yy of [46,198,334,486,588])screw(sign*197,yy,2.5);
      for(const yy of [187,328])screw(sign*23,yy);
      for(const yy of [295,405])rod(2.6,1,114+sign*71,yy,z-3.7,ink,'z');
      screw(sign*85,491);
      screw(port,y+sign*71);
      for(const yy of [465,502])screw(sign*162,yy,2.2);
      block(4,18,1,sign*162,483,z-.52,black,polymer,1);
      for(const xx of [60,114])screw(sign*xx,604,2.3);
    }
    screw(0,429);
    // Top spool bracket and the two feed ports. No installed external spool.
    block(35,19,2,41,575,z-1.2,0x131418,polymer,4);
    rod(8,7,34,575,z-4,0x38383c,'z');
    rod(5,2,34,575,z-8,black,'z');
    block(32,9,5,47,575,z-6,graphite,polymer,3);
    for(const yy of [551,594]){
      block(38,17,3,-177,yy,z-1.6,ink,polymer,5);
      block(28,9,7,-177,yy,z-6,0xdc801c,polymer,3);
      rod(6.4,11,-186,yy,z-9,0xf3a230,'z',polymer);
      rod(5.5,2,-186,yy,z-15,0xa4a2a0,'z');
      rod(3.8,1,-186,yy,z-16.5,0x171617,'z');
      block(16,3,2,-168,yy+2,z-9,0xffb13b);
    }
    // Two bus jacks shared by the series. The Pro also has the shielded LAN jack.
    for(const xx of [-175,-153]){
      block(13,20,3,xx,403,z-1.8,0x121316,polymer,1.7);
      for(const dx of [-1,1])for(const dy of [-1,0,1])
        block(4.5,4.5,1,xx+2.9*dx,404+5.6*dy,z-3.6,0x020205);
      block(5,2,1,xx,392,z-2,0x101011);
    }
    block(20,23,5,-192,371,z-3,0x323235,polymer,4);
    for(const yy of [365,377])rod(2.5,1,-196,yy,z-6,ink,'z');
    if(pro){
      block(20,16,3,-128,403,z-1.7,alloy,metal,1);
      block(16,11,1,-128,404,z-3.4,black);
      block(7,3,.8,-128,398,z-3.6,black);
      for(let j=0;j<8;j++)block(.6,3,.8,-133.25+1.5*j,407,z-4,gold,metal);
      for(const side of [-1,1])block(2.4,1.5,.9,-128+side*7.4,397,z-3.5,side>0?amber:green);
    }
    // Mains entry, rear service vent and recessed label. No serial or compliance marks.
    block(102,17,1,94,119,z-.6,0x2f3034);
    block(35,52,2,168,68,z-1.2,0x161619,polymer,3);
    block(25,18,3,168,81,z-3.8,black,polymer,2);
    block(21,14,2,168,81,z-5.6,0x424244,polymer,1,'z',.12);
    block(.9,4,.48,164,81,z-6.97,alloy);
    rod(2.6,.56,173,81,z-6.84,steel,'z');
    rod(1.63,.23,173,81,z-7.19,graphite,'z');
    block(26,18,2,168,54,z-2.7,black,polymer,4);
    for(const xx of [-7,0,7])block(2.1,5,1,168+xx,xx?56:51,z-4.2,steel,metal);
    block(58,43,.5,81,65,z-.3,0x16181a,polymer,2);
    for(let i=0;i<7;i++)block(24+(i*17)%26,.87,.2,81,80-4.6*i,z-.72,0x999998);
    for(const xx of [48,176,168]){
      const yy=xx===168?158:441;
      emit(new T.CylinderGeometry(11,11,1,3).rotateX(-Math.PI/2).translate(xx,yy,z-.55),0xe0901d);
      block(1.7,5,.5,xx,yy+.6,z-1.2,ink);
      block(1.7,1.7,.5,xx,yy-3.5,z-1.2,ink);
    }
    for(let i=0;i<3;i++)block(85+14*(i%2),1.05,.35,112,444-i*3,z-.25,0x8d8d8f);
  }
  function h2Door(aperture,gh,dy,face,foot,sill){
    const edge=aperture/2,z=face-2;
    block(aperture-2,gh-2,3.6,0,dy,z,0x19161b,glass,4);
    for(const sign of [-1,1]){
      block(12,gh-2,1.8,sign*(edge-7),dy,z-2.8,0x0b0b0e,polymer,3);
      block(aperture-24,17,1.6,0,dy+sign*(gh/2-9.5),z-2.7,0x0c0c0f);
      block(.92,gh-8,.8,sign*(edge-1.6),dy,z+1.62,0x323235);
    }
    for(const y of [foot+28,sill-28]){
      block(10,54,6,-edge+5,y,z+2,ink,metal,2);
      block(42,18,3,-edge+26,y+(y<dy?-14:14),z-5,ink,polymer,3);
      for(const dx of [16,37]){
        const cy=y+(y<dy?-14:14);
        rod(4.6,1.2,-edge+dx,cy,z+2.1,0x19191b,'z');
        rod(2.5,.9,-edge+dx,cy,z+3,0x3a383b,'z',metal,8);
      }
    }
    // Long grip follows the leaf when the door is opened.
    const x=edge-9,y=dy-20;
    block(12,112,8,x,y,z+4,0x0e0e11,polymer,4);
    block(15,111,11,x-1,y,z+11,0x2c2b2e,polymer,4);
    block(11,104,1.5,x-1,y,z+16.3,0x39383a,metal,4);
  }
  function h2Roof(w,depth,top,center,face){
    // The top plate carries a continuous printed mask and a raised central pull.
    const mask=new T.Shape(),hole=new T.Path();
    const contour=(p,x,z,r)=>{
      p.moveTo(-x+r,-z);p.lineTo(x-r,-z);
      p.quadraticCurveTo(x,-z,x,-z+r);p.lineTo(x,z-r);
      p.quadraticCurveTo(x,z,x-r,z);p.lineTo(-x+r,z);
      p.quadraticCurveTo(-x,z,-x,z-r);p.lineTo(-x,-z+r);
      p.quadraticCurveTo(-x,-z,-x+r,-z);p.closePath();
    };
    contour(mask,w-1,depth/2-.4,40);
    contour(hole,w-45,depth/2-48,7);
    mask.holes.push(hole);
    emit(new T.ExtrudeGeometry(mask,{depth:4,bevelEnabled:false,curveSegments:8})
      .rotateX(-Math.PI/2).translate(0,top-4,center),0x17171a);
    block(W-86,4,depth-90,0,top-2.9,center,0x18181a,glass,8,'y');
    for(const sign of [-1,1]){
      block(29,5,depth-49,sign*(w-21),top-8,center,0x27282c);
      block(24,1,20,sign*(w-23),top+.53,face-23,0x1d1d20,polymer,8,'y');
      block(14,1.1,4,sign*(w-23),top+.72,face-23,black,polymer,1.8,'y');
      block(2,1,depth-96,sign*(w-44),top-.35,center,0x353539);
      block(9,1,8,sign*183,top-.25,face-32,0x38383c,polymer,2,'y');
    }
    block(W-89,1.5,2,0,top-.36,face-48,graphite);
    block(W-89,1.5,2,0,top-.36,center-depth/2+48,graphite);
    const z=face-41;
    block(93,3,16,0,top+1.5,z,0x242426,polymer,3,'y');
    block(85,8,4,0,top+6,z-4,0x111113,polymer,2);
    block(87,3,14,0,top+9.5,z,0x2a292c,polymer,3,'y');
    for(const s of [-1,1])rod(2.4,1,s*43,top+3,z+3,grey);
  }
  function h2Control(aperture,top,face){
    const x=-aperture/2+70,y=top-39;
    const z=face+13;
    root.userData.panelCenter=[x/1000,y/1000,z/1000];
    block(91,38,7,x,y,z-10,ink,polymer,6);
    block(132,76,13,x,y,z-2,0x19191b,polymer,6);
    block(134,78,3,x,y,z+5,0x373739,metal,6);
    block(132,76,3,x,y,z+7.6,0x0a0a0b,polymer,5);
    block(126,70,1.82,x,y,z+9.98,0x101012,polymer,4);
    displayType=model==='h2c'?'touch':'h2';
    emit(new T.PlaneGeometry(114,61).translate(x,y,z+11),0xd1d0d0,light,[486,0,256]);
    const label=model.toUpperCase().replace('-',' ');
    const width=(label.length+3)*9.6;
    mark(label,aperture/2-19-width,top-17,face+.25,0xeeeeec,2.4);
  }

  function core(h){
    const open=key==='p1p',legacy=key.startsWith('p1'),big=model.startsWith('h');
    const bank=model.endsWith('3c'),dual=['x2d','h2d','h2d-pro','h2c'].includes(model);
    const finish=({x1:pearl,x1c:0xb2b4b7,x1e:0x4e5257,p1s:0x3c3e42,p2s:0x868889,
      h2s:0xc0c1c3,h2d:0xbebfc1,h2c:0x38373b,'h2d-pro':0x444345,h3c:0xbabfc5,p3c:0x5e6268,x2d:0x363a40})[model]??graphite;
    const bright=finish>=0x909090,skin=bright?metal:polymer;
    const classic=model.startsWith('x1'),pro=model==='h2d-pro',vortek=model==='h2c';
    const modern=!classic&&!legacy,lip=h2?24:legacy?23:classic?30:42;
    const w=W/2,d=D/2-(h2?17:0),face=D/2-lip,depth=face+d,side=h2?41:open?24:modern?24:31;
    const center=(face-d)/2;
    const top=h-(h2?11:open?32:bank?0:modern?17:classic?21:5);
    const band=h2?81:bank?61:big?72:legacy?51:classic?63:52,foot=h2?19:open?31:big?39:modern?27:36;
    const aperture=W-2*side,sill=top-band;
    feet(W,depth,center,10);
    const accent=modern?0x222529:finish;
    block(W-(open?17:38),7,depth-36,0,10,center,black,polymer,9,'y');
    if(open)block(W-1.6,foot-10,depth-1,0,(foot+10)/2,center,finish,skin,3,'y');
    else{
      cheeks(w,d,face,h2?top-4:top,side,finish,skin,model);
      if(h2){
        block(W,5,depth,0,6,center,0x191a1d,polymer,35,'y');
        block(W-3,2,depth-1,0,9,center,0x48484b,metal,33,'y');
        block(aperture,foot-10,16,0,(foot+10)/2,face-8,ink,polymer);
        block(aperture-2,2,8,0,foot-2,face-3,0x656466,metal);
      }else block(aperture+4,foot-10,20,0,(foot+10)/2,face-10,finish,skin);
      if(!h2)block(W-40,foot-10,16,0,(foot+10)/2,-d+8,graphite);
      block(W-41,4,depth-38,0,9,center,black,polymer,6,'y');
    }
    block(W-24,6,depth-32,0,foot+3,center,ink);
    for(const s of [-1,1]){
      // Radiused corner columns and an inset door gasket.
      const edge=s*(w-side/2);
      if(open)block(side,top-10,side,edge,(top+10)/2,face-side/2,finish,skin,open?2:10,'y');
      if(open)block(side,top-foot,side,edge,(top+foot)/2,-d+side/2,finish,skin,7,'y');
      block(9,sill-foot,7,s*(aperture/2+2),(sill+foot)/2,face-11,black);
      if(open){
        for(const n of [-1,1])for(const y of [foot+7,sill-12])
          rod(3,2,s*(w-12),y,n===1?face+1:-d+1,steel,'z');
        block(22,23,depth-2*side,s*(w-12),top-13,center,ink);
        for(const z of [face-20,-d+20]){
          block(4,top-foot-11,5,s*(w-2),top/2,z,black);
          for(let j=0;j<9;j++)rod(2,2,s*(w-1),52+j*40,z+8,grey,'x');
        }
        block(23,67,depth-38,s*(w-12),foot+32,center,graphite);
        for(let j=0;j<12;j++)block(1.5,31,3,s*(w-.8),foot+34,-d+60+j*7,ink);
      }
      const x=s*(w-side-14);
      rod(4,sill-foot-10,x,(sill+foot)/2,face-36,steel);
      liftScrew(x+s*10,face-42,foot+5,sill-foot-10);
      for(const y of [sill-15,foot+14])block(26,18,34,x,y,face-40,ink,polymer,4);
      block(18,28,depth-69,x,sill-7,center,ink);
      block(17,bank?153:88,35,x,sill-(bank?69:36),0,graphite,polymer,3);
      rod(6,depth-77,x,sill-22,center,alloy,'z');
      if(big||model==='x2d'){
        block(19,32,depth-73,x,sill-57,center,graphite);
        rod(3.5,depth-72,x-s*9,sill-63,center,steel,'z');
      }
    }
    if(h2){
      block(aperture-1,band-4,25,0,top-band/2-2,face-12.5,pro?0x525154:0x242427,pro?metal:polymer,3);
      block(aperture-7,1.2,8,0,sill+.7,face-3.9,0x101012);
    }else block(aperture+12,band,19,0,top-band/2,face-9.6,finish,skin);
    if(h2)h2Rear(d,top,aperture,pro);
    else{
      block(aperture,band,21,0,top-band/2,-d+10.5,graphite);
      block(aperture,top-foot-(open?115:0),12,0,(top+foot-(open?115:0))/2,-d+9,0x222529);
    }
    block(aperture-8,3,4,0,sill,face-7,accent);
    for(const s of [-1,1]){
      block(39,sill-foot-(open?86:24),16,s*(aperture/2-45),(sill+foot-(open?86:24))/2,-d+23,ink,polymer,4);
      for(let j=0;j<9;j++)block(28,3,2,s*(aperture/2-45),foot+42+j*7,-d+32,grey);
    }
    if(!h2){
      // Rear exhaust, waste chute, switch and inlet.
      const mount=modern?-46:31;
      for(const s of [-1,1]){
        block(8,top-foot-22,3,s*(w-side+1),foot+(top-foot)/2,-d+1.6,ink);
        for(let j=0;j<3;j++)rod(2,1,s*(w-side+1),foot+22+(top-foot-44)*j/2,-d+.6,grey,'z');
      }
      block(114,34,3,mount,top-32,-d+1.65,ink,polymer,5);
      for(const f of [-1,1]){
        rod(4,3,mount+f*45,top-32,-d+1.5,steel,'z');
        rod(2,1,mount+f*45,top-32,-d+.5,black,'z');
        block(15,12,3,mount+f*18,top-32,-d+1.5,grey,polymer,3);
        rod(4,1,mount+f*18,top-32,-d+.5,ink,'z');
      }
      const vent=w-97;
      for(const [r,c] of [[44,ink],[40,black],[18,grey]])rod(r,2,vent,sill-68,-d+2,c,'z',polymer,24);
      for(let j=-5;j<=5;j++)block(2*Math.sqrt(42**2-(j*7)**2),2,1,vent,sill-68+j*7,-d+.5,graphite);
      block(67,60,3,-w+87,foot+54,-d+1.5,ink,polymer,5);
      block(35,20,2,-w+88,foot+43,-d+1,black);
      block(13,10,2,-w+98,foot+70,-d+1,0x982f25);
      block(44,36,2,-w+106,sill-143,-d+1,black,polymer,4);
      for(let i=0;i<4;i++)rod(2,2,vent+38*(i%2?1:-1),sill-68+38*(i>1?1:-1),-d+1,grey,'z');
      for(const sign of [-1,1])for(let j=0;j<6;j++)rod(2,1,sign*(w-15),foot+20+j*(sill-foot-32)/5,-d+.5,ink,'z');
      for(let j=0;j<8;j++)block(42,2,1,w-81,foot+18+j*6,-d+2.5,ink);
    }
    rod(6,sill-foot,0,(sill+foot)/2,-d+27,alloy);
    if(h2){
      block(33,70,26,0,sill+22,-d+25,ink,polymer,5);
      block(18,18,depth-89,-w+63,sill-72,center,0x333438,polymer,5);
      block(7,5,depth-111,-w+73,sill-69,center,alloy,metal);
      block(11,38,182,w-65,sill-68,center-65,graphite,polymer,3);
      for(const s of [-1,1]){
        block(14,61,18,s*(w-58),sill+21,-d+35,ink,polymer,3);
        rod(8,23,s*(w-58),sill+52,-d+35,grey);
        block(39,18,depth-100,s*(w-62),sill+46,center,0x25262a,polymer,4);
        block(7,3,depth-100,s*(w-60),sill+56,center,0x101114);
      }
      block(334,20,25,0,sill+47,-d+51,graphite,polymer,4);
      for(let i=0;i<2;i++)block(321,1,6,0,sill+57.6,-d+47-i*8,ink);
    }
    // The side circulation module, funnel and service cover sit behind the
    // guide rods. The first generation leaves the upper rear panel open.
    if(!open){
      const sx=-w+side+44,sy=sill-(big?139:119);
      block(92,112,27,sx,sy,-d+42,ink,polymer,7);
      blower(sx,sy+9,-d+56,33);
      for(let j=0;j<4;j++)block(62,1.6,1,sx,sy-30-5*j,-d+56,grey);
      const blockX=w-side-63;
      block(93,75,25,blockX,sy,-d+40,0x292e34,polymer,6);
      for(let j=0;j<10;j++)block(65,3,2,blockX,sy-24+j*5,-d+53,ink);
      for(const f of [-1,1]){
        rod(2,2,blockX+f*37,sy+28,-d+53,steel,'z');
        block(5,sill-foot-59,5,f*(w-side-8),foot+(sill-foot)/2,-d+48,grey);
      }
    }
    const gy=sill-(bank?148:modern?87:76),y=h*(bank?.39:h2?.373:open?.25:dual?.41:.34);
    const bx=big?325:256;
    block(aperture-26,19,depth-87,0,y-27,center,ink,polymer,5,'y');
    for(const s of [-1,1]){
      const x=s*(aperture/2-16);
      block(27,40,34,x,y-20,face-38,graphite,polymer,4);
      rod(9,7,x,y-1,face-38,grey);
      block(22,19,depth-85,x,y-29,center,ink);
      block(16,31,3,x,y-21,face-20,0x313439);
      for(const dy of [-30,-12])rod(2.1,1.6,x,y+dy,face-18,alloy,'z',metal,8);
    }
    bed(0,y,0,bx);
    if(h2){
      // The narrow status diffuser faces forward below the edge of the plate.
      block(364,18,20,0,y-15,face-39,0x3c3c3d,metal,3);
      block(337,16,14,0,y-30,face-37,ink,polymer,4);
      block(308,7,7,0,y-30,face-28,0xd3efff,light,3);
      block(294,2,1,0,y-28.5,face-24,0xf9fcff,light);
      for(const sign of [-1,1])block(18,18,22,sign*174,y-24,face-45,graphite,polymer,3);
    }else block(aperture-26,15,10,0,y-18,face-54,modern?ink:grey,metal,3);
    if(!h2)block(aperture-54,3,5,0,y-12,face-47,vortek?0x75bbe9:modern?0xc4cbd1:steel,vortek?light:metal);
    if(h2)mark('BAMBU',-aperture/2+42,y-16,face-28.7,alloy,1.2);
    else mark('BAMBU',-aperture/2+32,y-20,face-48,alloy,1.2);
    const hx=W*(h2?(dual?.054:.109):open?-.045:bank?.12:classic?.03:dual?.115:.18);
    for(const dy of [0,22])rod(6,aperture,0,gy+dy,0,grey,'x',metal);
    tool(hx,gy+9,32,dual);
    printSurface(0,y+1,0,bx-5,hx,gy+9,54);
    block(37,14,12,hx,gy+37,4,grey,metal,3);
    if(!open){
      // The central back guide ends in the bed carriage, below the exhaust.
      const height=sill-foot-54,mid=foot+height/2+16;
      block(21,height,14,0,mid,-d+19,0x363940);
      block(8,height,4,0,mid,-d+28,steel,metal);
      block(32,42,26,0,y-16,-d+36,0x36393e);
      block(37,14,depth/2-40,0,y-26,-d+depth/4+22,graphite);
      for(const dy of [-14,13])rod(2,1.5,0,y-16+dy,-d+49,alloy,'z',metal,8);
    }
    for(const sign of [-1,1]){
      const off=sign*(aperture/2-36);
      rod(10,24,off,gy+31,0,graphite);
      rod(5,3,off,gy+44,0,alloy);
      // Clamp sleeves straddle the carriage, clear of the front shroud.
      for(const dy of [0,22]){
        rod(8,16,hx+sign*25,gy+dy,0,0x383c41,'x',metal,10);
        rod(8,2,hx+sign*34,gy+dy,0,alloy,'x',metal,10);
      }
    }
    block(aperture-73,6,2,0,gy+35,11,ink);
    block(aperture-73,3,2,0,gy+33,12,grey);
    if(modern){
      const x=-w+side+31;
      block(38,33,23,x,gy+4,21,graphite,polymer,5);
      for(const d of [0,1,2,3])block(23,2,1,x,gy+11-d*5,33,black);
      block(3,27,2,x+15,gy+4,33,steel);
    }
    block(45,32,14,hx,gy+9,5,graphite,polymer,3);
    if(h2){
      // Short in-chamber tube runs and the rear feed seats, visible through the lid.
      for(const side of dual?[1,-1]:[1]){
        const off=dual?side*16:0;
        rod(6,14,hx+off,gy+56,32,ink);
        rod(5,4,hx+off,gy+63,32,steel);
        const x=side*101;
        block(24,18,33,x,sill+24,-d+26,0x1d1d21,polymer,4);
        rod(6,9,x,sill+24,-d+46,grey,'z');
        hose([[hx+off,gy+62,32],[hx+off+side*17,gy+93,24],[x+24*side,sill+34,-27],
          [x+32*side,sill+28,-115],[x,sill+24,-d+47]],3.1,0x9b9b99);
      }
    }else hose([[hx,gy+48,32],[0,gy+55,10],[-98,gy+58,-80],[-122,gy+46,-d+19]],4,ink);
    if(dual&&!h2)hose([[hx+16,gy+53,42],[hx+54,gy+66,17],[95,gy+56,-52],[105,gy+51,-d+24]],3,grey);
    if(vortek){
      block(12,4,depth-110,-w+49,sill-12,center,0xaaceff,light);
      for(let k=0;k<6;k++)block(5,9,2,-86+34*k,sill-56,-d+80,steel,metal);
    }
    if(bank||vortek){
      const count=bank?(big?9:7):6,step=(aperture-53)/count;
      block(aperture-18,41,34,0,sill-25,bank?face-54:-d+51,ink,polymer,5);
      for(let j=0;j<count;j++){
        const x=(j-(count-1)/2)*step,z=bank?face-44:-d+64;
        block(step-7,36,20,x,sill-24,z,graphite,polymer,3);
        block(12,10,3,x,sill-18,z+11,0xb07848);
        rod(7,17,x,sill-50,z,grey);
        rod(5,8,x,sill-61,z,steel);
        rod(3,6,x,sill-68,z,gold);
        block(12,3,1,x,sill-36,z+11,alloy);
        block(8,2,1,x,sill-9,z+11,j?grey:green,light);
      }
    }
    if(!open){
      const gh=sill-foot,dy=foot+gh/2;
      const door={pivot:[(-aperture/2-1)*.001,0,(face+2)*.001],spans:{}};
      const starts=new Map([...batches].map(([name,b])=>[name,b.p.length/3]));
      if(h2)h2Door(aperture,gh,dy,face,foot,sill);
      else{
        block(aperture+3,gh,4,0,dy,face-5,0x111924,glass,4);
        for(const f of [-1,1]){
          block(aperture,14,3,0,dy+f*(gh/2-7),face-2.5,black);
          block(11,gh-28,3,f*(aperture/2-5.5),dy,face-2.5,black);
          block(1.6,gh-5,1,f*(aperture/2+.4),dy,face-.65,grey,metal);
        }
        for(const y of [foot+39,sill-39]){
          const x=-aperture/2+4;
          block(11,36,6,x,y,face+1,ink,metal,2);
          for(const sign of [-1,1])rod(1.8,2,x,y+sign*12,face+4,grey,'z');
        }
        if(!bank){
          const x=aperture/2-13,hy=h*(classic?.5:.47);
          block(14,11,15,x,hy,face+5,grey);
          block(44,13,6,x,hy,face+15,classic?alloy:0xc2c4c5,metal,6);
          block(35,7,1,x,hy,face+18.3,0xb4b6b7,metal,3);
          mark('BAMBU',x-12,hy,face+19,ink,1.2);
        }else{
          block(12,120,7,aperture/2+6,dy,face,ink,polymer,5);
          block(6,113,4,aperture/2+6,dy,face+4,grey,metal,3);
        }
      }
      for(const [name,b] of batches){
        const start=starts.get(name)??0,end=b.p.length/3;
        if(end>start)door.spans[name]=[start,end];
      }
      // A local inspection range, never part of a stored placement or clearance.
      root.userData.frontPane=door;
      if(h2)h2Roof(w,depth,top,center,face);
      else{
        block(aperture,5,depth-43,0,top-3,center,0x121820,glass,10,'y');
        for(const s of [-1,1])block(side-2,14,depth-42,s*(w-side/2-1),top-7,center,finish,skin);
        block(65,3,12,0,top-1.5,face-33,ink,polymer,4,'y');
        if(!bank){
          block(73,2,19,0,top-2.6,face-33,graphite,polymer,6,'y');
          for(const sign of [-1,1]){
            rod(2.3,.9,sign*24,top-.47,face-33,0x3e4042);
            block(6,1.3,depth-63,sign*(aperture/2-9),top-1.1,center,0x1d2025);
            block(9,1,7,sign*(aperture/2-22),top-1.1,face-33,0x282b2e);
          }
          block(aperture-19,1.5,7,0,top-1.02,-d+30,ink);
        }
        for(const q of [-1,1]){
          block(aperture,3,9,0,top-1.5,center+q*(depth/2-22),grey,metal);
          block(5,2,depth-50,q*(aperture/2-3),top-1,center,ink);
        }
      }
      block(4,4,depth-100,-w+37,sill-8,center,0xe0edfc,light);
      if(!h2)for(const sx of [-1,1])rod(3,2,-aperture/2+20+sx*6,foot+7,face-.75,grey,'z');
      if(!legacy){
        block(9,gh*.67,12,-aperture/2+13,dy,face-16,ink,polymer,3);
        block(2,gh*.64,1,-aperture/2+15,dy,face-9.5,grey,metal);
      }
      if(big||model==='x2d'){
        const z=100;
        rod(9,9,-w+58,sill-13,z,ink,'z');
        rod(6,2,-w+58,sill-13,z+5,0x53728b,'z');
        block(27,17,depth/2-32,-w+58,sill-11,z-depth/4+12,ink);
      }
    }else{
      hose([[-114,top-8,face-28],[-87,h-13,65],[56,h-12,15],[100,top-6,-56]],3,ink);
      block(41,12,24,65,h-6,-10,grey,polymer,4);
      rod(5,32,65,h-25,-10,ink);
      rod(5,100,65,top-9,-55,ink,'z');
      rod(5,120,125,top-9,-105,ink,'x');
    }
    if(h2){
      h2Control(aperture,top,face);
      return;
    }
    const sw=legacy?116:bank?(big?126:111):big?139:classic?119:120;
    const sx=-w+side+sw/2+(legacy?4:classic?17:bank?38:13),u=sw/100,tilt=legacy?0:classic?.16:.33;
    // Keep the actual front and top edges of the tilted bezel on the
    // reference planes. The round corners are in the XY plane.
    const sy=(bank?top+(!key.endsWith('-combo')?0:16):h)-u*(legacy?14:28*Math.cos(tilt)+5.2*Math.sin(tilt));
    const sz=d-u*(legacy?11:7*Math.cos(tilt)+26.5*Math.sin(tilt));
    block(sw*.66,23,sz-face,sx,sy-11,face+(sz-face)/2,ink,polymer,4);
    screen(sx,sy,sz,sw,tilt,legacy);
    if(classic||legacy){
      for(const dx of [-1,1])rod(5,9,sx+dx*sw*.29,sy-9,face+6,ink,'x');
    }
    const label=model==='x1c'?'X1 CARBON':model.toUpperCase().replace('-',' ');
    const size=big?2.6:classic?2.22:2.12,print=bright||model==='p2s'?graphite:alloy;
    const xx=w-side-(label.length+1)*size*4;
    mark(label,xx,top-band*.36,face+.32,print,size);
    badge(xx-13,top-band*.36,face+.28,7,0,print);
  }
  function lite(){
    root.userData.rollCenter=[.114,.141,.08];
    // Two front and two rear spring hubs, unloaded. A pair of splayed feet
    // supports the tilted upright. External spools need additional clearance.
    function strut(a,b,w,h,c){
      const start=vec(...a),end=vec(...b),delta=end.clone().sub(start);
      const g=new T.BoxGeometry(w,h,delta.length());
      g.applyQuaternion(new T.Quaternion().setFromUnitVectors(vec(0,0,1),delta.normalize()));
      emit(g.translate(...start.lerp(end,.5).toArray()),c);
    }
    block(88,26,50,0,13,-79,graphite,polymer,12,'y');
    strut([0,19,-75],[0,132,0],57,34,graphite);
    block(65,54,44,0,125,0,grey,polymer,11);
    block(40,164,35,0,218,0,pearl,polymer,13);
    block(275,34,34,0,140,0,pearl,polymer,14);
    block(241,11,34,0,119,0,grey,polymer,5);
    for(const s of [-1,1]){
      strut([s*16,14,-77],[s*182,8,80],20,13,graphite);
      block(33,12,44,s*182,6,80,graphite,polymer,10,'y');
      strut([s*21,48,-53],[s*106,124,0],17,18,grey);
      strut([s*93,151,0],[s*28,269,0],28,28,pearl);
      block(55,75,39,s*30,294,0,pearl,polymer,12);
      for(const f of [-1,1]){
        const x=s*114;
        rod(29,11,x,141,f*21,grey,'z',polymer,24);
        rod(22,63,x,141,f*58,ink,'z',polymer,24);
        for(let i=0;i<3;i++){
          const a=2*Math.PI*i/3;
          const g=new T.BoxGeometry(13,8,60).rotateZ(a);
          emit(g.translate(x-22*Math.sin(a),141+22*Math.cos(a),f*58),pearl);
        }
        rod(21,12,x,141,f*95,pearl,'z',polymer,24);
        rod(15,2,x,141,f*102,s*f>0?amber:green,'z',polymer,24);
        rod(10,1,x,141,f*103.5,graphite,'z');
        block(55,58,41,s*32,297,f*40,grey,polymer,12);
        rod(18,72,s*30,299,f*71,graphite,'y',polymer,24);
        rod(14,6,s*30,338,f*71,grey);
        rod(4,2,s*30,341,f*71,steel);
        rod(7,8,s*32,286,f*89,amber,'z');
        rod(4,10,s*32,286,f*90,ink,'z');
      }
    }
  }
  function rolls(count,w,r,y,z,start,pro){
    const pitch=(w-40)/count,bank=key.startsWith('ams-3')||key.endsWith('-combo');
    const palette=bank?[0x25836d,0xd58c43,0x4d596b,0x214c94,0xa1345a,0xb37a28,0x282a2c,0x77736c]:
      [0x7dd5cf,0xe6b050,0xcc5d63,0x5b90dd,0xf0efdf,0x7c8794,0x96b474,0x9794bc,0xb36a56];
    // Carry a separate local coordinate for each spool. Both banks share
    // the housing material, even when mounted on a printer of another width.
    const drum=(x,rr,length,col,flange,outer=false)=>{
      const g=new T.CylinderGeometry(rr,rr,length,outer?56:bank?36:40,1,!flange);
      g.rotateZ(-Math.PI/2).translate(x,y,z);
      const p=g.attributes.position,offset=batches.get(polymer).p.length/3;
      for(let i=0;i<p.count;i++)spoolDetail.push(offset+i,
        flange?(p.getZ(i)-z)/r:3+(p.getX(i)-x)/r,(p.getY(i)-y)/r);
      emit(g,col);
    };
    for(let j=0;j<count;j++){
      const x=(j-(count-1)/2)*pitch;
      drum(x,r*(bank?.949:.9),pitch-11,palette[(j+start)%palette.length],false);
      for(const s of [-1,1]){
        const pos=x+s*(pitch/2-4);
        const end=(s===1&&j===count-1)||(s===-1&&j===0);
        drum(pos,r,3,pro?0xd5d3cd:grey,true,end);
        if(end){
          rod(.29*r,2,pos+s*2.5,y,z,0x514f4b,'x',polymer,32);
          rod(.218*r,1,pos+s*3.5,y,z,black,'x',polymer,32);
        }
      }
      for(const s of [-1,1])rod(7,pitch-12,x,y-r*.86,z+s*r*.674,steel,'x',metal,12);
    }
  }

  function arch(w,d,h,y,z,lid){
    const profile=[];
    for(let j=0;j<=52;j++){
      const a=j*Math.PI/52,s=Math.sin(a),c=Math.cos(a),k=Math.hypot(s/h,c*2/d);
      profile.push([y+h*s,z+d*c/2,s/h/k,c*2/d/k]);
    }
    lid(()=>hood(profile,w,9,0x15181e,glass));
    for(const sign of [-1,1]){
      const x=sign*(w/2-10);
      block(18,5,d-27,x,y,z,ink,polymer,2,'y');
      rod(3,18,x,y+3,z-d/2,graphite,'x');
    }
  }
  function bankCase(w,d,top,bottom,count){
    // Side profile of the twin-row case. Both end arcs are tangent to the
    // same rising plane. The rear roll axis sits above the front axis.
    const f=d/2,large=count===5,r=large?128:119,slope=large?.217:.205;
    const zf=f-r-8,zr=-f+r+30,yr=top-r,yf=yr-(zf-zr)*slope;
    const a=Math.atan(slope),c=Math.cos(a),sn=Math.sin(a);
    const section=(angle,back,rr)=>{
      const y=Math.sin(angle),z=Math.cos(angle);
      return [(back?yr:yf)+rr*y,(back?zr:zf)+rr*z,y,z];
    };
    const curve=(lo,hi,back,rr,steps)=>Array.from({length:steps+1},(_,i)=>section(lo+(hi-lo)*i/steps,back,rr));
    const q=Math.PI/2;
    const arc=rr=>[
      ...curve(-a,0,false,rr,5),...curve(0,q-a,false,rr,24).slice(1),
      ...curve(q-a,q,true,rr,5),...curve(q,Math.PI-a,true,rr,25).slice(1),
    ];
    const belly=rr=>[...curve(Math.PI-a,3*q-a,true,rr,16),...curve(3*q-a,2*Math.PI-a,false,rr,16)];
    const mid=(yf+yr)/2,zc=(zf+zr)/2,run=(zf-zr)/c;
    root.userData.rollCenter=[0,(yf+10)*.001,(zf+7)*.001];
    const upper=yf-r*.51;
    // Sloped skirt on the printer, with the clear front following its taper.
    const mounted=key.endsWith('-combo');
    const lowerZ=mounted?D/2-42:f-19,backZ=mounted?-D/2+4:-f+11;
    block(w-67,4,d-96,0,bottom+11,9,0x12161a,polymer,7,'y');
    shell(0,[[bottom,w-6,lowerZ,backZ,19],[bottom+6,w,lowerZ,backZ,21],
      [bottom+10,w-1,lowerZ-2,backZ+1,20]],0x24292d,metal,6);
    // A continuous skirt turns in at each side before it meets the drum.
    // Leave the pane within the frame open so light reaches the feed paths.
    const foot=bottom+7,rise=upper+12-foot;
    const inset=y=>Math.min(1,(y-foot)/rise);
    const outer=y=>w/2-3-13*inset(y);
    const front=y=>lowerZ-2-12*inset(y);
    const back=y=>backZ+1+35*inset(y);
    const shape=[foot,foot+7,upper-33,upper-7,upper+13,upper+28];
    shell(0,shape.map(y=>[y,2*outer(y)-3,front(y)-2,back(y)+2,16]),0x11181c,glass);
    const plate=(path,t,side,finish,col)=>{
      const g=new T.ExtrudeGeometry(path,{depth:t,bevelEnabled:false,curveSegments:5});
      const p=g.attributes.position;
      for(let i=0;i<p.count;i++){
        const y=p.getY(i),z=p.getX(i);
        p.setXYZ(i,side*(outer(y)-t+p.getZ(i)),y,side*z);
      }
      // X and Z have exchanged roles. Preserve the outward winding.
      for(let i=0;i<p.count;i+=3){
        const a=vec().fromBufferAttribute(p,i);
        p.setXYZ(i,p.getX(i+1),p.getY(i+1),p.getZ(i+1));p.setXYZ(i+1,a.x,a.y,a.z);
      }
      g.computeVertexNormals();emit(g,col,finish);
    };
    const link=(a,b,wide,thick,col)=>{
      const g=new T.BoxGeometry(wide,a.distanceTo(b),thick);
      g.applyQuaternion(new T.Quaternion().setFromUnitVectors(vec(0,1,0),b.clone().sub(a).normalize()));
      emit(g.translate(...a.lerp(b,.5).toArray()),col);
    };
    for(const s of [-1,1]){
      // The opening follows the back wall and has a raised lower return.
      const low=foot+8,high=upper+12;
      const start=y=>s===1?back(y)+13:13-front(y),end=y=>s===1?front(y)-13:-back(y)-13;
      const window=(a,b,m)=>{
        const v=new T.Path(),l=start(a)+m,u=end(a)-m,k=start(b)+m,h=end(b)-m;
        v.moveTo(l+11,a);v.lineTo(u-11,a);v.quadraticCurveTo(u,a,u,a+11);
        v.lineTo(h,b-16);v.quadraticCurveTo(h,b,h-16,b);
        v.lineTo(k+16,b);v.quadraticCurveTo(k,b,k,b-16);
        v.lineTo(l,a+11);v.quadraticCurveTo(l,a,l+11,a);v.closePath();
        return v;
      };
      const border=new T.Shape(window(foot,high+21,0).getPoints(5));
      border.holes.push(window(low,high-27,9));
      plate(border,7,s,polymer,0x1b1d20);
      const a=vec(s*(w/2-12),foot,front(foot)-12);
      link(a,vec(s*(w/2-24),upper+24,front(upper)-12),16,19,ink);
      link(vec(s*(w/2-12),foot,back(foot)+12),vec(s*(w/2-25),upper+21,back(upper)+12),16,16,ink);
      // Route the outer feed tube around the corner of the front bank.
      const outerPath=new T.CubicBezierCurve3(vec(s*(w/2-39),foot+4,f-74),
        vec(s*(w/2-39),upper-28,f-103),vec(s*(w/2-47),upper-42,19),vec(s*(w/2-57),upper-23,-38));
      emit(new T.TubeGeometry(outerPath,23,3.5,8,false),0x353738,polymer);
    }
    const beamY=upper-21;
    block(w-106,4,78,0,foot+3,f-80,0x1d2023,polymer,3,'y');
    block(w-53,19,42,0,beamY,front(beamY)-27,0x16191b,polymer,6,'z',-.1);
    block(w-45,34,32,0,upper+9,front(upper)-17,0x16191c,polymer,7);
    for(const s of [-1,1]){
      const rise=upper-29-foot;
      const a=vec(s*(w/2-16),foot,front(foot)-10),b=vec(s*(w/2-29),upper-28,front(upper-28)-9);
      link(a,b,12,15,0x16191c);
      const curve=new T.QuadraticBezierCurve3(vec(s*(w/2-26),foot+.7*rise,front(upper-37)-10),
        vec(s*(w/2-29),upper-33,front(upper-28)-10),vec(s*(w/2-66),upper-32,front(upper-28)-10));
      emit(new T.TubeGeometry(curve,8,6.9,7,false),0x1a1e21);
    }
    const rear=new T.BoxGeometry(w-62,upper+21-bottom,14);
    emit(rear.rotateX(.21).translate(0,(upper+bottom+24)/2,-f+43),0x222629);
    shell(0,[[bottom+24,w*.41,-f+36,-f+3,5],[bottom+29,w*.45,-f+41,-f,6],
      [bottom+101,w*.45,-f+59,-f+17,6],[bottom+106,w*.41,-f+58,-f+21,5]],0x18191b);
    for(let j=0;j<7;j++)block(w*.36,3.6,4,0,bottom+44+j*7,-f+3.8+j*1.65,black,polymer,0,'z',.23);
    const channels=count*2-1;
    for(let j=0;j<channels;j++){
      const t=(j-(channels-1)/2)/(channels-1);
      const x=t*(w-122);
      const path=new T.CatmullRomCurve3([vec(x,foot+3,f-82),vec(.97*x,foot+50,f-85),
        vec(x*.65,upper-46,f-91),vec(x*.41,upper+14,f-122)]);
      emit(new T.TubeGeometry(path,16,4.2,8,false),0x62646a,metal);
      rod(7,17,x,foot+10,f-82,graphite);
      rod(7.2,4,x,foot+20,f-82,steel);
      block(20,16,30,x,foot+6,f-86,ink);
    }

    // Overlapping lips of the smoked visor, rounded tub and projecting latch.
    hood(belly(r-1),w-8,22,0x181b1e,polymer);
    const hingeY=yr+r*sn,hingeZ=zr-r*c;
    const lid=lidSections(root,batches,hingeY,hingeZ-2);
    lid(()=>{
      hood(arc(r),w-9,19,0x141619,glass);
      // Fine gasket under each end of the clear lid, on the same arc as the lip.
      const seal=arc(r-.9);
      for(const s of [-1,1]){
        const p=[],n=[],idx=[],g=new T.BufferGeometry();
        for(const [j,[y,z,ny,nz]] of seal.entries()){
          for(const dx of [-1,1]){
            p.push(s*(w/2-24)+dx*1.7,y,z);n.push(0,ny,nz);
          }
          const i=j*2;
          if(j)idx.push(i-2,i-1,i,i,i-1,i+1);
        }
        g.setAttribute('position',new T.Float32BufferAttribute(p,3));
        g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
        g.setIndex(idx);emit(g,0x434546,metal);
      }
      const crownY=mid+r*c,crownZ=zc+r*sn;
      rod(1.35,w-46,0,crownY-1.8,crownZ,alloy,'x',metal,10);
      block(w-50,2,4.7,0,crownY-3.4,crownZ-4,0x87898d,metal,0,'x',-a);
    });
    block(w-61,27,29,0,mid+17,zc,0x202326,polymer,6,'x',-a);
    for(let k=1;k<count;k++){
      const xx=(k-count/2)*(w-53)/count;
      block(24,27,21,xx,mid+38,zc,0x36393c,polymer,3,'x',-a);
      block(12,11,13,xx,mid+54,zc+3,0x9d531c,polymer,0,'x',-a);
      block(15,3,14,xx,mid+60,zc+4,0xc57729,polymer,0,'x',-a);
    }
    const seamW=run+2*r;
    const contour=(width,depth,R)=>{
      const path=new T.Path();
      for(let i=0;i<4;i++){
        const x=(i===0||i===3?1:-1)*(width/2-R),y=(i<2?1:-1)*(depth/2-R);
        path.absarc(x,y,R,i*q,(i+1)*q);
      }
      path.closePath();return path;
    };
    const outline=new T.Shape(contour(w-3,seamW+3,23).getPoints(8));
    outline.holes.push(contour(w-41,seamW-38,8));
    const rim=new T.ExtrudeGeometry(outline,{depth:9,bevelEnabled:false,curveSegments:7});
    emit(rim.translate(0,0,-4.5).rotateX(-q+a).translate(0,mid,zc),0x111419);
    for(const sign of [-1,1]){
      const x=sign*(w/2-5);
      block(10,29,seamW*.405,x,mid+.255*seamW*sn,zc-.255*seamW*c,0x27292b,polymer,13,'x',-a);
      block(3,3,seamW*.345,sign*(w/2-1.5),mid+.255*seamW*sn+10,zc-.255*seamW*c,grey,metal,1,'x',-a);
      block(3,16,48,sign*(w/2-2),yr+21,zr+6,graphite,metal,4,'x',-a);
      block(2,9,38,sign*(w/2-1),yr+21,zr+6,black,polymer,3,'x',-a);
      block(3,41,13,x,yr-50,zr-29,black,polymer,4,'x',-a);
      block(5,13,14,x,yr-64,zr-32,0x414549,metal,3,'x',-a);
      // Shallow ribs connect the split line with the radiused lower return.
      for(const [z0,u,v] of [[zf-16,-81,52],[zr+42,-68,50]]){
        const p=vec(sign*(w/2-3.7),mid-9-(z0-zc)*slope,z0);
        for(const dz of [u,v])
          link(p.clone(),vec(p.x,mid-76-(z0+dz-zc)*slope,z0+dz),1.5,13,0x1d2024);
      }
    }
    // Recessed hinge knuckles along the rear split line.
    for(const s of [-1,1]){
      const xx=s*w*.305;
      rod(7,68,xx,hingeY,hingeZ-2,ink,'x',polymer,16);
      for(const dx of [-1,1]){
        rod(7.5,13,xx+dx*24,hingeY,hingeZ-2,graphite,'x',polymer,16);
        block(14,24,9,xx+dx*24,hingeY-10,hingeZ+1,0x2b2c2e,polymer,0,'x',-a);
      }
    }
    const sy=yf-r*sn;
    const grip=w*.403;
    for(const s of [-1,1]){
      block(13,9,11,s*(grip/2-15),sy-2,f-9,0x111417);
      block(17,3,9,s*(grip/2-15),sy-8,f-10,0x1f2125);
    }
    lid(()=>{
      rod(8,grip-16,0,sy+3,f-8,0x282a2d,'x',polymer,28);
      for(const s of [-1,1])emit(new T.SphereGeometry(8,12,10).translate(s*(grip/2-8),sy+3,f-8),0x282a2d);
      block(grip-18,2,4,0,sy-4,f-6,ink);
    });
    block(w-43,30,8,0,sy-16,f-16,0x171a1d,polymer,8,'z',-.22);
    mark(large?'AMS 3H':'AMS 3P',w/2-101,sy-15,f-11.4,alloy,2.14);
    for(const [ny,nz] of [[yf,zf],[yr,zr]]){
      const n=ny===yf?count:count-1;
      rolls(n,w-13,99,ny,nz,ny===yf?3:0,true);
    }
  }

  function ams(w,d,h,base,kind,attached=false){
    const bank=kind.startsWith('ams-3'),pro=kind!=='ams',large=kind==='ams-3h';
    if(!bank)root.userData.rollCenter=[0,(base+h-95)*.001,0];
    const bottom=base+(attached?0:bank?(large?31:30):7),front=d/2;
    const cy=base+h-114;
    if(!attached){
      if(bank)shell(0,[[6,w-46,front-34,-front,14],[bottom-5,w-45,front-34,-front,14],
        [bottom,w-39,front-31,-front+1,13]],ink);
      if(bank)feet(w-53,d-55,-7,6);
      else feet(w,d,0,7);
    }
    if(bank){
      bankCase(w,d,base+h,bottom,large?5:4);
    }else{
      shell(0,[[bottom,w-28,front-11,-front+11,10],[bottom+5,w-15,front-5,-front+5,10],
        [bottom+11,w-6,front-2,-front+2,10]],ink);
      for(const dir of [-1,1]){
        block(16,6,d-6,dir*(w/2-10),cy-2,0,0x242629,polymer,6,'y');
        block(w-12,6,12,0,cy-2,dir*(front-7),0x242629,polymer,5,'y');
      }
      block(w-32,cy-bottom-8,14,0,(cy+bottom+8)/2,-front+8,graphite,polymer,4);
      for(const s of [-1,1])block(16,cy-bottom-7,d,s*(w/2-8),(cy+bottom+7)/2,0,graphite,polymer,6,'y');
      block(w-16,cy-bottom-6,5,0,(cy+bottom+6)/2,front-2.5,tint,glass,4);
      block(w-18,17,6,0,cy-7,front-3.5,ink);
      rolls(4,w,96,cy+3,-15,pro?3:1,pro);
      const lid=lidSections(root,batches,cy+3,3-front);
      arch(w-10,d-6,114,cy,0,lid);
      for(let j=0;j<4;j++){
        const x=(j-1.5)*(w-42)/4;
        block(46,65,25,x,cy-51,front-31,ink,polymer,4);
        rod(13,39,x,cy-69,front-22,steel);
        rod(13,4,x,cy-49,front-22,grey);
        rod(12,4,x,cy-88,front-22,graphite);
        for(const a of [-1,1])block(5,36,19,x+a*15,cy-38,front-24,grey,polymer,2);
        rod(6,8,x,cy-36,front-13,ink,'z');
        rod(8,21,x,cy-41,front-22,0xd18127);
        block(15,4,16,x,cy-33,front-22,amber,polymer,2);
        block(12,2,.5,x,cy-12,front-.25,white,light);
      }
      lid(()=>{
        block(29,6,15,0,cy+2,front-8,grey,polymer,2);
        for(const s of [-1,1]){
          block(31,5,24,s*(w/2-32),cy+2,front-19,graphite,polymer,2);
          block(16,3,16,s*(w/2-32),cy+5,front-20,grey,metal,1);
        }
      });
    }
    if(!bank)mark(pro?'AMS 2 PRO':'AMS',w/2-(pro?90:62),cy-6,front-.16,white,1.61);
  }
  function purifier(){
    // E1 front elevation is the narrow face. The depth includes the inlet.
    const mid=174.25;
    function skin(s,z,col){
      const edge=d=>[z-s*d,W-2*d,170.75-d,d-170.75,26-d];
      const profile=[[57,W,170.75,-170.75,26]];
      for(let i=0;i<=8;i++){
        const a=i*Math.PI/16;
        const row=edge(20*(1-Math.cos(a)));
        row[0]=z+s*20*(Math.sin(a)-1);
        profile.push(row);
      }
      shell(0,s>0?profile:profile.reverse(),col,polymer,10,mid);
    }
    skin(1,127,0xeeeeec);
    skin(-1,-112,0x707072);
    for(const x of [-63,63])for(const z of [-74,80])rod(8,3.5,x,1.75,z,ink,'y',polymer);
    for(const x of [-52,-27]){
      rod(7.8,.4,x,H-.3,80,graphite);
      rod(6.5,.6,x,H-.3,80,grey,'y',polymer);
    }
    mark('Bambu Lab E1',-29,44,127.16,graphite,1.32);
    block(45,45,2,-49,303,128,alloy,metal,10);
    block(41,41,1.8,-49,303,129.4,black,polymer,8);
    displayType='e1';
    emit(new T.PlaneGeometry(35,35).translate(-49,303,130.5),0xffffff,light,[244,0,244]);
    // Air inlet, recessed grille, outlet, power socket and bus port.
    const throat=[[56,112],[48,113],[43,115],[39,119],[36,125],[35,130.5],[31,130.5],[31,113]];
    emit(new T.LatheGeometry(throat.map(a=>new T.Vector2(...a)),48).rotateX(-Math.PI/2).translate(0,227,0),grey);
    rod(31,2,0,227,-113,steel,'z');
    for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){
      const x=6.4*(i+.5*(j&1)),y=5.54*j;
      if(x*x+y*y<780)rod(3,.6,x,227+y,-114.2,ink,'z',polymer,6);
    }
    block(146,71,3,0,54,-113.5,graphite,polymer,9);
    block(140,66,2,0,54,-115,black,polymer,7);
    for(let i=-18;i<=18;i++)block(1.55,62,5,i*3.7,54,-118,grey,polymer,1);
    block(47,18,3,47,106,-113.5,steel,metal,3);
    block(24,13,1,57,106,-115,black,polymer,4);
    for(const x of [51,63])rod(1.5,1,x,106,-116,alloy,'z');
    block(10,10,1,31,106,-115,ink,polymer);
    block(44,6,2,-47,103,-113,graphite,polymer,2);
  }
  if(key==='e1')purifier();
  else if(key==='ams-lite')lite();
  else if(key.startsWith('ams'))ams(W,D,H,0,key);
  else if(key.startsWith('a'))bedslinger();
  else if(key.endsWith('-combo')){
    const printer=getBambu('bambu-'+model),accessory=getBambu(model==='p3c'?'bambu-ams-3p':'bambu-ams-3h');
    const base=printer.dimensionsMm.height,{width,depth}=accessory.dimensionsMm;
    core(base);
    ams(width,depth,H-base,base,accessory.variant,true);
  }else core(H);
  for(const [name,{p,n,c,i,uv}] of batches){
    const g=new T.BufferGeometry();
    for(const [key,data] of [['position',p],['normal',n],['color',c]])g.setAttribute(key,new T.Float32BufferAttribute(data,3));
    g.setIndex(i);
    if(uv.length)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    const drums=name===polymer&&spoolDetail.length>0;
    if(drums){
      const local=new T.BufferAttribute(new Float32Array(2*p.length/3),2);
      for(let k=0;k<spoolDetail.length;k+=3)local.setXY(spoolDetail[k],spoolDetail[k+1],spoolDetail[k+2]);
      g.setAttribute('spool',local);
    }
    const clear=name===glass,trim=name===metal;
    const dome=clear&&(key.startsWith('ams-3')||key.endsWith('-combo'));
    const enclosed=clear&&!!root.userData.frontPane;
    const printer=row.category==='printer';
    const mat=name===light?new T.MeshBasicMaterial({vertexColors:true,map:panelMap(),alphaTest:.35,toneMapped:false}):new T.MeshStandardMaterial({
      vertexColors:true,roughness:clear?.18:trim?.34:.48,metalness:trim?.45:.06,
      transparent:clear,opacity:clear?(dome?.75:key.startsWith('ams')?.55:.64):1,depthWrite:!clear,
    });
    // Continuous softbox reflections on broad panes. Position is model-local
    // so the brushed finish stays on the case when the layout is rotated.
    if(name!==light){
      const threshold=key.endsWith('-combo')?getBambu('bambu-'+model).dimensionsMm.height/1000:2;
      mat.customProgramCacheKey=()=>[
        'bambu-studio-7',name,drums,dome,enclosed?threshold:0,printer,h2,
      ].join('-');
      mat.onBeforeCompile=shader=>{
        shader.vertexShader='varying vec3 vCase;\n'+shader.vertexShader.replace(
          '#include <begin_vertex>','#include <begin_vertex>\n vCase=position;');
        // Ring perforations and winding lines use analytic coverage.
        // Fade under minification instead of tessellating thousands of holes.
        const pattern=drums?`
          float rr=length(vRoll),fw=fwidth(rr),fade=fwidth(vRoll.x)*68.;
          if(vRoll.x>1.5){
            float wind=(vRoll.x-3.)*68.;
            float rib=cos(wind*6.2831853)*(1.-smoothstep(.24,.55,fade));
            outgoingLight*=(.83+.15*rib)*(1.0-.22*abs(vRoll.y));
          }else if(rr>.015){
            vec2 grid=vRoll*27.;
            grid.x+=mod(floor(grid.y),2.)*.5;
            float d=length(fract(grid)-.5);
            float aa=clamp(fw*14.,.04,.22);
            float dotMask=1.-smoothstep(.26-aa,.26+aa,d);
            float holes=mix(dotMask,.22,smoothstep(.012,.037,fw));
            float field=smoothstep(.28,.33,rr)*(1.-smoothstep(.9,.94,rr));
            outgoingLight*=1.-.94*field*holes;
            outgoingLight*=.74+.23*smoothstep(.92,.99,rr);
          }
        `:'';
        if(drums){
          shader.vertexShader='attribute vec2 spool; varying vec2 vRoll;\n'+shader.vertexShader.replace(
            '#include <begin_vertex>','#include <begin_vertex>\n vRoll=spool;');
          shader.fragmentShader='varying vec2 vRoll;\n'+shader.fragmentShader;
        }
        const finish=clear?`
          vec3 eye=normalize(vViewPosition);
          vec3 ray=reflect(-eye,normal);
          float edge=pow(1.0-clamp(dot(normal,eye),0.0,1.0),3.0);
          float strip=ray.x*.56+ray.y+vCase.x*.95+vCase.y*.52;
          float soft=1.0-smoothstep(.02,.42,abs(strip-.16));
          float glint=1.0-smoothstep(.002,.024,abs(strip-.25));
          float pane=vCase.x*1.45+vCase.y*.64+ray.x*.25;
          float window=smoothstep(.16,.17,pane)*(1.0-smoothstep(.34,.45,pane));
          float band=smoothstep(.14,.15,pane)*(1.0-smoothstep(.153,.155,pane));
          float sky=smoothstep(.0,.85,normal.y);
          outgoingLight=outgoingLight*.24+vec3(.77,.87,1.)*(.007+.075*edge+.036*soft+.018*glint+.065*window+.024*band+.031*sky);
          float softbox=1.0-smoothstep(.0,.195,abs(ray.y-.74));
          float line=1.0-smoothstep(.0,.04,abs(ray.y-.73));
          float across=smoothstep(.06,.23,abs(normal.y))*(1.0-smoothstep(.65,.89,abs(normal.y)));
          outgoingLight*=1.0-.48*sky;
          float canopy=smoothstep(.50,.73,normal.y)*max(0.0,normal.z);
          outgoingLight+=vec3(.04,.044,.048)*canopy;
          float strip2=1.-smoothstep(.022,.07,abs(ray.y-.42+.034*ray.x));
          outgoingLight+=vec3(.092,.098,.10)*strip2*across;
          float lateral=1.-smoothstep(.18,.46,abs(ray.x+.6));
          outgoingLight+=vec3(.024,.025,.028)*lateral*edge;
          outgoingLight+=vec3(.86,.92,.98)*(.35*softbox+.14*line)*across;
          diffuseColor.a=clamp(diffuseColor.a+.15*edge-.12*canopy,0.,1.);
          ${dome?`
          float flank=smoothstep(.64,.95,abs(normal.x));
          float topLight=smoothstep(.2,.89,normal.y);
          outgoingLight*=1.-.5*topLight;
          float acrossRolls=1.-smoothstep(.025,.34,abs(ray.y-.64+ray.x*.095));
          float shine=.14*acrossRolls+.08*exp(-1500.*pow(abs(ray.y-.576+ray.x*.095),2.));
          outgoingLight+=vec3(.80,.88,.98)*shine*across;
          diffuseColor.a=clamp(diffuseColor.a+.10*topLight+.03*flank,0.,.965);`:''}
          ${enclosed?`
          if(vCase.y<${threshold.toFixed(4)}){
            float vertical=clamp(vCase.y*1.9,0.,1.);
            float turn=1.-smoothstep(.02,.64,abs(ray.x+.75));
            vec3 reflected=inverseTransformDirection(ray,viewMatrix);
            float sweep=dot(reflected,vec3(.84,.39,.23))+.9*vCase.x+.24*vCase.y;
            float broad=1.-smoothstep(.04,.52,abs(sweep-.46));
            float returnLight=1.-smoothstep(.008,.043,abs(sweep-.19));
            float shade=smoothstep(.25,.35,ray.y-.15*ray.x);
            outgoingLight=outgoingLight*.48+vec3(.016,.016,.017)*(.23+vertical+.5*turn);
            outgoingLight+=vec3(.035,.036,.039)*turn*shade;
            float sheen=abs(ray.x*.72+ray.y*.48-vCase.x*.55+.22);
            outgoingLight+=vec3(.017,.019,.021)*(1.-smoothstep(.03,.56,sheen));
            diffuseColor.a=min(.86,.54+edge*.32-.2*vertical);
            ${h2?`
            // The H2 front has a smoked lower skirt and a soft overhead reflection.
            float falloff=smoothstep(.185,.567,vCase.y);
            float sheenTop=1.-smoothstep(.06,.44,abs(ray.y-.48));
            outgoingLight=vec3(1.,.974,1.01)*(.0024+.017*falloff+.026*edge+
              .027*sheenTop*falloff+.010*turn+.006*shade);
            diffuseColor.a=.54-.22*falloff+.29*edge;
            `:''}
            outgoingLight+=vec3(.80,.90,1.)*(.067*broad+.031*returnLight)*(.18+.82*vertical);
            float seam=1.-smoothstep(.002,.014,abs(sweep-.22));
            outgoingLight+=vec3(.71,.87,1.)*.084*seam*vertical;
            diffuseColor.a*=1.-.14*vertical;
          }`:''}
        `: `
          vec3 eye=normalize(vViewPosition);
          vec3 ray=reflect(-eye,normal);
          float soft=1.0-smoothstep(.0,.7,abs(ray.x-.26+ray.y*.47));
          float edge=pow(1.0-clamp(dot(normal,eye),0.0,1.0),3.0);
          float detail=1.-smoothstep(.00023,.00072,length(fwidth(vCase)));
          float brushed=mix(.5,fract(sin(dot(floor(vCase*2100.),vec3(1.71,7.35,3.11)))*1500.),detail);
          vec3 roomRay=inverseTransformDirection(ray,viewMatrix);
          float streak=1.-smoothstep(.02,.31,abs(roomRay.x+.45*roomRay.y+vCase.x-.28));
          float anodized=cos(vCase.y*4900.)*detail;
          float grad=clamp(.48+vCase.y*.9-vCase.x*.62+vCase.z*.36,0.,1.);
          float bounce=smoothstep(.0,.075,vCase.y);
          outgoingLight*=(.54+.33*soft+.12*normal.y+.032*brushed+.29*grad)*(.75+.25*bounce);
          outgoingLight+=vec3(.86,.92,1.)*(.032*edge+.009*soft+.018*streak)*(.52+.48*bounce);
          ${printer?`
          float gleam=1.-smoothstep(.0,.19,abs(roomRay.x-.27*roomRay.y-.3*vCase.y+.8*vCase.z-.14));
          outgoingLight+=vec3(.86,.92,1.)*gleam*(.037+.085*edge)*grad;
          `:''}
          ${h2&&name===polymer?`
          // Perforated rear covers. Blend to the mean aperture area at room scale.
          vec2 ventScale=fwidth(vCase.xy)*vec2(196.08,227.27);
          if(vCase.z<-.2402 && vCase.z>-.2418){
            vec2 p=vCase.xy*1000.;
            vec2 delta=abs(vec2(abs(p.x)-114.,p.y-238.));
            bool vents=delta.x<66. && delta.y<30.;
            bool intake=abs(p.x-94.)<49. && abs(p.y-119.)<7.;
            if(vents||intake){
              vec2 uv=p/vec2(5.1,4.4);
              float footprint=max(ventScale.x,ventScale.y);
              uv.x+=mod(floor(uv.y),2.)*.5;
              float radius=length((fract(uv)-.5)*vec2(1.,.865));
              float blur=clamp(.44*footprint,.016,.22);
              float mask=1.-smoothstep(.34-blur,.34+blur,radius);
              outgoingLight*=1.-.94*mix(mask,.42,smoothstep(.15,.51,footprint));
            }
          }`:''}
          ${trim?`
          float satin=.5+.5*cos(ray.x*3.4-ray.y*.84+.23);
          float rim=1.-smoothstep(.0,.23,abs(ray.x+.43+ray.y*.25));
          outgoingLight*=.77+.21*satin+.038*brushed+.108*streak+.024*anodized;
          outgoingLight+=vec3(.92,.95,1.)*(.12*rim+.022*edge);
          `:''}
        `;
        shader.fragmentShader='varying vec3 vCase;\n'+shader.fragmentShader.replace(
          '#include <opaque_fragment>',finish+pattern+'\n#include <opaque_fragment>');
        if(!clear)shadeChamber(shader,'vCase');
      };
    }
    if(enclosed)keepGlazing(mat);
    const part=new T.Mesh(g,mat);
    part.name=name;part.castShadow=!clear;part.receiveShadow=!clear;root.add(part);
  }
  return root;
}
