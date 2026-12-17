import {lidSections} from './layout-model-parts.mjs?v=36a530a162d8323b399d';
// Original placement references. Millimetres, front +Z. The spools illustrate
// capacity only. No product photos or manufacturer geometry are embedded.
import {BQDRY_MODELS,createBqDryModel,dryerLettering} from './layout-biqu-bqdry.mjs?v=db9845671582c7d6c326';

export const DRYERS = Object.freeze([...BQDRY_MODELS, ...[
  ['sunlu-filadryer-s4','SUNLU FilaDryer S4','s4',458,218,312,'https://store.sunlu.com/products/sunlu-filadryer-s4'],
  // Standard case. The manufacturer's drawing puts the controls on the 205 mm side.
  ['eibos-polyphemus','EIBOS Polyphemus','polyphemus',205,275,317,'https://shop.eibos3d.com/products/pre-order-eibos-3d-filament-dryer-polyphemus'],
  // 500 mm case plus an estimated 40 mm for the top Autoloader controller.
  ['drywise-v15','Drywise v1.5','drywise',145,590,540,'https://drywise.co/products/drywise-in-line-filament-dryer-v1-5-with-autoloader'],
  ['creality-spacepi-x4','Creality SpacePi X4','x4',382,290,270,'https://www.creality.com/uk/products/creality-spacepi-x4'],
  ['bambu-ams-ht','Bambu Lab AMS HT','ht',114,280,245,'https://wiki.bambulab.com/en/ams-ht/manual/intro-and-connection-guide'],
].map(([id,label,variant,width,depth,height,sourceURL])=>Object.freeze({
  id,label,variant,sourceURL,component:'unit',category:'filament-dryer',available:true,
  dimensionsMm:Object.freeze({width,depth,height}),
}))]);
export const getDryer = id => DRYERS.find(row=>row.id===id);

export function createDryerModel(T,row){
  if(row.component!=='unit')return createBqDryModel(T,row);
  const s4=row.id==='sunlu-filadryer-s4';
  const x4=row.id==='creality-spacepi-x4',ht=row.id==='bambu-ams-ht';
  if(!s4&&!ht&&!x4&&row.id!=='eibos-polyphemus'&&row.id!=='drywise-v15')throw new Error('Unknown dryer');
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
    const half=ht?32:x4?35:s4?36:38;
    function ring(c,lo,hi,r0,r1,m,start=0,sweep=2*Math.PI){
      const profile=[[r0,lo],[r1,lo],[r1,hi],[r0,hi],[r0,lo]].map(p=>new T.Vector2(...p));
      const g=new T.LatheGeometry(profile,Math.ceil(40*sweep/(2*Math.PI)),start,sweep);
      if(s4)g.rotateX(Math.PI/2);else g.rotateZ(-Math.PI/2);
      add(g,c,x,y,z,m);
    }
    ring(black,-half,half,26,34);
    ring(color,-half+2,half-2,34,89);
    // The S4 sidewalls hide the outer surface of the windings.
    if(row.variant==='polyphemus'){
      for(let j=-15;j<=15;j++){
        const line=new T.CylinderGeometry(89.16,89.16,.4,52,1,true).rotateZ(-Math.PI/2);
        add(line,new T.Color(color).multiplyScalar(.79),x+j*2.24,y,z);
      }
    }else if(!s4)for(let j=-5;j<=5;j++){
      const band=new T.CylinderGeometry(89.5,89.5,1.1,40,1,true).rotateZ(-Math.PI/2);
      add(band,new T.Color(color).multiplyScalar(.81),x+j*6,y,z);
    }
    for(const side of [-1,1]){
      const t=side*half;
      ring(x4?0xc09a70:ht?body:s4?edge:0xc5d5d8,t-1,t+1,26,100,(s4||x4||ht)?shell:glass);
      ring(x4?0x886b4c:ht?black:s4?edge:steel,t-1.5,t+1.5,98,100.4);
      ring(black,t-2,t+2,25,29);
      if(row.variant==='polyphemus'&&side*x>0){
        const face=x+t+side*1.3;
        for(const r of [36,45,57,69,81,90,94]){
          const g=new T.RingGeometry(r,r+.72,56).rotateY(side*Math.PI/2);
          add(g,r>89?edge:new T.Color(color).multiplyScalar(.75),face,y,z);
        }
        for(let j=0;j<48;j++){
          const a=j*Math.PI/24;
          add(new T.BoxGeometry(.3,j%4?3:6,1.2).rotateX(a),steel,face,y+94*Math.cos(a),z+94*Math.sin(a),trim);
        }
        for(let j=0;j<6;j++){
          const a=j*Math.PI/3+.1;
          disk(rubber,face,y+39*Math.cos(a),z+39*Math.sin(a),2,.5,'x',shell,12);
        }
      }
      if(ht)for(let u=-88;u<=88;u+=8)for(let v=-16;v<=88;v+=8){
        if(Math.hypot(u,v)>92||Math.hypot(u,v)<43)continue;
        add(new T.CircleGeometry(1.55,6).rotateY(side*Math.PI/2),rubber,x+t+side*1.1,y+v,z+u);
      }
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
  function digits(x,y,z,c,scale=1,text='50 04:00'){
    const bars=[[0,6,5,1],[3,3,1,5],[3,-3,1,5],[0,-6,5,1],[-3,-3,1,5],[-3,3,1,5],[0,0,5,1]];
    const segments={0:'012345',1:'12',2:'01643',3:'01623',4:'1256',5:'05623',6:'056234',7:'012',8:'0123456',9:'012356'};
    for(const ch of text){
      if(ch===':')for(const dy of [-3,3])box(c,x-2.5*scale,y+dy*scale,z,scale,scale,.5,lcd);
      for(const b of segments[ch]||''){
        const [u,v,w,h]=bars[b];box(c,x+u*scale,y+v*scale,z,w*scale,h*scale,.5,lcd);
      }
      x+=scale*(ch===' '?8:ch===':'?4:9);
    }
  }
  function print(word,x,y,z,h,color=white){
    const vertices=[];
    dryerLettering(word,h,([p,q,r,s])=>vertices.push(...p,0,...q,0,...r,0,...p,0,...r,0,...s,0));
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    g.computeVertexNormals();
    add(g,color,x,y,z,lcd);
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
    print('DRYWISE',0,433,294.98,3,hot);
    print('START',0,371,294.98,3);
    print('PLA',0,393,294.98,4,ink);
    for(const [x,y] of [[-26,422],[-21,422],[26,422]]){
      disk(ink,x,y,294.85,1.25,.15,'z',lcd,8);
    }
    for(const [x,y,w,c] of [[0,388,13,ink],[18,422,8,ink]])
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
    box(steel,0,182,279.9,5,.65,.1,trim);
    add(new T.RingGeometry(4.2,5.4,24,1,2.08,5.26),hot,0,128,278.6,lcd);
    box(hot,0,131.9,278.6,1.2,5,.1,lcd);
    print('DRYWISE',0,57.5,274.12,11.4,ink);
    // Controller on the lid. Paired leads run along the top to the rear motors.
    plate(black,0,519,238,98,38,61,3);
    plate(body,0,539,238,96,60,2,3,'y');
    for(const [i,x] of [-30,-6,18,36].entries()){
      if(i===0)disk(hot,x,520,268.6,2,.2,'z',lcd,12);
      else{
        disk(rubber,x,523,269,6,1);
        disk(edge,x,523,270,5,1,'z',trim,16);
        print('ALU'[i-1],x,510,268.65,4,0xffbf33);
      }
    }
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
  // Sweep a side profile (depth, height) across the width of a cover or wall.
  function across(f,c,x,w,m){
    const g=new T.ExtrudeGeometry(f,{depth:w,curveSegments:20,bevelEnabled:false});
    // Leave the underside of the cover open above the spool.
    if(m===glass){
      const v=g.attributes.position,keep=[];
      for(let i=0;i<v.count;i+=3){
        if([i,i+1,i+2].every(k=>Math.abs(v.getY(k)-(ht?120:180-v.getX(k)*84/276))<.001))continue;
        keep.push(i,i+1,i+2);
      }
      g.setIndex(keep);
    }
    add(g.translate(0,0,-w/2).rotateY(-Math.PI/2),c,x,0,0,m);
  }
  // Narrow molded edges follow the same section as the glazing.
  function rim(path,x,width,thickness,color){
    const points=path.getPoints(20),band=new T.Shape(points);
    for(let i=points.length-1;i>=0;i--){
      const p=points[i],a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)];
      const scale=thickness/Math.hypot(b.x-a.x,b.y-a.y);
      band.lineTo(p.x+(b.y-a.y)*scale,p.y-(b.x-a.x)*scale);
    }
    band.closePath();
    across(band,color,x,width);
  }
  function spacePi(){
    const grey=0x888688,seal=0x25232a;
    const slope=Math.atan2(84,276),run=Math.hypot(276,84);
    const arch=new T.Path();
    arch.moveTo(-138,222);arch.lineTo(-138,238);arch.quadraticCurveTo(-138,258,-115,258);
    arch.lineTo(48,258);arch.bezierCurveTo(95,258,138,242,138,196);arch.lineTo(138,138);
    const wall=new T.Shape();
    wall.moveTo(-138,222);wall.lineTo(-138,26);wall.quadraticCurveTo(-138,6,-119,6);
    wall.lineTo(119,6);wall.quadraticCurveTo(138,6,138,26);wall.lineTo(138,138);
    const lid=new T.Shape(arch.getPoints(20).reverse());
    const skirt=new T.Shape();
    skirt.moveTo(-138,26);skirt.quadraticCurveTo(-138,6,-119,6);
    skirt.lineTo(119,6);skirt.quadraticCurveTo(138,6,138,26);
    across(skirt,grey,0,366);
    for(const s of [-1,1]){
      const endWall=new T.Shape();
      endWall.moveTo(s*138,26);endWall.lineTo(s*130,26);
      for(const z of [130*s,138*s])endWall.lineTo(z,180-z*84/276);
      across(endWall,grey,0,366);
    }
    const divider=new T.Shape();
    divider.moveTo(-130,26);divider.lineTo(130,26);
    divider.lineTo(130,180-130*84/276);divider.lineTo(-130,180+130*84/276);
    across(divider,seal,0,6);
    add(new T.BoxGeometry(5.6,2,run).rotateX(slope),seal,0,180,0);
    for(const s of [-1,1]){
      const x=95*s;
      across(wall,grey,187*s,8);
      across(lid,0x261d1b,x,184,glass);
      for(const t of [-1,1]){
        const edgeX=x+t*90;
        rim(arch,edgeX,4,4,0x30292d);
        add(new T.BoxGeometry(4,2,run-1).rotateX(slope),seal,edgeX,180,0);
        add(new T.BoxGeometry(1.4,1.1,run-2).rotateX(slope),0x565052,edgeX,180.7,0);
      }
      for(const [z,y] of [[-137,222],[137,138]])box(seal,x,y,z,176,3,2);
      disk(black,x,224,-140,5,145,'x');
      for(const t of [-1,1])disk(grey,x+60*t,224,-140,5,14,'x',trim);
      for(const t of [-1,1]){
        disk(black,x,3,103*t,11,6,'y');
        const u=x+40*t;
        disk(edge,x,42,43*t,Math.hypot(107,43)-100.4,174,'x');
        reel(u,149,0,s<0?(t<0?0xf2e9d0:0xfa853c):(t<0?0x80d741:0x43445e));
        // Plugged top and rear outlets, two per chamber on each face.
        // Plug shoulders seat on the sloping part of the curved hood.
        disk(rubber,u,257,76,7,6,'y');
        disk(steel,u,260.5,76,5.6,1,'y',trim);
        plate(black,u,263,70,12,26,4,5,'y');
        disk(edge,u,267.5,76,4,5,'y');
        disk(rubber,u,269.8,76,2.2,.4,'y');
        disk(rubber,u,204,-141,6,6);
        plate(black,u,197,-143,10,24,4,4);
        disk(steel,u,204,-144.75,3.4,.5,'z',trim);
      }
      for(let j=-7;j<=7;j++)
        box(0x4f4748,x+11*j,258.35,-33,1.35,.7,160);
      plate(black,x,139,139,64,20,6,8);
      plate(0xbcbec2,x,139,142.8,59,16,4,7,'z',trim);
      box(white,x,139,144.95,21,1,.1,lcd);
      for(const t of [-1,1]){
        box(white,x+15*t,138.3,144.95,4.5,3.5,.1,lcd);
        for(const a of [-1,1])box(white,x+8*t,139+a,144.95,4,.65,.1,lcd,a*t*.53);
        add(new T.TorusGeometry(1.4,.23,4,10,Math.PI),white,x+15*t+(t>0?1.5:0),140,144.77,lcd);
      }
      print(s<0?'L':'R',x,121,138.1,7,0x5b585b);
      disk(rubber,x,176,-138.4,20,1);
      for(let r=7;r<=17;r+=5)
        add(new T.TorusGeometry(r,1.4,6,28),grey,x,176,-139);
      for(const a of [0,1,2])box(grey,x,176,-139,39,1.6,2,shell,a*Math.PI/3);
    }
    plate(0x545156,0,77,139,89,78,2,7);
    plate(rubber,0,77,141,86,75,2,6);
    plate(0x15151a,0,77,142.2,80,68,.4,5,'z',lcd);
    for(const s of [-1,1]){
      const x=s*20;
      add(new T.RingGeometry(14,16,24,1,-.7,4.54),s<0?mint:0xffaf38,x,80,143,lcd);
      digits(x-4,80,142.7,white,.68,s<0?'40':'80');
      digits(x-6,64,142.7,steel,.32,'04:00');
      print(s<0?'L':'R',x,102,142.6,4);
      plate(edge,x,52,142.65,22,7,.5,2,'z',lcd);
      for(const t of [-1,0,1])box(t?steel:mint,x+6*t,52,142.98,3,.8,.16,lcd);
    }
    print('CREALITY',127,42,138.12,8.4);
    print('SPACEPI',127,31,138.12,4.7);
    plate(black,-73,71,-139,46,23,2,2);
    box(edge,-81,71,-141,22,16,3);
    box(rubber,-60,71,-141,10,14,4);
  }
  function amsHT(){
    // One continuous rounded shell, open where the reel drops through.
    // The lock sits on its own landing ahead of the clear arch.
    const graphite=0x292a2e;
    const round=(x0,x1,z0,z1,r)=>{
      const f=new T.Shape();
      f.moveTo(x0+r,z0);f.lineTo(x1-r,z0);f.quadraticCurveTo(x1,z0,x1,z0+r);
      f.lineTo(x1,z1-r);f.quadraticCurveTo(x1,z1,x1-r,z1);
      f.lineTo(x0+r,z1);f.quadraticCurveTo(x0,z1,x0,z1-r);
      f.lineTo(x0,z0+r);f.quadraticCurveTo(x0,z0,x0+r,z0);
      return f;
    };
    function surround(x,z0,z1,r,y,h,c){
      const profile=round(-x,x,z0,z1,r);
      profile.holes.push(round(-45,45,-93,126,4));
      add(new T.ExtrudeGeometry(profile,{depth:h,bevelEnabled:false,curveSegments:7})
        .rotateX(-Math.PI/2),c,0,y,0);
    }
    plate(black,0,7,0,104,262,10,8,'y');
    surround(56.94,-137,135,12,12,104,graphite);
    surround(56,-136,134,11,116,1.4,rubber);
    surround(57,-137,135,12,117.4,2.6,edge);
    const arch=new T.Path();
    arch.moveTo(-129,120);
    arch.bezierCurveTo(-129,202,-80,245,-15,245);
    arch.bezierCurveTo(50,245,94,204,94,120);
    const lid=lidSections(root,batches,122,-129);
    lid(()=>{
      across(new T.Shape(arch.getPoints(20)),0x44464e,0,94,glass);
      plate(0x141517,0,120.6,112,94,36,1.2,4,'y');
      for(const s of [-1,1]){
        rim(arch,s*45.8,2.4,3,0x28292c);
        box(body,47*s,120.8,-17.5,3,1.6,223);
      }
    });
    for(const s of [-1,1]){
      // The molded side flutes end above the inset plinth.
      for(let i=0;i<7;i++){
        const z=-103+i*34;
        box(0x1d1f22,s*56.97,65,z,.06,96,1.1);
        box(0x36373b,s*56.97,65,z+1,.06,96,.9);
      }
      disk(edge,0,31,-15+s*49,Math.hypot(106,49)-100.4,82,'x');
    }
    reel(0,137,-15,0x37383d);
    lid(()=>{
      disk(black,0,122.6,111,15,2.8,'y');
      disk(steel,0,125,111,13,2,'y',trim,40);
      disk(0xccccca,0,126.4,111,11,.8,'y',trim,40);
      box(body,0,126.85,111,3,.1,16);
      for(const s of [-1,1]){
        box(steel,s*24,121.3,111,4,.2,3,trim);
        add(new T.TorusGeometry(1.45,.45,4,12,Math.PI).rotateX(-Math.PI/2),steel,
          s*24+(s>0?1.4:0),121.4,109.6,trim);
      }
    });
    for(const s of [-1,1]){
      for(const t of [-1,1])disk(rubber,41*s,1,118*t,7,2,'y');
      disk(black,s*33,122,-129,3,24,'x');
    }
    plate(0x161619,0,64,138.25,89,102,2.5,5);
    plate(0x202022,0,93,139.6,77,22,.2,3);
    for(const x of [-21,-2]){
      digits(x-5,92,139.75,white,.48,x< -5?'07':'85');
      box(steel,x-1,99,139.83,5,.45,.16,lcd);
    }
    digits(11,92,139.75,white,.38,'11:58');
    print('AMS HT',0,33,139.7,6.7,steel);
    print('BAMBU LAB',0,25,139.7,3.2,steel);
    // The bypass is in the hood. The regular feed path exits below the vent.
    disk(black,0,143,-127,7,8);
    disk(rubber,0,143,-131.5,2,.8);
    for(let j=0;j<3;j++)plate(black,0,110-j*4,-135.4,54,1.7,.8,.8);
    disk(0xe3a335,0,97,-136,8,2);
    disk(black,0,97,-137,6,2);
    plate(black,0,70,-136,15,25,3,6);
    disk(edge,0,76,-138,5,4);
    disk(rubber,0,76,-139.8,2,.4);
    plate(edge,0,30,-136,74,30,2,4);
    for(const x of [24,6,-24])box(rubber,x,30,-137.7,14,12,2);
  }
  if(x4)spacePi();
  else if(ht)amsHT();
  else if(row.id==='drywise-v15')drywise();
  else if(s4){
    // Two independently framed lids land on a single rounded enclosure.
    const {width,depth}=row.dimensionsMm;
    const half=width/2,end=depth/2,corner=17,a=half-corner,b=end-corner;
    const base=14,lip=115,rail=292,seat=298,lid=306,skin=0x202329;
    const post=new T.Shape();
    post.moveTo(0,0);post.lineTo(corner,0);post.absarc(0,0,corner,0,Math.PI/2);post.closePath();
    for(let i=0;i<4;i++){
      const g=new T.ExtrudeGeometry(post,{bevelEnabled:false,depth:seat-base,curveSegments:6});
      g.rotateZ(i*Math.PI/2).rotateX(-Math.PI/2);
      add(g,skin,i===1||i===2?-a:a,base,i<2?-b:b);
    }
    box(black,0,base+2,0,2*a,4,2*b);
    box(black,0,base+4,end-1.5,2*a,8,3);
    box(body,0,41,0,2*a,46,2*b);
    box(black,0,(seat+64)/2,0,6,seat-64,2*b);
    for(const s of [-1,1]){
      const front=s>0?lip:92;
      const stop=s>0?end-3:end;
      box(body,0,(base+front)/2,s*(stop+b)/2,2*a,front-base,stop-b);
      box(skin,0,(rail+seat)/2,s*(b+corner/2),2*a,seat-rail,corner);
      box(0x303844,0,(rail+front)/2,s*(end-1.2),2*a,rail-front,1.6,glass);
      box(skin,s*(a+corner/2-1),(base+seat)/2,0,corner-2,seat-base,2*b);
      // Flushed side panels with actual recessed lower air slots.
      const cheek=new T.Shape();
      cheek.moveTo(-b,base);cheek.lineTo(b,base);cheek.lineTo(b,seat);cheek.lineTo(-b,seat);
      for(let i=-6;i<=6;i++){
        const line=new T.Path(),u=i*10;
        line.moveTo(u-2,25);line.lineTo(u+2,25);line.lineTo(u+2,47);line.lineTo(u-2,47);
        cheek.holes.push(line);
      }
      const outer=new T.ExtrudeGeometry(cheek,{depth:1,bevelEnabled:false});
      add(outer.rotateY(s*Math.PI/2),0x27292e,s*(half-2),0,0);
      // Bent metal feet and two rollers beneath each front/back pair.
      disk(steel,s*207,4,0,4,156,'z',trim);
      for(const t of [-1,1]){
        add(new T.TorusGeometry(6,4,8,10,Math.PI/2).rotateZ(-Math.PI/2).rotateY(-t*Math.PI/2),
          steel,s*207,10,t*78,trim);
        disk(steel,s*207,12,t*84,4,4,'y',trim);
        disk(edge,s*107+42*t,84,0,Math.hypot(110,42)-100.4,168,'z');
        reel(s*107,194,t*48,s<0?(t>0?0xf2b73a:0xf06c42):(t>0?0x25bbaf:0x5b90db));
        disk(rubber,s*228.4,270,t*56,6,.8,'x');
        disk(steel,s*228.9,270,t*56,3.5,.2,'x',trim);
      }
      // Set the side molding inside the outer corner profile.
      plate(edge,s*(half-.5),228,0,142,18,1,6,'x');
      for(const [z,w,h,angle] of [[-33,22,47,.38],[20,18,91,-.41]])
        add(new T.BoxGeometry(1,h,w).rotateX(s*angle),edge,s*(half-.5),170,s*z);
      for(let i=-6;i<=6;i++)box(rubber,s*(half-1.9),36,i*10,.2,22,4);
      box(mint,s*126,109,end-2.7,117,2.3,.6,lcd);
      // A radiused outside edge, straight centre seam, ribbed top and plug wells.
      const flap=new T.Shape();
      flap.moveTo(.8,-end);flap.lineTo(a,-end);flap.absarc(a,-b,corner,-Math.PI/2,0);
      flap.lineTo(half,b);flap.absarc(a,b,corner,0,Math.PI/2);flap.lineTo(.8,end);flap.closePath();
      const cover=new T.ExtrudeGeometry(flap,{depth:lid-seat,bevelEnabled:false,curveSegments:6});
      cover.rotateX(-Math.PI/2).rotateY(s<0?Math.PI:0);
      add(cover,body,0,seat,0);
      for(const sign of [-1,1])for(const dz of [35,76]){
        disk(rubber,193*s,lid+2,sign*dz,5.6,4,'y',shell,16);
        disk(edge,193*s,lid+5,sign*dz,3,2,'y',shell,16);
        disk(black,193*s,lid+5.94,sign*dz,1.6,.12,'y',shell,12);
      }
      for(let j=-16;j<=16;j++)box(0x3a3c40,s*91,lid+.32,j*5.7,164,.64,1.3);
      plate(black,s*192,lid+.4,0,13,22,.8,5,'y');
      plate(edge,s*192,lid+1.2,0,9,17,.8,4,'y');
      box(edge,s*4,lid+.4,0,1.5,.8,202);
    }
    // Backlit LCD, with separate current temperature, target and timer.
    plate(0x898f93,0,72,107,108,67,2,11,'z',trim);
    plate(white,0,72,108.44,99,59,.88,8,'z',lcd);
    for(const s of [-1,1]){
      box(black,s*32,84,108.94,22,.63,.1,lcd);
      digits(s*32-5,90,108.75,black,.59,s<0?'65':'18');
      digits(s*32-5,78,108.75,black,.49,s<0?'70':'02');
    }
    digits(-16,67,108.75,black,.51,'04:30:12');
    print('SUNLU',0,91,108.97,5,black);
    print('PETG',0,81,108.97,4,black);
    for(let j=0;j<4;j++){
      const x=(j-1.5)*21;
      plate(black,x,55,108.92,10,10,.08,2,'z',lcd);
      plate(white,x,55,108.97,8,8,.06,1.5,'z',lcd);
      if(j===1||j===2)add(new T.CircleGeometry(3,3).rotateZ(j===1?Math.PI/2:-Math.PI/2),black,x,55,109,lcd);
      else box(black,x,55,108.985,j?1:5,j?5:1,.03,lcd);
    }
    print('SUNLU',-158,267,108.65,14,0x81e038);
  }else{
    for(const s of [-1,1]){
      for(const t of [-1,1])disk(black,82*s,4,117*t,9,8,'y');
      reel(s*42,172,0,s<0?0x8ed32e:0xebe5b8);
    }
    // Build the base and removable cover around the same four posts.
    // Local +Y in a horizontal profile points towards the rear.
    const {width,depth}=row.dimensionsMm;
    const rail=10,side=width/2,end=depth/2,innerX=side-rail,innerZ=end-rail;
    const floor=8,seat=62.5,sill=seat+9,cap=269,roof=277,mid=(floor+seat)/2;
    const caseColor=0x202226;
    box(black,0,mid,0,width-2,seat-floor,depth-2*rail);
    // Heater grille and the roller carriers sit below the removable cover.
    for(const s of [-1,1]){
      for(let j=0;j<17;j++)box(rubber,s*44,63.4,(j-8)*5.8,71,2.8,3);
      for(let j=-8;j<=8;j++)box(edge,j*9,64.4,s*105,5,3,26);
      box(black,s*87,75,0,6,24,179);
      for(const t of [-1,1]){
        box(edge,s*87,86,t*66,7,18,20);
        disk(black,s*88,87.27,t*66,8,7,'x',trim,16);
      }
    }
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
    const corner=new T.Shape();
    corner.moveTo(0,0);corner.lineTo(rail,0);corner.lineTo(rail,4);
    corner.absarc(4,4,6,0,Math.PI/2,false);corner.lineTo(0,rail);corner.closePath();
    for(let i=0;i<4;i++){
      const sx=i===0||i===3?1:-1,sz=i<2?-1:1;
      for(const [low,high,color] of [[floor,seat,caseColor],[seat,roof,black]]){
        const post=new T.ExtrudeGeometry(corner,{depth:high-low,bevelEnabled:false,curveSegments:5});
        post.rotateZ(i*Math.PI/2).rotateX(-Math.PI/2);
        add(post,color,sx*innerX,low,sz*innerZ);
      }
    }
    const rect=(x0,y0,x1,y1)=>new T.Shape([
      new T.Vector2(x0,y0),new T.Vector2(x1,y0),new T.Vector2(x1,y1),new T.Vector2(x0,y1)]);
    const span=2*innerX,run=2*innerZ,paneHeight=cap-sill;
    for(const s of [-1,1]){
      // Recess the side vents in the skin instead of laying them on its outside face.
      const skin=rect(-innerZ,floor,innerZ,seat);
      for(let i=-8;i<=8;i++)skin.holes.push(rect(i*9-2.5,11.5,i*9+2.5,34.5));
      for(let i=0;i<4;i++)skin.holes.push(rect(105*s-16,42.375+i*3,105*s+16,43.625+i*3));
      const vents=new T.ExtrudeGeometry(skin,{depth:1,bevelEnabled:false}).rotateY(s*Math.PI/2);
      add(vents,caseColor,s*(side-1),0,0);
      box(black,s*(side-rail/2),(sill+seat)/2,0,rail,sill-seat,run);
      const lip=rect(-innerX,0,innerX,sill-seat);
      for(const x of s>0?xs:[-48,48])lip.holes.push(circle(x,5.3,2.6));
      panel(lip,black,seat,s*(end-rail/2),rail,false);
      for(const t of [-1,1]){
        disk(steel,97*s,roof+.25,132*t,2.5,.5,'y',trim);
        box(edge,97*s,roof+.6,132*t,3.5,.2,.7);
        disk(steel,(innerX-2.5)*s,77,t*(end-1.45),2.2,.6,'z',trim,12);
      }
      box(0x9bb5bc,(side-2.5)*s,sill+paneHeight/2,0,1.5,paneHeight,run,glass);
      box(0x9bb5bc,0,sill+paneHeight/2,(end-2.5)*s,span,paneHeight,1.5,glass);
      box(black,(side-rail/2)*s,(cap+roof)/2,0,rail,roof-cap,run);
      box(black,0,(cap+roof)/2,(end-rail/2)*s,span,roof-cap,rail);
      disk(edge,0,87.27,66*s,7,170,'x',trim);
      for(const t of [-1,1])disk(black,t*42,87.27,66*s,7.3,54,'x',shell,24);
    }
    // Rear inlet sits inside the same footprint as the two rear posts.
    const back=rect(-innerX,floor,innerX,seat);
    back.holes.push(rect(-25,24,25,42));
    panel(back,caseColor,0,-end+rail/2,rail,false);
    box(edge,0,33,-end+5.5,50,18,9);
    disk(rubber,14,33,-end+.6,5,.8);
    box(black,-9,33,-end+.6,15,11,.8);
    // In the horizontal panel's local coordinates +Y points toward the back.
    const lid=rect(-innerX,-innerZ,innerX,innerZ),rear=112,vent=60;
    for(const x of xs){
      lid.holes.push(circle(x,rear,3));
      const collar=circle(x,0,5);
      collar.holes.push(circle(x,0,3));
      panel(collar,rubber,roof+1,-rear,2);
    }
    lid.holes.push(circle(0,-vent,16));
    panel(lid,0x9bb5bc,roof-1,0,2,true,glass);
    const dial=circle(0,0,20);
    for(let i=0;i<3;i++){
      const slot=new T.Path(),a=tau*i/3;
      slot.absarc(0,0,15,a-.62,a+.62);
      slot.absarc(0,0,10,a+.62,a-.62,true);
      dial.holes.push(slot);
    }
    panel(dial,black,roof+1.5,vent,3);
    disk(steel,0,roof+3.5,vent,4,1,'y',trim);
    for(let i=0;i<3;i++){
      const a=(i+.5)*tau/3;
      add(new T.BoxGeometry(10,1.3,2).rotateY(a),edge,12*Math.cos(a),roof+3.65,vent-12*Math.sin(a));
    }
    // One moulded lifting handle, with a rounded opening for the fingers.
    const grip=new T.Shape();
    grip.moveTo(-85,279);grip.lineTo(-74,308);grip.quadraticCurveTo(-71,317,-61,317);
    grip.lineTo(61,317);grip.quadraticCurveTo(71,317,74,308);grip.lineTo(85,279);
    grip.lineTo(67,279);grip.lineTo(61,295);grip.quadraticCurveTo(59,301,51,301);
    grip.lineTo(-51,301);grip.quadraticCurveTo(-59,301,-61,295);
    grip.lineTo(-67,279);grip.closePath();
    panel(grip,black,0,0,20,false);
    plate(body,0,309,10.3,107,9,.6,4);
    for(const s of [-1,1]){
      plate(black,s*77,278,0,24,28,2,3,'y');
      disk(steel,s*73,284,10.5,2.5,1,'z',trim);
      box(edge,s*73,284,11.15,3,.4,.3);
      for(const t of [-1,1])for(let j=-4;j<=4;j++)box(edge,s*76+j*2,279.25,t*12,.6,.5,3);
    }
    // Keep the housing flush with the front corners. Only the controls
    // step back from that plane, inside a tapered reveal.
    const fascia=rect(-innerX,floor,innerX,seat),screen=end-6;
    const outer=[[-78,9],[78,9],[69,61],[-69,61]];
    const inner=[[-66,11],[66,11],[66,59],[-66,59]];
    fascia.holes.push(new T.Path(outer.map(([x,y])=>new T.Vector2(x,y))));
    panel(fascia,caseColor,0,end-rail/2,rail,false);
    const reveal=[];
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      reveal.push(...outer[i],end,...outer[j],end,...inner[j],screen,
        ...outer[i],end,...inner[j],screen,...inner[i],screen);
    }
    const bevel=new T.BufferGeometry();
    bevel.setAttribute('position',new T.Float32BufferAttribute(reveal,3));
    bevel.computeVertexNormals();
    add(bevel,black,0,0,0);
    box(black,0,35,(innerZ+screen)/2,132,48,screen-innerZ);
    plate(edge,0,35,screen+.4,131,47,.8,4);
    plate(rubber,0,35,screen+1.1,128,45,.6,3);
    digits(-30,26,screen+1.65,white,.93);
    digits(-30,43,screen+1.65,steel,.67,'48  51');
    for(const s of [-1,1]){
      box(edge,40*s,35,screen+1.5,.55,38,.2);
      for(const y of [22,35,48]){
        const x=52*s;
        if(s<0){
          disk(edge,x,y,screen+1.5,4,.2,'z',lcd,18);
          disk(black,x,y,screen+1.675,3,.15,'z',lcd,16);
          box(white,x,y+2,screen+1.85,1,4,.2,lcd);
        }else{
          for(const a of [-1,1])box(white,x+a*1.5,y,screen+1.65,4,1,.2,lcd,y===35?0:a*(y===48?-.6:.6));
        }
      }
    }
    box(white,0,35,screen+1.5,64,.42,.2,lcd);
    // The front print is flat on the clear panel. Draw in a 270 × 396
    // design grid with negative Y below the top, then scale to the panel.
    const shapes=[];
    function outline(x,y,owner){
      const path=owner?new T.Path():new T.Shape();
      (owner?owner.holes:shapes).push(path);
      path.moveTo(x,y);
      return path;
    }
    const crown=outline(61,-60);
    crown.lineTo(61,-33).bezierCurveTo(61,-10,96,0,135,0)
      .bezierCurveTo(174,0,209,-10,209,-33).lineTo(209,-60).lineTo(178,-60)
      .lineTo(178,-34).quadraticCurveTo(178,-22,151,-21)
      .lineTo(151,-60).lineTo(119,-60).lineTo(119,-21)
      .quadraticCurveTo(92,-22,92,-34).lineTo(92,-60).closePath();
    outline(11,-65).lineTo(259,-65).quadraticCurveTo(135,-103,11,-65);
    const frame=outline(1,-84);
    frame.quadraticCurveTo(135,-96,269,-84)
      .bezierCurveTo(278,-178,178,-207,135,-140)
      .bezierCurveTo(92,-207,-8,-178,1,-84);
    for(const side of [-1,1]){
      const x=v=>135+v*side;
      outline(x(13),-113,frame).quadraticCurveTo(x(60),-114,x(105),-109)
        .bezierCurveTo(x(100),-160,x(31),-168,x(13),-113);
    }
    outline(52,-180).quadraticCurveTo(66,-184,83,-181)
      .bezierCurveTo(19,-210,119,-219,135,-219)
      .bezierCurveTo(151,-219,251,-210,187,-181)
      .quadraticCurveTo(204,-184,218,-180)
      .bezierCurveTo(287,-251,-17,-251,52,-180);
    outline(64,-230).quadraticCurveTo(77,-237,101,-241)
      .bezierCurveTo(58,-258,85,-325,139,-243)
      .bezierCurveTo(133,-325,18,-341,64,-230);
    outline(164,-242).quadraticCurveTo(187,-239,204,-230)
      .quadraticCurveTo(234,-284,208,-321).quadraticCurveTo(207,-276,164,-242);
    // Lettering, including both counters in B and the rounded O.
    outline(58,-342).lineTo(58,-352).lineTo(38,-352)
      .quadraticCurveTo(28,-352,27,-364).lineTo(58,-364).lineTo(58,-373)
      .lineTo(27,-373).quadraticCurveTo(28,-386,38,-386)
      .lineTo(58,-386).lineTo(58,-396).lineTo(38,-396)
      .bezierCurveTo(6,-396,6,-342,38,-342).closePath();
    outline(67,-342).lineTo(79,-342).lineTo(79,-396).lineTo(67,-396).closePath();
    const letterB=outline(89,-342);
    letterB.lineTo(120,-342).bezierCurveTo(142,-342,142,-364,131,-369)
      .bezierCurveTo(143,-374,141,-396,121,-396).lineTo(89,-396).closePath();
    for(const y of [352,374])
      outline(101,-y,letterB).lineTo(119,-y).bezierCurveTo(129,-y,129,-y-12,119,-y-12)
        .lineTo(101,-y-12).closePath();
    const letterO=outline(171,-341);
    letterO.bezierCurveTo(207,-341,207,-397,171,-397)
      .bezierCurveTo(135,-397,135,-341,171,-341);
    outline(171,-351,letterO).bezierCurveTo(191,-351,191,-387,171,-387)
      .bezierCurveTo(151,-387,151,-351,171,-351);
    outline(253,-342).lineTo(253,-352).lineTo(224,-352)
      .bezierCurveTo(215,-352,215,-363,224,-363).lineTo(238,-363)
      .bezierCurveTo(261,-363,261,-396,239,-396).lineTo(207,-396)
      .lineTo(207,-386).lineTo(237,-386).bezierCurveTo(246,-386,246,-374,237,-374)
      .lineTo(223,-374).bezierCurveTo(200,-374,200,-342,223,-342).closePath();
    const ink=new T.ShapeGeometry(shapes,20).translate(-135,198,0).scale(50/270,72/396,1);
    add(ink,0x08080a,0,166,135.84,lcd);
  }
  for(const [name,{p,n,c,i}] of batches){
    const geo=new T.BufferGeometry();
    for(const [key,data] of [['position',p],['normal',n],['color',c]])geo.setAttribute(key,new T.Float32BufferAttribute(data,3));
    geo.setIndex(i);
    const clear=name===glass,metal=name===trim;
    const mat=name===lcd?new T.MeshBasicMaterial({vertexColors:true}):new T.MeshStandardMaterial({
      vertexColors:true,roughness:clear?.18:metal?.32:.57,metalness:metal?.6:.07,
      transparent:clear,depthWrite:!clear,opacity:clear?(x4?.39:ht?.36:s4?.48:.14):1,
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
