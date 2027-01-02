// All coordinates in this module are millimetres in the unrotated STEP assembly frame.
function solveDelta(spec,delta) {
 const sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b)=>a.map((v,i)=>v+b[i])
 const dot=(a,b)=>a.reduce((z,x,i)=>z+x*b[i],0)
 const mul=(a,x)=>a.map(t=>x*t)
 const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d]
 const {links,pivot}=spec
 const qprod=(a,b)=>[...add(add(mul(a.slice(0,3),b[3]),mul(b.slice(0,3),a[3])),cross(a,b)),a[3]*b[3]-dot(a.slice(0,3),b)]
 const rotate=(q,p)=>add(p,mul(cross(q,add(cross(q,p),mul(p,q[3]))),2))
 function eliminate(a) {
  for(let i=0;i<6;i++){
   let k=i
   for(let j=i+1;j<6;j++)if(Math.abs(a[j][i])>Math.abs(a[k][i]))k=j
   if(Math.abs(a[k][i])<1e-9)throw Error('Motion constraint')
   const r=a[k];a[k]=a[i];a[i]=mul(r,1/r[i])
   for(let j=0;j<6;j++)if(i!==j)a[j]=sub(a[j],mul(a[i],a[j][i]))
  }
  return a.map(r=>r[6])
 }
 let q=[0,0,0,1]
 const dz=[0,2,4].map(i=>{
  const {lower,upper}=links[i],v=sub(upper,lower)
  const h2=dot(v,v)-(v[0]-delta[0])**2-(v[1]-delta[1])**2
  if(h2<=0)throw Error('Motion constraint')
  return Math.sqrt(h2)+delta[2]-v[2]
 })
 const center=add(pivot,delta)
 for(let step=0;step<9;step++) {
  let error=0
  const jac=[],ends=[]
  for(const {lower,upper,tower} of links){
   const p=rotate(q,sub(lower,pivot)),l=add(center,p),u=add(upper,[0,0,dz[tower]]),v=sub(u,l),r=sub(upper,lower)
   const L=Math.hypot(...v),D=Math.hypot(...r)
   error=Math.max(error,Math.abs(L-D))
   ends.push([l,u])
   jac.push(...[[...cross(v,p),...dz.map((_,i)=>i===tower?v[2]:0),(D*D-L*L)*.5]])
  }
  if(error<1e-10 && dz.every(Number.isFinite) && q[3]>.999)
   return {dz,q,center,ends,error,step}
  const inc=eliminate(jac)
  const axis=inc.slice(0,3),angle=Math.hypot(...axis)
  const dq=[...mul(axis,angle===0?.5:Math.sin(angle/2)/angle),Math.cos(angle/2)]
  q=qprod(dq,q);q=mul(q,1/Math.hypot(...q))
  dz.forEach((z,i)=>dz[i]=z+inc[3+i])
 }
 throw Error('Motion constraint')
}
// CAD coordinates in millimetres. Use the nozzle bore axis at its end plane as the tool centre.
const flyerPlanes=[23,37,143,157,263,277,0,60,120,180,240,300].map((a,i)=>[Math.cos(a*Math.PI/180),Math.sin(a*Math.PI/180),i<6?43.5:50.2])
function flyerRadius(raw,a){
 return Math.min(raw.radius,...flyerPlanes.map(([u,v,max])=>max/Math.max(.01,u*Math.cos(a)+v*Math.sin(a))))
}
function flyerSpan(s,axis,b){
 const r=Math.sqrt(Math.max(0,s.radius**2-b*b))
 let l=-r,h=r
 for(const row of flyerPlanes){
  const c=(row[2]-b*row[1-axis])/row[axis]
  if(Math.abs(row[axis])<1e-14)continue
  if(row[axis]<0)l=Math.max(l,c)
  else h=Math.min(h,c)
 }
 return [l,h]
}
function flyerPoint(s,x,y){
 const t=Math.atan2(y,x)
 const r=flyerRadius(s,t)
 const m=Math.hypot(x,y)
 if(m<=r)return [x,y]
 return [x*r/m,y*r/m]
}
function flyerZ(s,x,y){
 const {dz}=solveDelta(s,[x-s.home[0],y-s.home[1],0])
 const low=Math.max(s.minZ,...s.towerTravel.map(([a],i)=>a-dz[i]+s.home[2]))
 const upper=Math.min(s.height,...s.towerTravel.map(([,b],i)=>b-dz[i]+s.home[2]))
 return [low,Math.floor(upper*10)/10]
}
function flyerCheck(s,v){
 const [x,y,z]=v.map((x,i)=>x+s.home[i])
 if(Math.hypot(x,y)>flyerRadius(s,Math.atan2(y,x))+1e-9)throw Error('Motion constraint')
 const [lo,hi]=flyerZ(s,x,y)
 if(z<lo-1e-9||z>hi+1e-9)throw Error('Motion constraint')
}
// Each update is absolute relative to the authored pose. No accumulation or keyframe blending.
function bindMotion(T,raw,meshes) {
 const vec=a=>new T.Vector3(...a),mat=(a)=>new T.Matrix4().makeTranslation(...a)
 const lookup=new Map(meshes.map(o=>[o.userData.occurrence,o]))
 const ids=[...raw.head,...(raw.groups||[]).flat(),...(raw.links||[]).map(x=>x.arm),...(raw.gantry||[]),...(raw.bed||[]),...(raw.roller||[]),...(raw.belts||[]).map(x=>x.id)]
 if(new Set([...ids,...raw.parked]).size!==meshes.length||ids.length+raw.parked.length!==meshes.length||[...ids,...raw.parked].some(i=>!lookup.has(i)))throw Error('Motion constraint')
 const base=new Map(ids.map(i=>[i,lookup.get(i).matrix.clone()]))
 for(const i of ids)lookup.get(i).matrixAutoUpdate=false
 const set=(i,m)=>{const o=lookup.get(i);o.matrix.multiplyMatrices(m,base.get(i));o.matrixWorldNeedsUpdate=true}
 const apply=(group,m)=>{for(const i of group)set(i,m)}
 const rotate=(q,src,dst)=>mat(dst).multiply(new T.Matrix4().makeRotationFromQuaternion(q)).multiply(mat(src.map(t=>-t)))
 const bands=(raw.belts||[]).map(({id,end,track})=>{
  const o=lookup.get(id),g=o.geometry,inv=base.get(id).clone().invert()
  const p=g.attributes.position,pos=p.array.slice()
  const indices=new Set(end)
  const local=dir=>vec(dir).applyMatrix4(inv).sub(vec([0,0,0]).applyMatrix4(inv))
  const X=local([1,0,0]),Y=local([0,0,1])
  return (dx,dy)=>{
   for(const j of track){
    if(!dx&&!dy){p.array.set(pos.subarray(j*3,j*3+3),j*3);continue}
    const x=indices.has(j)?dx:0
    p.setXYZ(j,pos[3*j]+x*X.x+dy*Y.x,pos[3*j+1]+x*X.y+dy*Y.y,pos[3*j+2]+x*X.z+dy*Y.z)
   }
   p.needsUpdate=true;g.computeBoundingSphere();g.computeBoundingBox()
  }
 })
 function zero(){
  for(const [i,v] of base){const o=lookup.get(i);o.matrix.copy(v);o.matrixWorldNeedsUpdate=true}
  for(const update of bands)update(0,0)
 }
 return (coords,aligned=false,checkOnly=false)=>{
  if(!Array.isArray(coords)||coords.length!==3||coords.some((x,i)=>!Number.isFinite(x)||x<raw.limits[i][0]||x>raw.limits[i][1]))throw Error('Motion constraint')
  const [x,y,z]=coords
  if(!x&&!y&&!z&&!(aligned&&raw.links)){if(!checkOnly)zero();return raw.links?[0,0,0]:null}
  if(raw.links){
   flyerCheck(raw,coords)
   const s=solveDelta(raw,coords)
   const r=rotate(new T.Quaternion(...s.q),raw.pivot,s.center)
   const updates=[]

   for(const [i,{arm,lower,upper}]of raw.links.entries()){
    const [l,u]=s.ends[i]
    const q=new T.Quaternion().setFromUnitVectors(vec(upper).sub(vec(lower)).normalize(),vec(u).sub(vec(l)).normalize())
    // A pair of spherical rod ends shares one free roll angle. Orient both narrow faces toward the two bolt axes.
    const col=id=>new T.Vector3().setFromMatrixColumn(base.get(id),2).normalize()
    const rod=vec(u).sub(vec(l)).normalize()
    const normal=col(arm).applyQuaternion(q)
    const [a,b]=raw.links[i].bolt
    const align=col(a).applyQuaternion(new T.Quaternion(...s.q)),other=col(b)
    if(align.dot(other)<0)other.negate()
    const aim=align.add(other).projectOnPlane(rod).normalize()
    if(aim.dot(normal)<0)aim.negate()
    const angle=Math.atan2(rod.dot(normal.clone().cross(aim)),normal.dot(aim))
    // Free roll is fixed by the shaft directions for the complete movement. Original roll is restored by reset.
    const roll=new T.Quaternion().setFromAxisAngle(rod,angle)
    q.premultiply(roll)
    const normalOut=col(arm).applyQuaternion(q)
    for(const shaft of [col(a).applyQuaternion(new T.Quaternion(...s.q)),col(b)]){
     const cos=Math.min(1,Math.abs(shaft.dot(normalOut))),sin=Math.sqrt(1-cos*cos)
     // Neck, flange and bore shaft projections onto the socket slab normal.
     if(Math.min(Math.sqrt(5)*cos-2*sin,3.1*cos-3.3*sin,Math.sqrt(6.75)*cos-1.5*sin)<=1.4)throw Error('Motion constraint')
    }
    updates.push([arm,rotate(q,lower,l)])
   }
   if(checkOnly)return
   apply(raw.head,r)
   raw.groups.forEach((g,i)=>apply(g,mat([0,0,s.dz[i]])))
   for(const [id,m]of updates)set(id,m)
   return s.dz
  }
  if(checkOnly)return
  if(raw.roller){
   apply(raw.gantry,mat([x,0,0]));apply(raw.head,mat(raw.axis.map((v,i)=>v*y+(i===0?x:0))))
   const spin=new T.Quaternion().setFromAxisAngle(vec([1,0,0]),z*Math.PI/180)
   raw.roller.forEach((n,i)=>{
    const pivot=raw.centers[i],origin=base.get(n)
    if(pivot.every((value,j)=>value===origin.elements[12+j])){
     // The shaft passes through the local origin. Rotate the basis only,
     // keeping the translation exact even at fractional angles.
     const o=lookup.get(n)
     o.matrix.makeRotationFromQuaternion(spin).multiply(origin).copyPosition(origin)
     o.matrixWorldNeedsUpdate=true
    }else set(n,rotate(spin,pivot,pivot))
   })
  }else{
   apply(raw.head,mat([x,0,y]));apply(raw.gantry,mat([0,0,y]));apply(raw.bed,mat([0,z,0]))
   for(const update of bands)update(x,y)
  }
  return null
 }
}
// Follow a continuous loop through the three tower sectors and finish at the original CAD pose.
function flyPath(s,start,t){
 if(t>=1)return [0,0,0]
 if(t<=0)return start.slice()
 const u=t*6,k=Math.floor(u),w=(1-Math.cos(Math.PI*(u-k)))/2
 const centre=[0,0,1],high=[0,0,115]
 const lerp=(a,b)=>a.map((x,i)=>x+w*(b[i]-x))
 let at
 if(k===0)at=lerp(start.map((x,i)=>x+s.home[i]),centre)
 if(k===1)at=lerp(centre,[0,57.5,6])
 if(k===2||k===3){
  const theta=Math.PI/2+Math.PI*((k-2)+w)
  const radius=flyerRadius(s,theta)
  at=[radius*Math.cos(theta),radius*Math.sin(theta),6+48*((k-2)+w)]
 }
 if(k===4)at=lerp([0,57.5,102],high)
 if(k===5)at=lerp(high,s.home)
 const [a,b]=flyerZ(s,at[0],at[1])
 at[2]=Math.max(a,Math.min(b,at[2]))
 return at.map((x,i)=>x-s.home[i])
}


export {bindMotion,flyPath,flyerRadius,flyerPoint,flyerSpan,flyerZ}
