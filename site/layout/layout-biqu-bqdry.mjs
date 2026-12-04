// Independent exterior references from BIQU's public product dimensions and photos.
const sourceURL = 'https://biqu.equipment/products/biqu-bqdry-duo-solo';
export const BQDRY_MODELS = Object.freeze([
  ['solo', 'Solo', 135.35, 255.95, 325.5, 67],
  ['duo', 'Duo', 250.93, 260.24, 331.8, 63],
].flatMap(([variant, name, width, depth, height, base]) =>
  ['assembled','container','base'].map(component => Object.freeze({
    id:`biqu-bqdry-${variant}${component==='assembled'?'':`-${component}`}`,
    label:`BIQU BQDry ${name}`, variant, component, width, depth, height, base,
    category:'filament-dryer', available:true, sourceURL,
    dimensionsMm:Object.freeze({
      width:component==='container'?width-(variant==='solo'?10:7):width,
      depth:component==='container'?depth-(variant==='solo'?3:4):depth,
      height:component==='base'?base:component==='container'?height-base:height,
    }),
  }))));
export const getBqDry = id => BQDRY_MODELS.find(row=>row.id===id);

const palette = [
  ['heater housing',[.033,.037,.043],.15,.62], ['trim and latch',[.018,.022,.027],.1,.52],
  ['smoked cover',[.11,.118,.136],0,.19,.30], ['screen',[.008,.012,.018],.1,.26],
  ['humidity display',[.25,.43,.15],0,.55], ['silver details',[.47,.51,.53],.65,.35],
  ['blue collar',[.045,.19,.40],.2,.52],
];
const [housing,trim,cover,screen,humidity,silver,blue] = palette.keys();

function section(y,width,depth,c,z=0){
  const x=width/2, d=depth/2;
  return [[-x+c,d],[x-c,d],[x,d-c],[x,-d+c],[x-c,-d],[-x+c,-d],[-x,-d+c],[-x,d-c]].map(([x,p])=>[x,y,p+z]);
}

export function createBqDryModel(THREE, row){
  const {width,depth,height,base,component}=row;
  const groups=new Map(), solo=row.variant==='solo', d=depth/2, seam=solo?243:246;
  const originY=component==='container'?base:0;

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
    const rings=[section(y-h/2,w,d,c,z),section(y+h/2,w,d,c,z)];
    loft(material,rings.map(ring=>ring.map(([px,py,pz])=>[px+x,py,pz])));
  }
  function cylinder(material,center,r,length,axis='z'){
    const rings=[-length/2,length/2].map(end=>Array.from({length:20},(_,i)=>{
      const angle=i*(2*Math.PI)/20, u=r*Math.cos(angle), v=r*Math.sin(angle);
      const point=axis==='x'?[end,u,v]:axis==='y'?[v,end,u]:[u,v,end];
      return point.map((q,k)=>q+center[k]);
    }));
    loft(material,rings);
  }
  function panel(material,x0,x1,low,high,z,offset){
    face(material,[[x0,low,z(low)+offset],[x1,low,z(low)+offset],[x1,high,z(high)+offset],[x0,high,z(high)+offset]]);
  }

  if(component!=='container'){
    for(const x of [-width*.33,width*.33])for(const z of [-depth*.34,depth*.34])box(trim,x,1.5,z,18,3,22,3);
    loft(housing,[section(3,width,depth,12),section(base-(component==='base'?.25:0),width-8,depth-12,12,-2)]);
    const widthScreen=width*(solo?.65:.50), front=y=>d-8*(y-3)/(base-3);
    panel(trim,-widthScreen/2-3,widthScreen/2+3,12,base-8,front,.32);
    panel(screen,-widthScreen/2,widthScreen/2,16,base-12,front,.59);
    for(const x of [-.32,-.1,.12,.34])panel(silver,widthScreen*x-3,widthScreen*x+3,20,25,front,.8);
    panel(silver,-widthScreen*.23,widthScreen*.18,37,40,front,.8);
    for(const x of [-widthScreen*.22,widthScreen*.06])for(const y of [30,33,44])
      panel(silver,x,x+widthScreen*.12,y,y+1,front,.8);
    // The visible top plate follows the product photo. Raised locating parts
    // and concealed air channels are represented by shallow surface details.
    if(component==='base'){
      const ring=section(base-.18,width-15,depth-19,10,-2);
      face(trim,ring);
      for(const x of [-width*.36,width*.36])for(const z of [-depth*.35,depth*.32])
        box(trim,x,base-.09,z,9,.18,10,1);
      for(const z of [-depth*.22,depth*.20])for(const x of solo?[0]:[-width*.2,width*.2]){
        for(const i of [-2,-1,0,1,2])
          face(housing,section(base-.15,Math.min(39,width*.26),1.6,.25,z+i*3)
            .map(([px,py,pz])=>[px+x,py,pz]));
      }
    }
  }
  if(component!=='base'){
    loft(trim,[section(base,width-10,depth-4,10),section(base+4,width-10,depth-4,10)]);
    loft(cover,[section(base+4,width-15,depth-19,10,-2),section(base+15,width-13,depth-17,10,-2),
      section(seam-3,width-14,depth-23,10,-2)],false);
    // Rollers and end supports are visible through the closed chamber.
    for(const z of [-depth*.24,depth*.21]){
      for(const sign of [-1,1])box(trim,sign*(width/2-14),base+11,z,12,14,23,2);
      for(const x of solo?[0]:[-width*.22,width*.22])
        cylinder(silver,[x,base+18,z],5.5,solo?width-37:width*.36,'x');
    }
    loft(trim,[section(seam-3,width-10,depth-19,10,-2),section(seam+2,width-10,depth-19,10,-2)],false);
    const crown=height-6;
    loft(cover,[section(seam+2,width-14,depth-23,10,-2),section(seam+22,width-16,depth-26,10,-3),section(crown,width-27,depth-44,10,-2)]);
    box(trim,0,seam-3,d-12,Math.min(66,width*.43),32,7,2);
    box(silver,0,seam+8,d-8.3,Math.min(44,width*.30),3,1.5,.4);
    cylinder(trim,[0,seam+12,d-10],3,Math.min(43,width*.29),'x');
    const low=seam+28,high=Math.min(seam+55,crown-10),lidFront=y=>d-16-8*(y-(seam+22))/(crown-(seam+22));
    panel(trim,-23,23,low,high,lidFront,.4);
    panel(humidity,-18,18,low+4,high-4,lidFront,.7);
    const middle=(low+high)/2;
    for(const x of [-12,0]){
      for(const s of [0,7])panel(screen,x+s,x+s+1.3,middle+1,middle+6,lidFront,.8);
      panel(screen,x,x+8.3,middle-.8,middle+.5,lidFront,.8);
      panel(screen,x+7,x+8.3,middle-6,middle-.8,lidFront,.8);
    }
    for(const x of solo?[0]:[-width*.235,width*.235]){
      box(trim,x,height-3,-depth*.27,18,6,20,3);
      cylinder(blue,[x,height-2,-depth*.27],4.2,4,'y');
      if(!solo){panel(trim,x-16,x+16,low-1,high+1,lidFront,.5);panel(silver,x-10,x+10,low+2,low+7,lidFront,.8);}
    }
    if(solo){
      cylinder(trim,[-width*.17,base+29,d-8.5],12,9);
      cylinder(blue,[-width*.17,base+29,d-2.5],7,3);
    }else for(const sign of [-1,1]){
      box(trim,sign*(width/2-7),base+20,-depth*.25,5,14,21);
      cylinder(blue,[sign*(width/2-5),base+20,-depth*.25],5,3,'x');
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
      roughness,opacity,transparent:opacity<1,depthWrite:opacity===1});
    const node=new THREE.Mesh(geometry,material);
    node.name=name;node.castShadow=opacity===1;node.receiveShadow=true;root.add(node);
  }
  return root;
}
