// Exterior references only, millimetres. Closed drawers and locked castor poses.
import {createModelParts} from './layout-model-parts.mjs?v=74993db94ac412264eb6';

const large='https://bambu-lab-jp.myshopify.com/en/products/bambu-station-l';
export const STATIONS=Object.freeze([
  ['panda','BIQU Panda Station',490,510,761,'https://biqu.equipment/products/biqu-panda-verse-storage-solution-for-h2d'],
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
function model(T,{key,widthMm:w,heightMm:h,depthMm:d}){
  const batches=new Map();
  const {block,rod,metal,polymer}=createModelParts(T,batches);
  const panda=key==='panda',wood=key==='bambu',open=key==='frame';
  const frame=panda?0x393942:wood?0x494a50:0x909194,black=0x212126;
  const edge=panda?0x27272f:0x626367,pale=0xcacacd,front=d/2;
  const top=wood?0xdab58b:frame,face=wood?0xdeba90:panda?0x373842:0xa0a1a4;
  const base=panda?73:58,span=h-base-30,mid=base+span/2;
  const sheet=(a,b,c,x,y,z,color,r=0,axis='z')=>block(a,b,c,x,y,z,color,metal,r,axis);
  // Keep the top datum shared with the support plane.
  block(w,30,d,0,h-15,0,top,wood?polymer:metal,wood?24:11,'y');
  sheet(w-4,17,d-6,0,base-8.5,0,frame,10,'y');
  for(const s of [-1,1]){
    for(const t of [-1,1]){
      const x=s*(w/2-33),z=t*(front-34),rubber=panda?0xe0ded0:0x25262b;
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
      if(!panda)for(let j=0;j<(wood?6:13);j++)for(let i=0;i<13;i++)
        sheet(.7,wood?13:15,5,s*(w/2-.65),h-70-28*j,(i-6)*(d-119)/12,black,2.4,'x');
      else{
        for(const t of [-1,1])for(const y of [base+14,h-49])
          rod(3,1,s*(w/2-.5),y,t*(front-46),edge,'x');
        for(const [dy,len] of [[9,65],[-8,51],[-25,23]])sheet(.6,5,len,s*(w/2-.7),mid+dy,0,pale);
      }
    }
  }
  if(!open){
    sheet(w-64,span,9,0,mid,-front+6,edge);
    sheet(w-62,span,9,0,mid,front-22,black);
  }
  const width=w-68;
  if(panda){
    const z=front-16;
    sheet(width,93,12,0,h-80,z,face,3);
    sheet(width,span-103,12,0,base+(span-103)/2+2,z,face,4);
    for(const s of [-1,1]){
      sheet(8,8,9,s*57,h-83,front-6,black);
      sheet(8,8,10,width/2-44,mid-58+s*57,front-6,black);
      sheet(10,48,3,-width/2+6,mid-50+s*162,front-8,edge);
      for(const y of [-11,11])rod(2.8,2,-width/2+6,mid-50+s*162+y,front-6,pale,'z');
    }
    sheet(126,9,5,0,h-83,front-2.5,black,3);
    sheet(10,126,5,width/2-44,mid-58,front-2.5,black,4);
    rod(18,4,width/2-41,h-191,front-9,black,'z');
    rod(13,3,width/2-41,h-191,front-5,0x7bc2b4,'z');
    rod(10,2,width/2-41,h-191,front-3,edge,'z');
    for(const y of [base+21,base+29,base+37])sheet(51,3,1,-width/2+44,y,front-9,black);
  }else if(wood){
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
  return [...batches].map(([kind,{p,n,c,i}])=>{
    const g=new T.BufferGeometry();
    for(const [name,arr]of [['position',p],['normal',n],['color',c]])g.setAttribute(name,new T.Float32BufferAttribute(arr,3));
    g.setIndex(i);
    return [g,new T.MeshStandardMaterial({vertexColors:true,metalness:kind===metal?.32:.03,roughness:.49})];
  });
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
      for(const parts of cache.values())for(const [g,m]of parts){g.dispose();m.dispose();}
      cache.clear();
    }
  };
}
