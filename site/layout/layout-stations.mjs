// Exterior references only, millimetres. Closed drawers and locked castor poses.
import {createModelParts} from './layout-model-parts.mjs?v=74993db94ac412264eb6';

const large='https://bambu-lab-jp.myshopify.com/en/products/bambu-station-l';
export const STATIONS=Object.freeze([
  ['panda','BIQU Panda Station',490,510,761,'https://biqu.equipment/products/biqu-panda-verse-storage-solution-for-h2d'],
  ['naked','BIQU Naked Panda Station',490,510,761,'https://biqu.equipment/products/biqu-panda-verse-storage-solution-for-h2d'],
  ['bambu','Bambu Station',422,477,571,'https://manuals.plus/m/8ee7250fff5e9899e6fb67fe0ca6d42f05461b88dcc792bb084eb6badee5704c'],
  ['enclosed','Bambu Station L Enclosed',494,600,570,large],
  ['frame','Bambu Station L Frame',494,600,570,large],
].map(([key,label,widthMm,depthMm,heightMm,sourceURL])=>Object.freeze({
  key,label,widthMm,depthMm,heightMm,sourceURL,id:'station-'+key
})));
export const getStation=id=>STATIONS.find(row=>row.id===id);
export function createStation(id){
  const {widthMm,depthMm,heightMm}=getStation(id);
  return {type:'desk',id:'station',modelId:id,widthMm,depthMm,heightMm,topThicknessMm:30,pose:{xMm:0,zMm:0,yawDeg:0}};
}
// Cabinet skin and drawer fronts stop short of the top overhang so the
// bent pulls stay inside the nominal 510 mm planning depth.
function cabinet(T,parts,enclosed){
  const {block,rod,emit,metal,polymer}=parts;
  const skin=0x42424f,edge=0x31313b,face=0x4d4d5c,seam=0x181922,
    black=0x101016,ivory=0xe1ddca,steel=0x96979d;
  const sheet=(w,h,d,x,y,z,c=skin,r=0,axis='y')=>block(w,h,d,x,y,z,c,metal,r,axis);
  sheet(490,4,510,0,759,0,face,10);
  sheet(488,5,490,0,71.5,-9,edge,9);
  sheet(446,7,454,0,650,-9,edge);
  for(const s of [-1,1]){
    for(const t of [-1,1]){
      const x=s*205,z=t*194-4,post=t*230-9;
      sheet(20,683,30,s*234,415.5,post,skin,8);
      sheet(3,683,3,s*225,415.5,post+t*13.5,seam);
      // Height adjuster, levelling pad and offset wheel.
      sheet(63,4,76,x,67,z,steel,5);
      rod(25,6,x,62,z,edge);
      rod(28,9,x,54.5,z,ivory,'y',metal,24);
      for(const [r,y,h,c]of [[20,46,8,black],[22,39,6,0xcf1a31],[20,34,4,0x0a634d],[21,30,4,seam],[23,19,18,ivory],[22,6,8,black]])
        rod(r,h,x,y,z+6,c,'y',metal,24);
      for(const k of [-1,1]){
        sheet(4,36,31,x+k*11,35,z-32,ivory,6,'x');
        rod(7,4,x+k*15,19,z-38,steel,'x');
        rod(3,1,x+k*17.5,19,z-38,edge,'x');
      }
      rod(19,18,x,19,z-38,black,'x',polymer,24);
      rod(10,20,x,19,z-38,steel,'x');
    }
    for(const [y,h] of [[705,104],[92,36]])sheet(6,h,430,s*240,y,-9,skin);
    if(enclosed)sheet(4,536,430,s*241,378,-9,skin);
    for(const z of [-211,-99,81,193]){
      for(const y of [89,722,744])rod(3,1,s*243.5,y,z,seam,'x');
      if(enclosed&&(z===193||z===-211))for(const y of [221,376,531])rod(2.5,1,s*243.5,y,z,seam,'x');
    }
  }
  sheet(446,101,453,0,705.5,-12,seam);
  sheet(444,99,19,0,705.5,224,face,2,'z');
  function pull(x,y,vertical){
    const profile=new T.Shape([[-69,0],[-60,16],[-55,20],[55,20],[60,16],[69,0],[58,0],[52,11],[-52,11],[-58,0]].map(p=>new T.Vector2(...p)));
    const g=new T.ExtrudeGeometry(profile,{depth:9,bevelEnabled:true,bevelThickness:1,bevelSize:1,bevelSegments:2});
    g.translate(0,1,-4.5).rotateX(Math.PI/2);
    if(vertical)g.rotateZ(Math.PI/2);
    emit(g.translate(x,y,233),black,metal);
  }
  pull(0,703,false);
  if(enclosed){
    sheet(448,572,6,0,360,-250,edge);
    sheet(448,572,6,0,360,212,seam);
    sheet(444,568,18,0,360,224,face,2,'z');
    pull(184,360,true);
    for(const y of [162,185,563,586])for(const x of [-209,-194]){
      rod(4.6,1,x,y,233.5,seam,'z');rod(2.8,1,x,y,234.5,steel,'z');
      rod(1.6,.5,x,y,235.25,black,'z',metal,6);
    }
    for(const [r,z,c] of [[23,235,black],[19,239,edge],[16,243,0x8da9a7]])
      rod(r,4,168,589,z,c,'z',polymer,32);
    // Small seven-segment LCD behind the bezel.
    for(const [x,segs]of [[161,'bcfg'],[171,'abcdfg']])
      for(const [k,u,v]of [['a',0,7],['b',4,3.5],['c',4,-3.5],['d',0,-7],['f',-4,3.5],['g',0,0]])
        if(segs.includes(k))sheet(u?1.5:7,u?6:1.5,.4,x+u,589+v,245.2,black);
  }else{
    for(const y of [125,383]){
      sheet(446,5,454,0,y,-9,edge);
      for(const s of [-1,1]){
        sheet(446,27,4,0,y+16,s*225-9,skin);
        sheet(5,34,446,s*220.5,y+19.5,-9,skin);
        sheet(3,28,473,s*222.5,y-4,-9,edge);
        for(const z of [-190,0,172])rod(3,2,s*224.5,y+12,z,seam,'x');
      }
    }
  }
}

// Small original typeset markings. No downloaded decals or font files.
function markings(T,enclosed){
  if(typeof document==='undefined')return [];
  const items=[];
  function print(label,w,h,x,y,z,turn){
    const canvas=document.createElement('canvas');canvas.width=384;canvas.height=128;
    const ctx=canvas.getContext?.('2d');
    if(!ctx)return;
    ctx.fillStyle='#ebebf1';ctx.textAlign='center';ctx.font='bold 97px Arial, sans-serif';
    const width=ctx.measureText(label).width;
    ctx.translate(192,100);ctx.scale(376/width,1);ctx.fillText(label,0,0);
    const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
    const g=new T.PlaneGeometry(w*.001,h*.001).rotateY(turn).translate(x*.001,y*.001,z*.001);
    items.push([g,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false})]);
  }
  print('Panda Station',85,19,-171,738,234,0);
  if(enclosed)for(const s of [-1,1]){
    print('BQ',117,106,s*243.6,420,-9,s*Math.PI/2);
    print('B  I  Q  U',102,23,s*243.6,359,-9,s*Math.PI/2);
  }
  return items;
}
function bambuStation(parts,key,w,h,d){
  const {block,rod,metal,polymer}=parts;
  const wood=key==='bambu',open=key==='frame';
  const frame=wood?0x494a50:0x909194,black=0x212126;
  const edge=0x626367,pale=0xcacacd,front=d/2;
  const top=wood?0xdab58b:frame,face=wood?0xdeba90:0xa0a1a4;
  const base=58,span=h-base-30,mid=base+span/2;
  const sheet=(a,b,c,x,y,z,color,r=0,axis='z')=>block(a,b,c,x,y,z,color,metal,r,axis);
  // Keep the top datum shared with the support plane.
  block(w,30,d,0,h-15,0,top,wood?polymer:metal,wood?24:11,'y');
  sheet(w-4,17,d-6,0,base-8.5,0,frame,10,'y');
  for(const s of [-1,1]){
    for(const t of [-1,1]){
      const x=s*(w/2-33),z=t*(front-34),rubber=0x25262b;
      sheet(43,5,45,x,base-19.5,z,edge);
      rod(16,base-50,x,base/2+3,z,black,'y',metal,18);
      rod(15,5,x,31,z,0xb6382b);
      for(const a of [-1,1]){
        rod(16,12,x+a*9,16,z+5,rubber,'x',polymer,24);
        rod(8,2,x+a*16,16,z+5,edge,'x');
        rod(3,1,x+a*17,16,z+5,pale,'x');
      }
      sheet(5,21,16,x,23,z+2,edge,3,'x');
      sheet(19,4,13,x,27,z-16,black);
      sheet(30,span,31,s*(w/2-16),mid,t*(front-17),frame,8,'y');
    }
    if(!open){
      const sx=s*(w/2-6);
      sheet(10,span,d-64,sx,mid,0,frame,4,'x');
      // Recesses on the perforated side covers.
      for(let j=0;j<(wood?6:13);j++)for(let i=0;i<13;i++)
        sheet(.7,wood?13:15,5,s*(w/2-.65),h-70-28*j,(i-6)*(d-119)/12,black,2.4,'x');
    }
  }
  if(!open){
    sheet(w-64,span,9,0,mid,-front+6,edge);
    sheet(w-62,span,9,0,mid,front-22,black);
  }
  const width=w-68;
  if(wood){
    let y=h-32;
    for(const n of [.24,.24,.52]){
      const a=(span-4)*n;
      block(width,a-4,14,0,y-a/2,front-14,face,polymer,3);
      for(let i=1;i<Math.floor(a/7);i++)sheet(width-12,.65,.3,0,y-i*7,front-6.8,i%3?0xcfa77b:0xe6c79d);
      rod(9,7,0,y-26,front-3.5,edge,'z');
      rod(7,2,0,y-26,front-1,pale,'z');
      y-=a;
    }
  }else{
    for(const y of [base+4,mid+4]){
      if(open){
        sheet(width,8,d-40,0,y+4,0,frame);
        for(const s of [-1,1]){
          sheet(7,48,d-56,s*(width/2-4),y+30,0,frame);
          sheet(width,58,7,0,y+30,s*(front-23),frame);
          for(const j of [-1,1])rod(3,2,s*(width/2-27),y+31+j*11,front-19,black,'z');
          sheet(10,19,d-73,s*(width/2+5),y+26,0,edge);
        }
      }else{
        sheet(width,span/2-22,14,0,y+span/4-10,front-7,face,5);
        sheet(width-12,4,5,0,y+span/2-19,front-12,edge);
      }
    }
    for(const s of [-1,1])for(const t of [-1,1])
      rod(4,.8,s*(w/2-23),h-.4,t*(front-21),edge);
  }
}
function model(T,{key,widthMm:w,heightMm:h,depthMm:d}){
  const batches=new Map();
  const parts=createModelParts(T,batches),{metal}=parts,panda=key==='panda'||key==='naked';
  if(panda)cabinet(T,parts,key==='panda');
  else bambuStation(parts,key,w,h,d);
  return [...batches].map(([kind,{p,n,c,i}])=>{
    const g=new T.BufferGeometry();
    for(const [name,arr]of [['position',p],['normal',n],['color',c]])g.setAttribute(name,new T.Float32BufferAttribute(arr,3));
    g.setIndex(i);
    return [g,new T.MeshStandardMaterial({vertexColors:true,metalness:kind===metal?.32:.03,roughness:.49})];
  }).concat(panda?markings(T,key==='panda'):[]);
}
export function createStationCache(T){
  const cache=new Map();
  return {
    create(id,override){
      const g=new T.Group();
      if(!cache.has(id))cache.set(id,model(T,getStation(id)));
      for(const [geometry,mat]of cache.get(id)){
        const part=new T.Mesh(geometry,override??mat);
        part.castShadow=part.receiveShadow=!override;g.add(part);
      }
      return g;
    },
    dispose(){
      for(const parts of cache.values())for(const [g,m]of parts){g.dispose();m.map?.dispose();m.dispose();}
      cache.clear();
    }
  };
}
