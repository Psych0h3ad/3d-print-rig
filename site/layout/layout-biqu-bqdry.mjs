// Independent exterior references from BIQU's public product dimensions and photos.
const sourceURL = 'https://biqu.equipment/products/biqu-bqdry-duo-solo';
export const BQDRY_MODELS = Object.freeze([
  ['solo', 'Solo', 135.35, 255.95, 325.5, 78, 62],
  ['duo', 'Duo', 250.93, 260.24, 331.8, 81, 40],
].flatMap(([variant, name, width, depth, height, base, inletHeight]) =>
  ['assembled','container','base'].map(component => Object.freeze({
    id:`biqu-bqdry-${variant}${component==='assembled'?'':`-${component}`}`,
    label:`BIQU BQDry ${name}`, variant, component, width, depth, height, base, inletHeight,
    category:'filament-dryer', available:true, sourceURL,
    dimensionsMm:Object.freeze({
      width:component==='container'?width-(variant==='solo'?10:7):width,
      depth:component==='container'?depth-(variant==='solo'?3:4):depth,
      height:component==='base'?base+inletHeight:component==='container'?height-base:height,
    }),
  }))));
export const getBqDry = id => BQDRY_MODELS.find(row=>row.id===id);

const palette = [
  ['heater housing',[.033,.037,.043],.15,.62], ['trim and latch',[.018,.022,.027],.1,.52],
  ['smoked cover',[.038,.041,.048],0,.19,.36], ['screen',[.008,.012,.018],.1,.26],
  ['humidity display',[.25,.43,.15],0,.55], ['silver details',[.47,.51,.53],.65,.35],
  ['blue collar',[.026,.183,.43],.2,.37],
  ['molded ribs',[.08,.09,.10],0,.25,.57], ['rubber',[.012,.013,.014],0,.82],
  ['display marks',[.84,.88,.90],0,.58], ['heater indicator',[.85,.39,.035],0,.45],
];
const [housing,trim,cover,screen,humidity,silver,blue,rib,rubber,ink,amber] = palette.keys();

function section(y,width,depth,c,z=0){
  const x=width/2, d=depth/2;
  return [[-x+c,d],[x-c,d],[x,d-c],[x,-d+c],[x-c,-d],[-x+c,-d],[-x,-d+c],[-x,d-c]].map(([x,p])=>[x,y,p+z]);
}

export function createBqDryModel(THREE, row){
  const {width,depth,height,base,inletHeight,component}=row;
  const groups=new Map(), solo=row.variant==='solo', d=depth/2, seam=solo?243:253;
  const originY=component==='container'?base:0;
  const shellWidth=width-(solo?10:7), frontLimit=solo?d-1:d-2;
  const bays=solo?[0]:[-width*.23,width*.23];
  const bores=[...bays.map(x=>({x,z:-5,r:25})),{x:0,z:solo?-94:-5,r:17}];

  function face(material, vertices){
    if(!groups.has(material))groups.set(material,{positions:[],normals:[],indices:[]});
    const group=groups.get(material), offset=group.positions.length/3;
    const [a,b,c]=vertices.map(p=>new THREE.Vector3(...p));
    const normal=b.sub(a).cross(c.sub(a)).normalize().toArray();
    for(const vertex of vertices){group.positions.push(vertex[0]/1000,(vertex[1]-originY)/1000,vertex[2]/1000);group.normals.push(...normal);}
    for(let i=1;i<vertices.length-1;i++)group.indices.push(offset,offset+i,offset+i+1);
  }
  function loft(material,rings,caps=true){
    for(let j=1;j<rings.length;j++){
      const a=rings[j-1],b=rings[j];
      for(let i=0;i<a.length;i++){const next=(i+1)%a.length;face(material,[a[i],a[next],b[next],b[i]]);}
    }
    if(caps){face(material,[...rings[0]].reverse());face(material,rings.at(-1));}
  }
  function box(material,x,y,z,w,h,d,c=1){
    const corner=Math.min(c,w/3,d/3);
    const rings=[section(y-h/2,w,d,corner,z),section(y+h/2,w,d,corner,z)];
    loft(material,rings.map(ring=>ring.map(([px,py,pz])=>[px+x,py,pz])));
  }
  function round(r,axis,center,end,n=24){
    return Array.from({length:n},(_,i)=>{
      const angle=i*(2*Math.PI)/n,u=r*Math.cos(angle),v=r*Math.sin(angle);
      return (axis==='x'?[end,u,v]:axis==='y'?[v,end,u]:[u,v,end]).map((q,k)=>q+center[k]);
    });
  }
  function cylinder(material,center,r,length,axis='z',n=24){
    loft(material,[-length/2,length/2].map(end=>round(r,axis,center,end,n)));
  }
  function collar(material,center,r,bore,length,axis='y'){
    const rings=[round(r,axis,center,-length/2),round(r,axis,center,length/2),
      round(bore,axis,center,length/2),round(bore,axis,center,-length/2)];
    loft(material,[...rings,rings[0]],false);
  }
  function plate(material,lower,upper,holes=[]){
    const points=layer=>layer.map(([x,,z])=>new THREE.Vector2(x,z));
    const rings=y=>holes.map(({x,z,r})=>round(r,'y',[x,y,z],0).reverse());
    const lowHoles=rings(lower[0][1]),highHoles=rings(upper[0][1]);
    loft(material,[lower,upper],false);
    lowHoles.forEach((ring,i)=>loft(material,[ring,highHoles[i]],false));
    const caps=THREE.ShapeUtils.triangulateShape(points(lower),lowHoles.map(points));
    for(const [ring,rounds,flip] of [[lower,lowHoles,-1],[upper,highHoles,1]]){
      const vertices=[...ring,...rounds.flat()];
      for(const indices of caps){
        const [a,b,c]=indices.map(i=>vertices[i]);
        const up=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);
        face(material,up*flip>0?[a,b,c]:[a,c,b]);
      }
    }
  }
  function panel(material,x0,x1,low,high,z,offset,bevel=0){
    const outline=bevel?[[x0+bevel,low],[x1-bevel,low],[x1,low+bevel],[x1,high-bevel],
      [x1-bevel,high],[x0+bevel,high],[x0,high-bevel],[x0,low+bevel]]:[[x0,low],[x1,low],[x1,high],[x0,high]];
    face(material,outline.map(([x,y])=>[x,y,z(y)+offset]));
  }
  function digits(material,text,x,y,size,front,offset){
    const segments=[[1,7,13,14],[6,7,7,13],[6,7,1,7],[1,7,0,1],[0,1,1,7],[0,1,7,13],[1,7,7,8]];
    const order={0:'012345',1:'12',2:'01643',3:'01623',4:'5612',5:'05623',6:'056234',7:'012',8:'0123456',9:'012356'};
    for(const digit of text){
      if(digit===':'){
        for(const vertical of [4,9])panel(material,x,x+size,y+vertical*size,y+(vertical+1)*size,front,offset);
        x+=3*size;continue;
      }
      for(const index of order[digit]){
        const [left,right,low,high]=segments[index];
        panel(material,x+left*size,x+right*size,y+low*size,y+high*size,front,offset);
      }
      x+=9*size;
    }
  }
  const tray=y=>section(y,width-12,depth-14,13,-2);
  const caseFront=y=>d-9.5*(y-9)/(base-13);
  const side=y=>width/2-5.5*(y-9)/(base-13);
  if(component!=='container'){
    for(const x of [-width*.33,width*.33])for(const z of [-depth*.34,depth*.34])box(rubber,x,2.5,z,20,5,24,4);
    loft(trim,[section(4,width-21,depth-18,9),section(8,width-4,depth-4,12)]);
    loft(housing,[section(7,width-4,depth-4,14),section(9,width,depth,19),
      section(base-4,width-11,depth-15,17,-2),tray(base-2)]);
    loft(trim,[tray(base-2),tray(base)],false);
    face(housing,tray(base));
    const w=width*(solo?.70:.69)/2, inset=solo?4:7;
    face(trim,[[-w+inset,13],[w-inset,13],[w,base-8],[-w,base-8]]
      .map(([x,y])=>[x,y,caseFront(y)+.1]));
    const panelWidth=y=>w-inset+inset*(y-13)/(base-21);
    face(screen,[[-panelWidth(15)+1.5,15],[panelWidth(15)-1.5,15],
      [panelWidth(base-10)-1.5,base-10],[-panelWidth(base-10)+1.5,base-10]]
      .map(([x,y])=>[x,y,caseFront(y)+.25]));
    const temp=solo?9:7,digitY=solo?base-45:base-47;
    digits(ink,'60',temp,digitY,solo?1.40:1.59,caseFront,.36);
    const readoutX=solo?-w+7:-w+34;
    digits(ink,'02:30',readoutX,digitY+1,solo?.76:1.01,caseFront,.36);
    digits(ink,'55',readoutX,digitY-10,.61,caseFront,.36);
    const keys=solo?[-31,-11,11,31].map(x=>[x,20]):[-w+18,w-18].flatMap(x=>[24,base-30].map(y=>[x,y]));
    for(const [i,[x,y]] of keys.entries()){
      panel(ink,x-5,x+5,y-4,y+5,caseFront,.34,1.8);
      panel(screen,x-4,x+4,y-3,y+4,caseFront,.36,1.3);
      const tip=i%2?y+1.8:y-1.5,foot=i%2?y-1.5:y+1.8;
      const mark=[[-2,foot],[2,foot],[0,tip]].map(([a,b])=>[x+a,b,caseFront(b)+.40]);
      face(ink,i%2?mark:mark.reverse());
    }
    panel(amber,temp,temp+4,digitY-6,digitY-4,caseFront,.38);
    for(const sign of [-1,1]){
      const x=y=>sign*(side(y)+.15);
      const stripe=[[x(18),18,61],[x(57),57,-70],[x(61),61,-74]];
      face(ink,sign>0?stripe:[...stripe].reverse());
      for(let j=0;j<5;j++)box(trim,x(25+j*2.4),25+j*2.4,-88,.45,.8,17,.12);
    }
    for(const {x,z,r} of bores.slice(0,-1)){
      collar(trim,[x,base+5,z],r-2,r-7,10);
      cylinder(rubber,[x,base+.5,z],r-8,1.0,'y');
      for(let i=-2;i<=2;i++)box(housing,x+5*i,base+5,z,1.5,1,Math.sqrt((r-7)**2-(5*i)**2)*1.65,.35);
    }
    const post=bores.at(-1),postHeight=solo?23:inletHeight;
    collar(trim,[post.x,base+postHeight/2,post.z],post.r-3,post.r-8,postHeight);
    collar(housing,[post.x,base+postHeight-3,post.z],post.r-2,post.r-8,6);
    if(solo){
      // The tall molded shield stays on the heater when the container lifts out.
      const inner=shellWidth/2+.45, outer=width/2-.65;
      const profile=[[35,base-22],[-d+11,base-22],[-d+6,base+56],
        [-d+13,base+inletHeight],[-40,base+inletHeight],[-20,base+55],
        [14,base+39],[30,base+22]];
      loft(housing,[inner,outer].map(x=>profile.map(([z,y])=>[x,y,z])));
    }else{
      for(const x of [-88,88]){
        box(trim,x,base+3,-d+3.2,31,6,4,1);
        box(housing,x,base+11,-d+3.2,23,14,4,1);
      }
    }
    const back=-d+5;
    box(trim,width*.22,34,back,28,18,3,1.2);
    box(screen,width*.22-6,34,back-1.5,10,9,1,1);
    box(trim,width*.22+6,34,back-1.5,8,11,1,1);
  }
  if(component!=='base'){
    const bottom=section(base,shellWidth-12,depth-16,15,1);
    plate(trim,bottom,section(base+5,shellWidth-11,depth-15,15,1),bores);
    if(component==='container')for(const {x,z,r} of bores){
      // Detached shutters cover the intake openings with the original rim visible.
      collar(rubber,[x,base+2,z],r-.30,r-2.4,3);
      cylinder(trim,[x,base+2,z],r-2.6,2,'y');
    }
    const wall=(y,t)=>section(y,shellWidth-11+9*t,depth-15+6*t,15+3*t,1-2*t);
    loft(cover,[wall(base+5,0),wall(seam-3,1)],false);
    const gasket=y=>section(y,shellWidth,depth-7,17,-1);
    loft(rubber,[gasket(seam-3),gasket(seam+1.2)],false);
    loft(trim,[gasket(seam+1.2),section(seam+2,shellWidth-2,depth-9,17,-1)],false);
    for(const sign of [-1,1]){
      for(const z of [-73,-42,42,73]){
        const low=sign*(shellWidth/2-7),high=sign*(shellWidth/2-2.6);
        const ribFace=[[low,base+12,z-.75],[high,seam-8,z-.75],[high,seam-8,z+.75],[low,base+12,z+.75]];
        face(rib,sign>0?ribFace:[...ribFace].reverse());
      }
      for(const z of [-72,68]){
        box(trim,sign*(shellWidth/2-8),base+13,z,8,16,24,1.3);
        cylinder(rubber,[sign*(shellWidth/2-8),base+21,z],7.1,4,'x');
      }
    }
    const span=solo?width-32:width*.39;
    for(const x of bays)for(const z of [-66,64]){
      cylinder(silver,[x,base+22,z],5,span,'x');
      for(const sign of [-1,1]){
        const end=x+sign*(span/2-6);
        cylinder(trim,[end,base+22,z],7,8,'x');
        collar(rubber,[end,base+22,z],7.5,6.8,5,'x');
      }
    }
    const crown=height-5, shoulderY=seam+(solo?29:26);
    const lowRing=section(seam+2,shellWidth-2,depth-9,17,-1);
    const upperRing=section(shoulderY,shellWidth-(solo?9:13),depth-26,16,-4);
    const roof=section(crown,shellWidth-(solo?26:43),depth-45,13,-8);
    loft(cover,[lowRing,upperRing,roof],false);
    face(cover,roof);
    loft(rib,[section(crown-2,shellWidth-(solo?24:42),depth-44,13,-8),roof],false);
    const latchW=solo?29:47;
    const latchPlane=y=>frontLimit-(solo?1.95:1.85)-(y-seam)*1.35/23;
    const latch=at=>[[-latchW+12,seam-23],[latchW-12,seam-23],[latchW,seam-13],
      [latchW,seam+12],[-latchW,seam+12],[-latchW,seam-13]].map(([x,y])=>[x,y,latchPlane(y)+at]);
    loft(trim,[latch(-.4),latch(.6)]);
    cylinder(rubber,[0,seam+10,latchPlane(seam+10)+.5],2,latchW*1.66,'x');
    panel(silver,-latchW*.53,latchW*.53,seam+8,seam+10,latchPlane,2.40);
    for(const x of bays){
      box(trim,x,seam-1,-d+11,28,13,8,2);
      cylinder(rubber,[x,seam+2,-d+8],4.8,23,'x');
    }
    const windowY=seam+(solo?18:57);
    const lidFront=y=>y<=shoulderY?d-5.5-(y-seam-2)*11.5/(shoulderY-seam-2):d-17-(y-shoulderY)*13.5/(crown-shoulderY);
    panel(trim,-26,26,windowY-9,windowY+10,lidFront,.5,2.7);
    panel(humidity,-20,20,windowY-6,windowY+7,lidFront,.72,1.4);
    digits(screen,'44',-15,windowY-4,.8,lidFront,.87);
    panel(screen,7,10,windowY-2,windowY+1,lidFront,.87,.4);
    panel(screen,12,15,windowY+2,windowY+5,lidFront,.87,.4);
    for(const x of solo?[0]:[-width*.27,width*.27]){
      const y=solo?seam+51:seam+54;
      panel(trim,x-15,x+15,y-13,y+15,lidFront,.56,4.8);
      panel(silver,x-12,x+12,y-10,y-1,lidFront,.8,2.4);
      panel(ink,x-9,x+9,y+3,y+6,lidFront,.81,1);
      panel(rubber,x-8,x+6,y+8,y+10,lidFront,.81,.6);
    }
    for(const x of solo?[0]:[-width*.29,width*.29])for(const z of solo?[-depth*.29]:[-depth*.29,depth*.25]){
      box(trim,x,height-4.1,z,26,2.2,28,5);
      collar(rubber,[x,height-2,z],6.2,3,4);
      collar(blue,[x,height-.8,z],4.5,3.1,1.6);
    }
    if(solo){
      const y=base+27;
      for(const direction of [-1,1]){
        const x=direction>0?-width*.17:0, z=direction>0?d-1:-d+2;
        collar(trim,[x,y,z-6*direction],11,4,10,'z');
        collar(blue,[x,y,z-2*direction],6.2,3,4,'z');
        box(rubber,x,y-9,z-3*direction,11,11,5,2);
      }
    }else for(const x of bays){
      collar(trim,[x,base+20,-d+7],9,3.3,8,'z');
      collar(blue,[x,base+20,-d+3.6],5.5,3,3,'z');
    }
  }

  const root=new THREE.Group();
  root.name=row.label+(component==='assembled'?'':` ${component}`);
  for(const [i, part] of groups){
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(part.positions,3));
    geometry.setAttribute('normal',new THREE.Float32BufferAttribute(part.normals,3));
    geometry.setIndex(part.indices);
    const [name,rgb,metalness,roughness,opacity=1]=palette[i];
    const material=new THREE.MeshStandardMaterial({color:new THREE.Color().setRGB(...rgb),metalness,
      roughness,opacity,transparent:opacity<1,depthWrite:opacity===1,
      ...(opacity<1?{side:THREE.DoubleSide}:{}),
      ...(i===ink||i===humidity||i===amber?{emissive:new THREE.Color().setRGB(...rgb),emissiveIntensity:.22}:{})});
    const node=new THREE.Mesh(geometry,material);
    node.name=name;node.castShadow=opacity===1;node.receiveShadow=true;root.add(node);
  }
  return root;
}
