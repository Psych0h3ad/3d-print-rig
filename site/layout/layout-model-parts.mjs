// Procedural Layout parts. Dimensions are in mm, Three.js positions in metres.
// The Display batch uses a 512 px atlas with a white gutter for untextured lights.
export function createModelParts(T,batches,hoseSegments=28){
  const vec=(...args)=>new T.Vector3(...args);
  const polymer='Housing',metal='Hardware',light='Display',glass='Glazing';
  function emit(g,color,finish=polymer,tile=null){
    if(!batches.has(finish))batches.set(finish,{p:[],n:[],c:[],i:[],uv:[]});
    const {p,n,c,i,uv}=batches.get(finish),offset=p.length/3;
    const {position,normal}=g.attributes,col=new T.Color(color);
    for(let j=0;j<position.count;j++){
      p.push(position.getX(j)*.001,position.getY(j)*.001,position.getZ(j)*.001);
      n.push(normal.getX(j),normal.getY(j),normal.getZ(j));
      c.push(col.r,col.g,col.b);
      if(finish===light){
        if(tile){
          uv.push(g.attributes.uv.getX(j)*tile[0]/512,1-(tile[1]+(1-g.attributes.uv.getY(j))*tile[2])/512);
        }else uv.push(.985,.5);
      }
    }
    for(let j=0;j<(g.index?.count??position.count);j++)i.push(offset+(g.index?g.index.getX(j):j));
    g.dispose();
  }
  function block(w,h,d,x,y,z,col,finish,r=0,axis='z',tilt=0){
    let g;
    if(!r)g=new T.BoxGeometry(w,h,d);
    else{
      const t=axis==='x'?w:axis==='y'?h:d;
      const bevel=finish!==glass&&t>7&&r>=4&&w>15&&h>11&&d>10?Math.min(1.2,r*.2):0;
      const a=(axis==='x'?d:w)/2-bevel,b=(axis==='y'?d:h)/2-bevel;
      r=Math.min(a*.96,b*.96,r);
      const path=new T.Shape();
      path.moveTo(-a+r,-b);
      path.lineTo(a-r,-b);path.quadraticCurveTo(a,-b,a,-b+r);
      path.lineTo(a,b-r);path.quadraticCurveTo(a,b,a-r,b);
      path.lineTo(-a+r,b);path.quadraticCurveTo(-a,b,-a,b-r);
      path.lineTo(-a,-b+r);path.quadraticCurveTo(-a,-b,-a+r,-b);
      g=new T.ExtrudeGeometry(path,{depth:t-2*bevel,bevelEnabled:!!bevel,curveSegments:3,
        bevelSize:bevel,bevelThickness:bevel,bevelSegments:1}).translate(0,0,-t/2+bevel);
      if(axis==='x')g.rotateY(Math.PI/2);
      if(axis==='y')g.rotateX(-Math.PI/2);
    }
    if(tilt)g.rotateX(-tilt);
    emit(g.translate(x,y,z),col,finish);
  }
  function rod(r,length,x,y,z,col,axis='y',finish=metal,segments=16){
    const g=new T.CylinderGeometry(r,r,length,r<=4?Math.min(segments,r<=2?8:10):segments);
    if(axis==='x')g.rotateZ(-Math.PI/2);
    if(axis==='z')g.rotateX(Math.PI/2);
    emit(g.translate(x,y,z),col,finish);
  }
  function hose(points,r,col){
    emit(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>vec(...p))),hoseSegments,r,8,false),col);
  }
  return {vec,polymer,metal,light,glass,emit,block,rod,hose};
}
