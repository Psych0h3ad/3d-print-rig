// Original placement references. Millimetres, front +Z. The spools illustrate
// capacity only. No product photos or manufacturer geometry are embedded.
import {BQDRY_MODELS,createBqDryModel} from './layout-biqu-bqdry.mjs?v=531eac86f2e1829164cf';

export const DRYERS = Object.freeze([...BQDRY_MODELS, ...[
  ['sunlu-filadryer-s4','SUNLU FilaDryer S4','s4',458,218,312,'https://store.sunlu.com/products/sunlu-filadryer-s4'],
  // Standard case. The manufacturer's drawing puts the controls on the 205 mm side.
  ['eibos-polyphemus','EIBOS Polyphemus','polyphemus',205,275,317,'https://shop.eibos3d.com/products/pre-order-eibos-3d-filament-dryer-polyphemus'],
].map(([id,label,variant,width,depth,height,sourceURL])=>Object.freeze({
  id,label,variant,sourceURL,component:'unit',category:'filament-dryer',available:true,
  dimensionsMm:Object.freeze({width,depth,height}),
}))]);
export const getDryer = id => DRYERS.find(row=>row.id===id);

export function createDryerModel(T,row){
  if(row.component!=='unit')return createBqDryModel(T,row);
  const s4=row.id==='sunlu-filadryer-s4';
  if(!s4&&row.id!=='eibos-polyphemus')throw new Error('Unknown dryer');
  const root=new T.Group(), batches=new Map();
  root.name=row.label;
  const black=0x111419, body=0x292c31, edge=0x41454b, rubber=0x090b0e;
  const steel=0x90999f, mint=0x95db41, white=0xe9f4f3;
  const shell='Housing and spools', glass='Cover', trim='Metal trim', lcd='Display';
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
  if(s4){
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
