// Procedural Layout parts. Dimensions are in mm, Three.js positions in metres.
// Share identical corners only inside an untextured extrusion. Compare
// every Float32 bit, including crease normals. UV-mapped tiles stay unique.
export function indexShell(T,g){
  const p=g.attributes.position,n=g.attributes.normal;
  const bits=a=>new Uint32Array(a.array.buffer,a.array.byteOffset,a.array.length);
  const a=bits(p),b=bits(n),seen=new Map(),indices=[];
  let count=0;
  for(let j=0;j<p.count*3;j+=3){
    const key=[a[j],a[j+1],a[j+2],b[j],b[j+1],b[j+2]].join();
    if(!seen.has(key)){
      seen.set(key,count);
      for(const data of [a,b])data.copyWithin(3*count,j,j+3);
      count++;
    }
    indices.push(seen.get(key));
  }
  for(const attr of [p,n])g.setAttribute(attr===p?'position':'normal',new T.BufferAttribute(attr.array.slice(0,3*count),3));
  g.deleteAttribute('uv');g.setIndex(indices);
}

// The Display batch uses a 512 px atlas with a white gutter for untextured lights.
export function createModelParts(T,batches,hoseSegments=28){
  const vec=(...args)=>new T.Vector3(...args);
  const polymer='Housing',metal='Hardware',light='Display',glass='Glazing';
  function emit(g,color,finish=polymer,tile=null){
    if(!tile&&!g.index&&g.attributes.position.count>24)indexShell(T,g);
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
      g=new T.ExtrudeGeometry(path,{depth:t-2*bevel,bevelEnabled:!!bevel,curveSegments:r<=2.5?2:3,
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
  // XY outlines of vertical covers and XZ outlines of spring sheets. The
  // actual boundary carries the recesses, grips and wiping tabs.
  function profile(points,depth,x,y,z,color,flat=false,bevel=0,bore=null){
    const shape=new T.Shape(points.map(([u,v])=>new T.Vector2(u,flat?-v:v)));
    if(bore){
      const hole=new T.Path();
      hole.absarc(...bore,0,Math.PI*2,true);
      shape.holes.push(hole);
    }
    const g=new T.ExtrudeGeometry(shape,{depth:depth-2*bevel,curveSegments:6,
      bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:1});
    g.translate(0,0,bevel-depth/2);
    if(flat)g.rotateX(-Math.PI/2);
    emit(g.translate(x,y,z),color,flat?metal:polymer);
  }
  // Keep the plate in its original finish batch. Local millimetres work on
  // offset beds too (A1 mini and printers with a spool on only one side).
  let deck;
  function printSurface(x,y,z,side,headX,headY,headZ,rim='ticks'){
    deck={rim,center:new T.Vector4(x,y,z,side/2),head:vec(headX,headY,headZ)};
  }
  function shadeChamber(shader,point){
    if(!deck)return;
    shader.uniforms.rigRim={value:deck.rim==='ticks'?0:deck.rim==='line'?1:2};
    shader.uniforms.rigPlate={value:deck.center};
    shader.uniforms.rigHead={value:deck.head};
    const code=`
      vec3 mm=${point}*1000.;
      vec3 bedPos=mm-rigPlate.xyz;
      float halfBed=rigPlate.w;
      vec2 inset=halfBed-abs(bedPos.xz);
      vec2 pixel=fwidth(bedPos.xz);
      float spanMM=max(pixel.x,pixel.y);
      // A local wash over the carriage and gentle bounce above the bed.
      // Fall off before the outer panels, even with an offset chamber.
      vec3 delta=(mm-rigHead)/vec3(92.,76.,76.);
      float headLight=max(0.,1.-dot(delta,delta));
      vec2 margin=smoothstep(vec2(-12.),vec2(20.),inset);
      float bay=margin.x*margin.y*smoothstep(-45.,8.,bedPos.y)
        *(1.-smoothstep(rigHead.y+22.,rigHead.y+62.,mm.y));
      float strip=1.-smoothstep(.015,.36,abs(ray.x+.42*ray.y+.25));
      vec3 fill=(diffuseColor.rgb+.021)*vec3(.89,.956,1.);
      outgoingLight+=fill*(.48*bay+1.04*headLight)+
        vec3(.062,.073,.09)*strip*(.34*bay+headLight);
      if(abs(bedPos.y)<.03&&min(inset.x,inset.y)>-.02){
        // Powder texture, rolled edge, satin reflection and a soft shadow
        // under the carriage. Filter fine grain and rim ticks at a distance.
        vec2 p=bedPos.xz/halfBed;
        vec2 tile=floor(bedPos.xz*2.6);
        float grain=fract(52.982*fract(dot(tile,vec2(.06711,.005837))))-.5;
        float highlight=1.-smoothstep(.0,.8,abs(.63*p.x+.46*p.y+ray.x*.6-.18));
        float shade=1.-.28*smoothstep(.66,1.,max(abs(p.x),abs(p.y)));
        vec2 under=(mm.xz-rigHead.xz)/halfBed;
        shade*=1.-.31*exp(-3.4*dot(under,under));
        float powder=grain*(1.-smoothstep(.18,1.2,spanMM));
        float fleck=fract(52.982*fract(dot(floor(bedPos.xz*.72),vec2(.06711,.005837))))-.5;
        float fine=fleck*(1.-smoothstep(.55,3.,spanMM));
        vec3 film=diffuseColor.rgb*(.74+.46*highlight+.56*powder+.19*fine);
        outgoingLight=(.51*outgoingLight+film+vec3(.033,.027,.019)*highlight)*shade;
        vec2 edgeDist=abs(inset-9.);
        vec2 blur=clamp(pixel*.6,vec2(.08),vec2(4.));
        vec2 stroke=1.-smoothstep(.74-blur,.74+blur,edgeDist);
        vec2 end=1.-smoothstep(23.-blur,23.+blur,inset);
        vec2 inside=smoothstep(8.-blur,8.+blur,inset);
        float corner=max(stroke.x*end.y*inside.y,stroke.y*end.x*inside.x);
        float dash=abs(mod(bedPos.x+5.,10.)-5.);
        float ticks=(1.-smoothstep(.45-blur.x,.45+blur.x,dash))
          *(1.-smoothstep(1.6-blur.y,1.6+blur.y,abs(inset.y-10.5)))
          *smoothstep(25.,28.,inset.x)*(1.-smoothstep(1.,4.,spanMM));
        float rim=1.-smoothstep(.25,.65+spanMM,min(inset.x,inset.y));
        if(rigRim==1){
          ticks=max(stroke.x*inside.y,stroke.y*inside.x)*.38;
        }else if(rigRim==2){
          ticks=0.;
          float gap=abs(abs(bedPos.x)-halfBed*.69);
          corner=max(corner,stroke.y*(1.-smoothstep(6.,6.+blur.x,gap)));
        }
        outgoingLight=mix(outgoingLight,vec3(.86,.83,.75),
          max(corner*.88,max(ticks*.64,rim*.36))*(1.-smoothstep(2.,9.,spanMM)));
        // Fine steel return and a screen-printed hot plate symbol.
        vec2 q=bedPos.xz-vec2(halfBed-34.,halfBed-23.);
        float edge=max(q.y-5.,abs(q.x)*.866-.5*q.y-3.4);
        float aa=clamp(.55*spanMM,.08,2.);
        float line=1.-smoothstep(.53-aa,.53+aa,abs(edge));
        float wave=abs(mod(q.x+.45*sin(1.4*q.y)+1.12,2.24)-1.12);
        float heat=1.-smoothstep(.44-aa,.44+aa,max(wave,abs(q.y-1.45)-1.46));
        float symbol=max(line,heat*(1.-smoothstep(3.1,3.1+aa,abs(q.x))));
        outgoingLight=mix(outgoingLight,vec3(.94,.86,.67),symbol*(1.-smoothstep(.65,2.9,spanMM)));
        outgoingLight+=vec3(.16,.17,.19)*rim*(.4+strip);
      }
    `;
    shader.fragmentShader='uniform vec4 rigPlate; uniform int rigRim; uniform vec3 rigHead;\n'+
      shader.fragmentShader.replace('#include <opaque_fragment>',code+'\n#include <opaque_fragment>');
  }
  // PNG output defers the glass until after all opaque geometry. The default
  // Three.js clone would drop the door tint and reflection shader.
  function keepGlazing(mat){
    mat.clone=function(){
      const copy=new T.MeshStandardMaterial().copy(this);
      copy.onBeforeCompile=this.onBeforeCompile;
      copy.customProgramCacheKey=this.customProgramCacheKey;
      return copy;
    };
  }
  return {vec,polymer,metal,light,glass,emit,block,rod,hose,printSurface,shadeChamber,keepGlazing,profile};
}

// Save only the moving vertex spans in each existing finish batch. The
// spindle is local to the accessory, including when nested on a printer.
export function lidSections(root,batches,y,z){
  const ranges=[];
  root.userData.lid={y,z,ranges};
  return draw=>{
    const start=new Map();
    for(const [name,b] of batches)start.set(name,b.p.length/3);
    draw();
    for(const [name,b] of batches){
      const first=start.get(name)||0,end=b.p.length/3;
      if(end>first)ranges.push([name,first,end]);
    }
  };
}

// Call once on a fresh model, before sharing it with preview instances.
// Front is +Z. A negative X rotation lifts the front edge.
export function openLid(root,angle){
  if(!angle)return;
  const a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  root.traverse(node=>{
    const lid=node.userData.lid;
    if(!lid)return;
    for(const [name,first,end] of lid.ranges){
      const mesh=node.children.find(m=>m.name===name),g=mesh.geometry;
      for(const key of ['position','normal']){
        const v=g.attributes[key],scale=key==='position'?.001:0;
        const y=lid.y*scale,z=lid.z*scale;
        for(let i=first;i<end;i++){
          const dy=v.getY(i)-y,dz=v.getZ(i)-z;
          v.setY(i,y+dy*c+dz*s);
          v.setZ(i,z+dz*c-dy*s);
        }
        v.needsUpdate=true;
      }
      g.boundingSphere=g.boundingBox=null;
      if(mesh.material.transparent)mesh.material.side=2; // DoubleSide, inside of the cover
    }
  });
}
