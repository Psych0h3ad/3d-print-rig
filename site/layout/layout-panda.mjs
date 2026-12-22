import {createModelParts} from './layout-model-parts.mjs?v=74993db94ac412264eb6';
// BIQU Panda Perch, closed planning envelopes. See docs/LAYOUT_PLANNER.md.
// Use separate IDs only for assembled presets. A bare printer keeps its ID.
const variants = ['p1p','p1s','x1c','x1e','h2d','h2s','h2c'];
const kits = new Map();
for (const host of variants) {
  const h2=host.startsWith('h2'), base='bambu-'+host;
  for (const [count,ams] of [[0,null],[1,'ams'],[2,'ams'],[1,'ams-2-pro'],[2,'ams-2-pro']]) {
    const id=base+'-perch'+(count?'-'+count+'-'+ams:'');
    const width=h2?754:count===2?750:396;
    // Match the top of the perimeter frame in the current Bambu preview.
    const inset=h2?11:host==='p1p'?33.5:host==='p1s'?5:21;
    kits.set(id,Object.freeze({id,base,h2,count,ams,width,inset,
      height:h2?145:135.5,depth:h2?460:360.5,centerZ:h2?-4:-14.25,feedZ:h2?-60:-38}));
  }
}
export const getPerch=id=>kits.get(id);

export function perchCatalog(printers) {
  return Object.freeze([...kits.values()].map(p=>{
    const host=printers.find(m=>m.id===p.base);
    const feeder=p.count?printers.find(m=>m.variant===p.ams):null;
    const {width,depth,height}=host.dimensionsMm;
    const label=host.label+' + Panda Perch'+(p.h2?' H2':'')+
      (p.count?' + '+p.count+' × '+feeder.label.slice('Bambu Lab '.length):'');
    return Object.freeze({id:p.id,label,variant:p.id.slice(6),family:'bambu',category:'printer',
      available:true,perch:p,sourceURL:p.h2?'https://global.bttwiki.com/Panda_Perch_H2D.html':'https://global.bttwiki.com/Panda-AMS-Holder.html',
      dimensionsMm:Object.freeze({width:p.width,depth,height:height-p.inset+p.height+(feeder?.dimensionsMm.height??0)}),
      supportFootprintMm:Object.freeze([[-width/2,-depth/2],[width/2,-depth/2],[width/2,depth/2],[-width/2,depth/2]].map(Object.freeze))});
  }));
}

// The three H2 shells have 30 mm pads inset 25 mm from each edge of
// a 492 mm base running from -240 to 233. Only use this support rectangle
// for this particular cabinet. Keep the complete envelope for all obstacles.
export function pandaStationSupport(state,printer,machine) {
  const host=kits.get(printer.machineId)?.base??printer.machineId;
  if(!['bambu-h2d','bambu-h2s','bambu-h2c'].includes(host) || machine.depthMm!==514) return;
  const id=printer.attachment.parentId;
  if(!id||!state.furniture.some(f=>f.id===id && ['station-panda','station-naked'].includes(f.modelId)))return;
  return [[-236,-230],[236,-230],[236,223],[-236,223]];
}


// Original perforated sheet metal, in mm. Perimeter strips, bolt lands and
// slots are left solid under the four feet of each feeder.
export function buildPerch(T,p) {
  const root=new T.Group(),batches=new Map();
  const {block,rod,emit,metal,polymer}=createModelParts(T,batches);
  const satin=0x212329, folded=0x14161c, bolt=0x999799, red=0xb72032, darkRed=0x73121c;
  const {h2,height:h,depth:d,centerZ:zc,feedZ}=p, half=h2?234:197;
  const front=zc+d/2, back=zc-d/2, lip=h2?111:49;
  const deck=h-12, topFront=front-lip;
  const sheet=(w,y,d,x,cy,z,c,r=0)=>block(w,y,d,x,cy,z,c,metal,r,'y');
  const shape=points=>new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
  function punch(panel,x,y,r){
    const path=new T.Path();
    for(let k=0;k<6;k++){
      const a=Math.PI*(k+.5)/3;
      path[k?'lineTo':'moveTo'](x+r*Math.cos(a),y+r*Math.sin(a));
    }
    path.closePath();panel.holes.push(path);
  }
  function cells(panel,left,right,lo,hi,pitch) {
    const dy=pitch*Math.sqrt(3)/2,r=pitch*.49;
    for(let j=0,y=lo+r;y<=hi-r;j++,y+=dy){
      const xmax=typeof right==='function'?right(y+r):right;
      for(let x=left+pitch*(j%2?1:.5);x<=xmax-pitch/2;x+=pitch)punch(panel,x,y,r);
    }
  }
  const cut=panel=>new T.ExtrudeGeometry(panel,{depth:2,bevelEnabled:false,curveSegments:4});
  const sides=shape([[back,6],[front,6],[topFront,deck-2],[back,deck-2]]);
  cells(sides,back+11,y=>front-11-lip*y/(deck-2),12,deck-9,21);
  const rear=shape([[-half+1,14],[half-1,14],[half-1,deck-2],[-half+1,deck-2]]);
  cells(rear,-half+16,half-16,22,deck-12,22);
  emit(cut(rear).translate(0,0,back),satin,metal);
  const plate=shape([[-half-1,-topFront],[half+1,-topFront],[half+1,-back],[-half-1,-back]]);
  cells(plate,-half+31,half-31,-topFront+12,-back-12,21);
  emit(cut(plate).rotateX(-Math.PI/2).translate(0,deck-2,0),satin,metal);
  sheet(half*2-2,9,3,0,deck-6.5,topFront-1.5,folded);
  for(const s of [-1,1]){
    emit(cut(sides).rotateY(-Math.PI/2).translate(s*half+1,0,0),satin,metal);
    sheet(22,3,d,s*(half-10),4.5,zc,folded);
    sheet(14,5,topFront-back-4,s*(half-8),deck-4.5,(topFront+back)/2,satin);
    for(let i=0;i<5;i++){
      const z=back+13+(topFront-back-26)*i/4;
      rod(2.5,1,s*(half-9),deck+.5,z,bolt);
      rod(1,1.2,s*(half-9),deck+.6,z,folded,'y',metal,6);
    }
    for(const y of [17,deck-16])rod(2.3,1,s*(half-1.5),y,back+9,bolt,'x');
    // Feet are inside the sloping cheeks and clear of the screen and roof pull.
    for(const z of [back+62,topFront-24])
      block(11,3,38,s*(half-15),1.5,z,folded,polymer,2,'y');
  }
  sheet(half*2-42,3,10,0,4.5,front-(h2?5:14),folded);
  const dual=h2||p.count===2, pitch=h2?378:376, len=dual?pitch-2:366;
  const ends=dual?[-pitch/2,pitch/2]:[0];
  for(const side of [-1,1]){
    const z=feedZ+side*116;
    for(const x of ends){
      const halfBar=len/2;
      const bar=shape([[-halfBar,-17],[halfBar,-17],[halfBar,17],[-halfBar,17]]);
      for(let i=-5;i<=5;i++){
        // Keep both the centred and paired AMS foot positions on solid lands.
        if(h2&&Math.abs(Math.abs(x+22*i)-160)<27)continue;
        punch(bar,22*i,0,10.6);
      }
      for(const s of [-1,1]){
        const slot=new T.Path(),u=s*130;
        slot.absarc(u+6,0,4,-Math.PI/2,Math.PI/2,false);
        slot.absarc(u-6,0,4,Math.PI/2,Math.PI*1.5,false);
        slot.closePath();bar.holes.push(slot);
        sheet(len,10,2,x,deck+5,z+s*16,darkRed);
        for(const dx of [-91,91])rod(2.2,1,x+dx,deck+5,z+s*16.8,bolt,'z');
      }
      emit(cut(bar).rotateX(-Math.PI/2).translate(x,h-2,z),red,metal);
    }
  }
  if(h2)for(const s of [-1,1]){
    sheet(3,10,266,s*(p.width/2-1.5),deck+5,feedZ,darkRed);
    sheet(19,2,198,s*(p.width/2-9.5),h-1,feedZ,red);
    for(const z of [-56,0,56])rod(2,1,s*(p.width/2-1),deck+4,feedZ+z,folded,'x');
  }
  root.name=h2?'BIQU Panda Perch H2':'BIQU Panda Perch';
  for(const [name,{p:pos,n,c,i}] of batches){
    const g=new T.BufferGeometry();
    for(const [key,data] of [['position',pos],['normal',n],['color',c]])g.setAttribute(key,new T.Float32BufferAttribute(data,3));
    g.setIndex(i);
    const mesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,metalness:name===metal?.44:.03,roughness:.39}));
    mesh.castShadow=mesh.receiveShadow=true;
    root.add(mesh);
  }
  return root;
}
