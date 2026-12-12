// Original placement references. Millimetres, front +Z. The spools illustrate
// capacity only. No product photos or manufacturer geometry are embedded.
import {BQDRY_MODELS,createBqDryModel} from './layout-biqu-bqdry.mjs?v=531eac86f2e1829164cf';

export const DRYERS = Object.freeze([...BQDRY_MODELS, ...[
  ['sunlu-filadryer-s4','SUNLU FilaDryer S4','s4',458,218,312,'https://store.sunlu.com/products/sunlu-filadryer-s4'],
  // Standard case. The manufacturer's drawing puts the controls on the 205 mm side.
  ['eibos-polyphemus','EIBOS Polyphemus','polyphemus',205,275,317,'https://shop.eibos3d.com/products/pre-order-eibos-3d-filament-dryer-polyphemus'],
  // 500 mm case plus an estimated 40 mm for the top Autoloader controller.
  ['drywise-v15','Drywise v1.5','drywise',145,590,540,'https://drywise.co/products/drywise-in-line-filament-dryer-v1-5-with-autoloader'],
].map(([id,label,variant,width,depth,height,sourceURL])=>Object.freeze({
  id,label,variant,sourceURL,component:'unit',category:'filament-dryer',available:true,
  dimensionsMm:Object.freeze({width,depth,height}),
}))]);
export const getDryer = id => DRYERS.find(row=>row.id===id);

export function createDryerModel(T,row){
  if(row.component!=='unit')return createBqDryModel(T,row);
  const s4=row.id==='sunlu-filadryer-s4';
  if(!s4&&row.id!=='eibos-polyphemus'&&row.id!=='drywise-v15')throw new Error('Unknown dryer');
  const root=new T.Group(), batches=new Map();
  root.name=row.label;
  const black=0x111419, body=0x292c31, edge=0x41454b, rubber=0x090b0e;
  const steel=0x90999f, mint=0x95db41, white=0xe9f4f3;
  const shell=row.id==='drywise-v15'?'Housing and loader':'Housing and spools', glass='Cover', trim='Metal trim', lcd='Display';
  // Merge by finish so that small mouldings, strands and digits cost no
  // additional draw calls. Cache ownership is the same as for the BIQU units.
  function add(g,color,x,y,z,finish=shell){
    if(!batches.has(finish))batches.set(finish,{p:[],n:[],c:[],i:[]});
    const {p,n,c,i}=batches.get(finish),offset=p.length/3,tint=new T.Color(color);
    const {position:v,normal:w}=g.attributes;
    for(let k=0;k<v.count;k++){
      p.push((v.getX(k)+x)*.001,(v.getY(k)+y)*.001,(v.getZ(k)+z)*.001);
      n.push(w.getX(k),w.getY(k),w.getZ(k));c.push(tint.r,tint.g,tint.b);
    }
    if(g.index)for(const k of g.index.array)i.push(k+offset);
    else for(let k=0;k<v.count;k++)i.push(k+offset);
    g.dispose();
  }
  const box=(c,x,y,z,w,h,d,m,angle=0)=>add(new T.BoxGeometry(w,h,d).rotateZ(angle),c,x,y,z,m);
  // Extruded rounded rectangles in the front, top or side plane.
  function plate(c,x,y,z,w,h,d,r,axis='z',m){
    const a=w/2,b=h/2,f=new T.Shape();
    f.moveTo(-a+r,-b);f.lineTo(a-r,-b);f.quadraticCurveTo(a,-b,a,-b+r);
    f.lineTo(a,b-r);f.quadraticCurveTo(a,b,a-r,b);f.lineTo(-a+r,b);
    f.quadraticCurveTo(-a,b,-a,b-r);f.lineTo(-a,-b+r);f.quadraticCurveTo(-a,-b,-a+r,-b);
    const g=new T.ExtrudeGeometry(f,{depth:d,bevelEnabled:false,curveSegments:4}).translate(0,0,-d/2);
    if(axis==='y')g.rotateX(-Math.PI/2);
    if(axis==='x')g.rotateY(Math.PI/2);
    add(g,c,x,y,z,m);
  }
  function disk(c,x,y,z,r,l,axis='z',m,n=24){
    const g=new T.CylinderGeometry(r,r,l,n);
    if(axis==='x')g.rotateZ(-Math.PI/2);
    if(axis==='z')g.rotateX(Math.PI/2);
    add(g,c,x,y,z,m);
  }
  // Annular sections leave the reel centres open.
  function reel(x,y,z,color){
    const half=s4?36:38;
    function ring(c,lo,hi,r0,r1,m,start=0,sweep=2*Math.PI){
      const profile=[[r0,lo],[r1,lo],[r1,hi],[r0,hi],[r0,lo]].map(p=>new T.Vector2(...p));
      const g=new T.LatheGeometry(profile,Math.ceil(40*sweep/(2*Math.PI)),start,sweep);
      if(s4)g.rotateX(Math.PI/2);else g.rotateZ(-Math.PI/2);
      add(g,c,x,y,z,m);
    }
    ring(black,-half,half,26,34);
    ring(color,-half+2,half-2,34,89);
    // The S4 sidewalls hide the outer surface of the windings.
    if(!s4)for(let j=-5;j<=5;j++){
      const band=new T.CylinderGeometry(89.5,89.5,1.1,40,1,true).rotateZ(-Math.PI/2);
      add(band,new T.Color(color).multiplyScalar(.81),x+j*6,y,z);
    }
    for(const side of [-1,1]){
      const t=side*half;
      ring(s4?edge:0xc5d5d8,t-1,t+1,26,100,s4?shell:glass);
      ring(s4?edge:steel,t-1.5,t+1.5,98,100.4);
      ring(black,t-2,t+2,25,29);
      if(s4){
        const face=t+side*1.4;
        ring(body,face-.3,face+.3,30,35);
        ring(body,face-.3,face+.3,91,95);
        for(let j=0;j<3;j++)ring(color,face-.15,face+.15,41,87,shell,j*2.094+.4,.58);
        // Recess marks only on the two outward-looking pairs of flanges.
        if(side*z>0)for(let r=41;r<=88;r+=9)for(let j=0;j<3;j++){
          for(let a=1.08;a<2.39;a+=9/r){
            const v=a+j*2*Math.PI/3;
            add(new T.CircleGeometry(2.55,7).rotateY(side>0?0:Math.PI),rubber,
              x+r*Math.sin(v),y-r*Math.cos(v),z+face);
          }
        }
      }
    }
  }
  function digits(x,y,z,c){
    const bars=[[0,6,5,1],[3,3,1,5],[3,-3,1,5],[0,-6,5,1],[-3,-3,1,5],[-3,3,1,5],[0,0,5,1]];
    for(const [k,num] of [5,0,0,4,0,0].entries()){
      const dx=x+k*9+(k>1?8:0)+(k>3?4:0);
      for(const b of num===0?[0,1,2,3,4,5]:num===4?[1,2,5,6]:[0,2,3,5,6]){
        const [u,v,w,h]=bars[b];box(c,dx+u,y+v,z,w,h,.5,lcd);
      }
    }
    for(const dy of [-3,3])box(c,x+41.5,y+dy,z,1,1,.5,lcd);
  }
  // Small block lettering on the face, built from strokes.
  function mark(word,x,y,z,c,k){
    const letters={S:'02536',U:'13245',N:'1245',L:'543',E:'05463',I:'7',B:'0123456',O:'012345'};
    const strokes=[[0,4,5,1],[2.5,2,1,4],[2.5,-2,1,4],[0,-4,5,1],[-2.5,-2,1,4],[-2.5,2,1,4],[0,0,5,1],[0,0,1,8]];
    for(const ch of word){
      for(const i of letters[ch]){const [a,b,w,h]=strokes[i];box(c,x+a*k,y+b*k,z,w*k,h*k,.4);}
      if(ch==='N')box(c,x,y,z,k,9*k,.4,shell,.54);
      x+=8*k;
    }
  }
  // Drywise v1.5 manual pp. 7–10, 33. The narrow face with the screen
  // points forward. Fittings, cabling and the controller are photo estimates.
  function drywise(){
    const orange=0xff6817,ink=0x11151c,hot=0xff471b,cream=0xe3c79e;
    const tube=(points,r,c=black)=>add(new T.TubeGeometry(
      new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v))),28,r,7,false
    ),c,0,0,0);
    plate(0x202226,0,252,24.5,144.6,496,495,4);
    plate(black,0,3,24.5,142,490,2,4,'y');
    for(const s of [-1,1]){
      const z=s>0?273:-224;
      plate(orange,0,252,z,138,491,2,3);
      for(const x of [-59,59])for(const y of [15,488]){
        disk(black,x,y,z+s*1.6,3,1.2);
        disk(edge,x,y,z+s*2.3,1.25,.4,'z',trim,6);
      }
      for(const t of [-1,1])disk(rubber,s*56,1,t*223+25,10,2,'y');
      // Staggered perforations surround three unpunched zigzags.
      for(let j=-12;j<=12;j++)for(let i=-12;i<=12;i++){
        const u=i*5.8+(j%2)*2.9,v=j*5.8;
        const offset=17*(1-Math.abs(Math.abs(v)-24)/24)*Math.sign(v);
        if(Math.abs(v)<48&&[-42,0,42].some(b=>Math.abs(u-b-offset)<10))continue;
        add(new T.CircleGeometry(2.04,7).rotateY(s*Math.PI/2),0x040506,s*72.5,252+v,25+u);
      }
    }
    for(const y of [351,391])disk(rubber,-71.5,y,132,4,2,'x');
    // Portrait touchscreen, corner fixings and standby interface.
    plate(ink,0,392,283,82,130,18,7);
    plate(edge,0,392,292,79,127,2,6);
    plate(rubber,0,392,293.5,65,103,1.5,2);
    box(0xb9d8e5,0,392,294.5,59,92,.5,lcd);
    for(const s of [-1,1]){
      box(ink,0,392+s*41,294.84,59,10,.16,lcd);
      for(const t of [-1,1])disk(black,35*s,392+t*59,293.8,2.5,2,'z',trim,8);
    }
    box(hot,0,371,294.84,50,9,.16,lcd);
    for(const [x,y,w,c] of [[0,371,23,white],[0,393,22,ink],[0,389,13,ink],[0,433,20,hot],[18,422,8,ink]])
      box(c,x,y,294.97,w,1,.06,lcd);
    for(const x of [-19,0,19])disk(x?steel:white,x,351,294.95,1.65,.1,'z',lcd);
    disk(ink,0,403,294.95,2.6,.1,'z',lcd);
    disk(hot,10,422,294.95,2,.1,'z',lcd);
    // USB-C socket and illuminated function button.
    for(const y of [182,128]){
      disk(black,0,y,275.5,13,3);
      disk(y===128?hot:steel,0,y,277.3,10,1,'z',y===128?lcd:trim);
      disk(ink,0,y,278,8.5,1);
    }
    plate(steel,0,182,279,10,4,1,1.8,'z',trim);
    plate(rubber,0,182,279.65,8,2.5,.4,1);
    // Stencil on the orange fascia. Coordinates are local line endpoints.
    for(const [i,lines] of [
      '0009 0939 3957 5752 5230 3000','0009 0949 4957 5755 5505 2550',
      '0925 5925 2520','0926 2603 0320','0926 2603 0320','0926 2603 0320',
      '2029','5909 0905 0555 5550 5000','0900 0959 0555 0050'
    ].entries())for(const seg of lines.split(' ')){
      const [x,y,u,v]=[...seg].map(Number),a=u-x,b=v-y;
      box(ink,i*9-38+(x+u)/2,53+(y+v)/2,274.3,Math.hypot(a,b)+.6,1.65,.6,shell,Math.atan2(b,a));
    }
    // Controller on the lid. Paired leads run along the top to the rear motors.
    plate(black,0,519,238,98,38,61,3);
    plate(body,0,539,238,96,60,2,3,'y');
    for(const x of [5,14]){
      tube([[x,515,208],[x,510,140],[x,505,32],[x,505,-134],[x,505,-216],[x,492,-235],[x,455,-239]],3.1);
      disk(edge,x,515,201,5.4,13);
    }
    plate(black,9,506,-112,31,12,13,2);
    for(const x of [-2,20])disk(steel,x,512,-112,2,1,'y',trim);
    // Removable desiccant tube with a granular core, transparent sleeve,
    // two elbow connectors and a knurled cap. Back view places it on the left.
    const x=38,z=-263;
    for(const y of [157,464]){
      disk(steel,x,y,-232,11,14,'z',trim);
      disk(white,x,y,-250,9,32);
      add(new T.SphereGeometry(9,14,10),white,x,y,z);
      disk(white,x,y+(y===157?17:-17),z,9,34,'y');
    }
    disk(cream,x,320,z,24,213,'y',shell,36);
    disk(0xd1e5f0,x,319,z,26,224,'y',glass,36);
    for(let j=0;j<47;j++)for(let k=0;k<34;k++){
      const a=(k+(j%2)*.5)*Math.PI/17;
      add(new T.CircleGeometry(1.79,6).rotateY(a),[0xb4956c,0xf4e2bd,0xcfad7a][(k*17+j*13+k*j)%3],
        x+24.18*Math.sin(a),216+4.48*j,z+24.18*Math.cos(a));
    }
    for(const s of [-1,1]){
      const g=new T.CylinderGeometry(s>0?10:26,s>0?26:10,17,28);
      add(g,0xcdd1cd,x,s>0?439:189,z,trim);
    }
    disk(steel,x,204,z,29,23,'y',trim,36);
    for(let i=0;i<5;i++)disk(0xbdc5c8,x,195+4.3*i,z,30,1.3,'y',trim,36);
    // Upper input and inclined lower output with open metal collets.
    function port(x,y,angle){
      const d=new T.Vector3(0,Math.sin(angle),-Math.cos(angle));
      function mount(g,c,h,m){
        add(g.rotateX(angle),c,x,y+h*d.y,-225+h*d.z,m);
      }
      mount(new T.CylinderGeometry(26,26,56,28).rotateX(-Math.PI/2),black,27);
      mount(new T.CylinderGeometry(13,19,7,24).rotateX(-Math.PI/2),body,57.5);
      mount(new T.CircleGeometry(2,18).rotateY(Math.PI),rubber,61.2);
      const section=[[2,61],[8.4,61],[8.4,65],[6,65],[6,67],[7,67],[7,70],[2,70],[2,61]];
      mount(new T.LatheGeometry(section.map(p=>new T.Vector2(...p)),24).rotateX(-Math.PI/2),0xc3ab83,0,trim);
    }
    port(-27,470,0);
    plate(black,-48,476,-255,46,62,55,7);
    disk(body,-70,472,-253,18,4,'x');
    port(6,128,.65);
    plate(black,1,114,-250,63,63,51,7);
    disk(body,1,83,-251,18,5,'y');
    tube([[14,455,-239],[8,431,-252],[-32,419,-260],[-51,446,-260]],3);
    tube([[5,455,-239],[5,411,-237],[5,209,-237],[26,122,-246],[23,104,-252]],3);
    plate(ink,-30,46,-227,43,56,5,7);
    plate(rubber,-30,56,-230,29,21,2,4);
    for(const i of [-1,0,1])box(steel,-30+i*8,i?54:60,-232,2.5,5,3,trim);
    box(0xc02d18,-30,31,-232,15,10,5);
    box(white,-34,31,-235,1,4,.5);
  }
  if(row.id==='drywise-v15')drywise();
  else if(s4){
    plate(body,0,52,-1,458,216,78,12,'y');
    plate(black,0,15,0,451,209,8,11,'y');
    for(const s of [-1,1]){
      disk(steel,s*207,4,0,4,171,'z',trim);
      for(const side of [-1,1]){
        disk(steel,s*207,9,side*84,4,10,'y',trim);
        box(black,s*214,196,side*95,14,210,14);
        reel(s*107,194,side*48,s<0?(side>0?0xf2b73a:0xf06c42):(side>0?0x25bbaf:0x5b90db));
      }
      plate(body,s*221,198,0,194,214,15,8,'x');
      plate(edge,s*228.5,228,0,146,18,1,6,'x');
      for(const sign of [-1,1]){
        disk(black,s*228,267,sign*56,6,2,'x');
        add(new T.BoxGeometry(1,68,13).rotateX(sign*.46),edge,s*228.4,180,sign*21);
      }
      for(let i=-6;i<=6;i++)box(rubber,s*228.6,36,i*10,0.8,22,4);
      box(mint,s*131,114,106.7,117,2.3,1,lcd);
    }
    box(black,0,199,0,7,217,192);
    plate(edge,0,71,94,422,97,20,9);
    plate(0x303844,0,161,105,425,269,1.4,9,'z',glass);
    plate(0x303844,0,195,-105,425,199,1.4,9,'z',glass);
    for(const s of [-1,1]){
      box(black,0,298,102*s,422,10,8);
      for(const x of [-1,1])box(black,217*x,159,102*s,12,281,8);
      plate(body,s*112,305,0,221,213,8,8,'y');
      for(const sign of [-1,1])for(const dz of [35,76]){
        disk(rubber,193*s,310,sign*dz,5.6,4,'y');
        disk(edge,193*s,311,sign*dz,2.7,2,'y');
      }
      box(edge,s*5,309,0,2,1,177);
      for(let j=-12;j<=12;j++)box(body,s*108,309.2,j*6,144,.45,1);
      for(const z of [-83,83])box(edge,s*112,309.4,z,143,.7,1.2);
    }
    plate(edge,0,78,105,113,72,5,12);
    plate(white,0,78,108,99,59,1,9,'z',lcd);
    digits(-28,78,108.75,black);
    mark('SUNLU',-9,96,108.8,black,.55);
    for(const s of [-1,1])for(const y of [91,96])box(edge,s*30,y,108.7,16,1.7,.5);
    for(let j=0;j<4;j++){
      const x=(j-1.5)*21;
      plate(body,x,59,108.72,10,9,.3,2);
      box(white,x,59,108.92,6,4,.1,lcd);
    }
    mark('SUNLU',-184,274,106.4,mint,1.51);
  }else{
    for(const s of [-1,1]){
      for(const t of [-1,1])disk(black,82*s,4,117*t,9,8,'y');
      reel(s*42,172,0,s<0?0x8ed32e:0xebe5b8);
    }
    plate(body,0,36,-1.5,205,272,58,6,'y');
    // Manual pp. 2 and 8. Front is +Z. Five outlets sit on the
    // base seam, three on the rear edge of the lid. Positions estimated.
    const xs=[-48,0,48],tau=2*Math.PI;
    function circle(x,y,r){
      return new T.Shape(Array.from({length:32},(_,i)=>
        new T.Vector2(x+r*Math.cos(i*tau/32),y+r*Math.sin(i*tau/32))));
    }
    function panel(f,c,y,z,d,top=true,m){
      const g=new T.ExtrudeGeometry(f,{depth:d,bevelEnabled:false}).translate(0,0,-d/2);
      if(top)g.rotateX(-Math.PI/2);
      add(g,c,0,y,z,m);
    }
    for(const s of [-1,1]){
      box(black,s*93,67,0,19,9,245);
      const lip=new T.Shape();
      lip.moveTo(-102.5,0);lip.lineTo(102.5,0);lip.lineTo(102.5,9);lip.lineTo(-102.5,9);
      for(const x of s>0?xs:[-48,48])lip.holes.push(circle(x,5.3,2.6));
      panel(lip,body,62.5,s*130,15,false);
      for(const t of [-1,1]){
        box(black,97*s,172,132*t,10,202,10);
        disk(steel,97*s,277,132*t,2.5,1,'y',trim);
      }
      box(0x9bb5bc,100*s,172,0,1.5,201,254,glass);
      box(0x9bb5bc,0,172,135*s,184,201,1.5,glass);
      box(black,98*s,273,0,9,8,275);
      box(black,0,273,133*s,187,8,9);
      for(let i=-7;i<=7;i++)box(rubber,102*s,17,i*9,1,19,5);
      box(edge,s*89,36,135,3,56,2,shell,-s*.12);
      box(black,s*79,36,135,14,56,2,shell,-s*.12);
      disk(edge,0,71,66*s,5,179,'x',trim);
    }
    // In the horizontal panel's local coordinates +Y points toward the back.
    const lid=new T.Shape(),rear=112,vent=60;
    lid.moveTo(-93,-127.5);lid.lineTo(93,-127.5);lid.lineTo(93,127.5);lid.lineTo(-93,127.5);
    for(const x of xs){
      lid.holes.push(circle(x,rear,3));
      const collar=circle(x,0,5);
      collar.holes.push(circle(x,0,3));
      panel(collar,rubber,277,-rear,2);
    }
    lid.holes.push(circle(0,-vent,16));
    panel(lid,0x9bb5bc,275,0,2,true,glass);
    const dial=circle(0,0,20);
    for(let i=0;i<3;i++){
      const slot=new T.Path(),a=tau*i/3;
      slot.absarc(0,0,15,a-.62,a+.62);
      slot.absarc(0,0,10,a+.62,a-.62,true);
      dial.holes.push(slot);
    }
    panel(dial,black,277.5,vent,3);
    disk(steel,0,279.5,vent,4,1,'y',trim);
    for(let i=0;i<3;i++){
      const a=(i+.5)*tau/3;
      add(new T.BoxGeometry(10,1.3,2).rotateY(a),edge,12*Math.cos(a),279.65,vent-12*Math.sin(a));
    }
    for(const s of [-1,1]){
      box(black,s*69,292,0,15,37,22,shell,s*.29);
      disk(steel,s*72,282,11,2,1,'z',trim);
    }
    plate(black,0,309,0,141,16,22,7);
    plate(black,0,37,135,136,53,3.5,5);
    plate(rubber,0,37,137,118,43,.6,3);
    digits(-28,33,137.25,white);
    for(const s of [-1,1]){
      for(const y of [25,37,49])disk(white,49*s,y,137.42,1.6,.1,'z',lcd,8);
      for(let j=0;j<4;j++)box(steel,s*(6+10*j),49,137.41,7,3,.1,lcd);
    }
    mark('EIBOS',-19,153,136.4,black,1.2);
  }
  for(const [name,{p,n,c,i}] of batches){
    const geo=new T.BufferGeometry();
    for(const [key,data] of [['position',p],['normal',n],['color',c]])geo.setAttribute(key,new T.Float32BufferAttribute(data,3));
    geo.setIndex(i);
    const clear=name===glass,metal=name===trim;
    const mat=name===lcd?new T.MeshBasicMaterial({vertexColors:true}):new T.MeshStandardMaterial({
      vertexColors:true,roughness:clear?.18:metal?.32:.57,metalness:metal?.6:.07,
      transparent:clear,depthWrite:!clear,opacity:clear?(s4?.43:.14):1,
    });
    // A grazing highlight makes the transparent cover visible in the
    // editor even without the optional environment used for stills.
    if(clear)mat.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 eye=normalize(vViewPosition);
        float rim=pow(1.0-clamp(dot(normal,eye),0.0,1.0),3.0);
        vec3 ray=reflect(-eye,normal);
        float strip=1.0-smoothstep(0.025,0.09,abs(ray.x*.45+ray.y-.28));
        outgoingLight+=vec3(.8,.9,1.)*(.035+.22*rim+.095*strip);
        diffuseColor.a+=.19*rim;
        #include <opaque_fragment>`);
    };
    const mesh=new T.Mesh(geo,mat);
    mesh.name=name;mesh.castShadow=!clear;mesh.receiveShadow=!clear;root.add(mesh);
  }
  return root;
}
