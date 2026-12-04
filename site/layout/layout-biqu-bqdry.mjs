// Independent exterior references from BIQU's public product dimensions and photos.
const sourceURL = 'https://biqu.equipment/products/biqu-bqdry-duo-solo';
export const BQDRY_MODELS = Object.freeze([
  ['solo', 'Solo', 135.35, 255.95, 325.5, 67, 25],
  ['duo', 'Duo', 250.93, 260.24, 331.8, 63, 32],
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
  ['smoked cover',[.048,.054,.061],0,.18,.26], ['screen',[.008,.012,.018],.1,.26],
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
  const groups=new Map(), solo=row.variant==='solo', d=depth/2, seam=solo?243:246;
  const originY=component==='container'?base:0;
  const shellWidth=width-(solo?10:7), frontLimit=solo?d-1:d-2;
  const bays=solo?[0]:[-width*.23,width*.23];
  const bores=[...bays.map(x=>({x,z:-5,r:25})),{x:0,z:solo?-76:-5,r:17}];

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
  const tray=y=>section(y,width-8,depth-12,12,-2);
  if(component!=='container'){
    for(const x of [-width*.33,width*.33])for(const z of [-depth*.34,depth*.34])box(rubber,x,2.5,z,20,5,24,4);
    loft(trim,[section(4,width-21,depth-18,9),section(8,width-4,depth-4,12)]);
    const front=y=>d-8*(y-9)/(base-9);
    loft(housing,[section(7,width-4,depth-4,12),section(9,width,depth,15),
      section(base-7,width-7,depth-11.5,13,-2),tray(base-3)]);
    loft(trim,[tray(base-3),tray(base)],false);
    face(housing,tray(base));
    const w=width*(solo?.62:.71)/2;
    panel(trim,-w-2,w+2,13,base-9,front,.03,4);
    panel(screen,-w,w,15,base-11,front,.20,3);
    const temp=solo?5:7,digitY=base-42;
    digits(ink,'60',temp,digitY,1.35,front,.28);
    digits(ink,'02:30',-w+10,digitY+1,solo?.76:.94,front,.28);
    digits(ink,'55',-w+11,digitY-8,.51,front,.28);
    for(const x of [-w+7,w-7])for(const y of [18,base-17]){
      panel(ink,x-4,x+4,y,y+6,front,.23,1.3);
      panel(screen,x-3,x+3,y+1,y+5,front,.26,.9);
    }
    panel(amber,temp,temp+4,digitY-6,digitY-4,front,.30);
    for(const sign of [-1,1]){
      const panelX=y=>sign*(width/2-3.5*(y-9)/(base-9)+.1);
      const stripe=[[panelX(16),16,57],[panelX(40),40,-77],[panelX(43),43,-81]];
      face(ink,sign>0?stripe:[...stripe].reverse());
      for(let j=0;j<5;j++)box(trim,sign*(width/2-4.1),19+j*2.2,-70,1,1,19,.3);
    }
    for(const {x,z,r} of bores.slice(0,-1)){
      collar(trim,[x,base+5,z],r-2,r-7,10);
      cylinder(rubber,[x,base+.5,z],r-8,1.0,'y');
      for(let i=-2;i<=2;i++)box(housing,x+5*i,base+5,z,1.5,1,Math.sqrt((r-7)**2-(5*i)**2)*1.65,.35);
    }
    const post=bores.at(-1),centre=[post.x,base+inletHeight/2,post.z];
    collar(trim,centre,post.r-3,post.r-8,inletHeight);
    collar(housing,[centre[0],base+inletHeight-3,centre[2]],post.r-2,post.r-8,6);
    const back=-d+5;
    box(trim,width*.22,34,back,28,18,3,1.2);
    box(screen,width*.22-6,34,back-1.5,10,9,1,1);
    box(trim,width*.22+6,34,back-1.5,8,11,1,1);
  }
  if(component!=='base'){
    plate(trim,section(base,shellWidth,depth-4,9),section(base+5,shellWidth,depth-4,9),bores);
    if(component==='container')for(const {x,z,r} of bores){
      // Detached shutters cover the intake openings with the original rim visible.
      collar(rubber,[x,base+2,z],r-.30,r-2.4,3);
      cylinder(trim,[x,base+2,z],r-2.6,2,'y');
    }
    const waist=section(base+16,shellWidth-3,depth-12,10,-1);
    const shoulder=section(seam-4,shellWidth-1,depth-14,12,-2);
    loft(cover,[section(base+3,shellWidth-2,depth-7,10),waist,shoulder],false);
    loft(rib,[section(seam-4,shellWidth,depth-10,10,-1),section(seam+1,shellWidth,depth-10,10,-1)],false);
    loft(rubber,[section(seam+1,shellWidth-2,depth-12,10,-1),section(seam+2,shellWidth-2,depth-12,10,-1)],false);
    for(const sign of [-1,1]){
      for(const z of [-74,-28,28,74])box(rib,sign*(shellWidth/2-4),base+62,z,2.2,110,2.4,.55);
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
    const crown=height-5;
    const lowRing=section(seam+2,shellWidth-2,depth-14,10,-2);
    const upperRing=section(seam+28,shellWidth-12,depth-28,9,-3);
    const roof=section(crown,shellWidth-24,depth-50,9,-9);
    loft(cover,[lowRing,upperRing,roof],false);
    face(rib,roof);
    const latchW=solo?25:42, latchPlane=y=>frontLimit-4.8-(y-seam)*.18;
    panel(trim,-latchW,latchW,seam-22,seam+13,latchPlane,0,5.5);
    panel(rubber,-latchW+2,latchW-2,seam-21,seam+11,latchPlane,.6,5);
    cylinder(trim,[0,seam+10,latchPlane(seam+10)+1.2],3.4,latchW*1.62,'x');
    panel(silver,-latchW*.56,latchW*.56,seam+6,seam+8,latchPlane,1);
    for(const x of bays){
      box(trim,x,seam-1,-d+11,28,13,8,2);
      cylinder(rubber,[x,seam+2,-d+8],4.8,23,'x');
    }
    const windowY=seam+(solo?16:36), upper=seam+28;
    const lidFront=y=>y<=upper?d-9-(y-seam-2)*8/26:d-17-(y-upper)*17/(crown-upper);
    panel(trim,-24,24,windowY-9,windowY+13,lidFront,1.2,2.3);
    panel(humidity,-19,19,windowY-6,windowY+10,lidFront,1.55,1.3);
    digits(screen,'44',-14,windowY-4,1.07,lidFront,1.7);
    panel(screen,7,10,windowY-2,windowY+1,lidFront,1.7,.4);
    panel(screen,12,15,windowY+3,windowY+6,lidFront,1.7,.4);
    for(const x of solo?[0]:[-width*.29,width*.29]){
      const y=solo?seam+50:seam+38;
      panel(trim,x-13,x+13,y-9,y+14,lidFront,.8,2.2);
      panel(ink,x-9,x+9,y-6,y+1,lidFront,1.1,.8);
      panel(silver,x-7,x+7,y+5,y+7,lidFront,1.12);
    }
    for(const x of solo?[0]:[-width*.29,width*.29])for(const z of solo?[-depth*.29]:[-depth*.29,depth*.25]){
      box(trim,x,height-4.1,z,26,2.2,28,5);
      collar(rubber,[x,height-2,z],6.2,3,4);
      collar(blue,[x,height-.8,z],4.5,3.1,1.6);
    }
    if(solo){
      const x=-width*.17,y=base+30;
      collar(trim,[x,y,d-9.5],11,4,9,'z');
      collar(blue,[x,y,frontLimit-2],6.2,3,4,'z');
      box(rubber,x,y-9,d-4,11,11,5,2);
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
