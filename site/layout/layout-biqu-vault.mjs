// Independently authored exterior references; no manufacturer CAD or image textures.
// Overall dimensions: BIQU's public Vault dimension diagram, 1061 x 280 x 1420 mm.
// Tube sections, tier heights, guides, casters, scale and screen are visual estimates.
const sourceURL='https://biqu.equipment/products/biqu-vault';
export const BIQU_VAULTS=Object.freeze(['main','expansion'].map(variant=>Object.freeze({
  id:`biqu-vault-${variant}`,label:`BIQU Vault ${variant==='main'?'Main':'Expansion'}`,
  variant,sourceURL,widthMm:1061,depthMm:280,heightMm:1420,sideFrameDepthMm:193.5,
  slotsPerRow:Object.freeze([10,10,10,variant==='main'?6:10,10]),manufacturerCAD:false,
})));
export const getBiquVault=id=>BIQU_VAULTS.find(r=>r.id===id)||null;
const palette=[['frame',[.085,.09,.095],.45,.48],['guides',[.045,.05,.055],.15,.68],
  ['steel',[.24,.25,.26],.7,.42],['rubber',[.018,.02,.022],0,.88],
  ['labels',[.64,.65,.66],.12,.7],['screen',[.025,.075,.095],.2,.24],
  ['ui',[.09,.42,.48],0,.65],['red',[.48,.035,.035],0,.65]];
export function createBiquVaultCache(THREE){
  const entries=new Map();let disposed=false;
  function build(row){
    const groups=palette.map(()=>({p:[],n:[],i:[]}));
    function poly(mat,p,n,indices){const g=groups[mat],offset=g.p.length/3;
      g.p.push(...p.flat().map(v=>v/1000));g.n.push(...n.flat());g.i.push(...indices.map(i=>i+offset));}
    function box(c,s,mat=0){const [x,y,z]=s.map(v=>v/2);
      for(const [v,n]of [
        [[[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]],[0,0,1]],
        [[[x,-y,-z],[-x,-y,-z],[-x,y,-z],[x,y,-z]],[0,0,-1]],
        [[[x,-y,z],[x,-y,-z],[x,y,-z],[x,y,z]],[1,0,0]],
        [[[-x,-y,-z],[-x,-y,z],[-x,y,z],[-x,y,-z]],[-1,0,0]],
        [[[-x,y,z],[x,y,z],[x,y,-z],[-x,y,-z]],[0,1,0]],
        [[[-x,-y,-z],[x,-y,-z],[x,-y,z],[-x,-y,z]],[0,-1,0]],
      ])poly(mat,v.map(p=>p.map((v,i)=>v+c[i])),[n,n,n,n],[0,1,2,0,2,3]);
    }
    function cylinder(c,length,radius,mat=0,axis='x'){
      const tr=p=>axis==='y'?[p[2],p[0],p[1]]:axis==='z'?[p[1],p[2],p[0]]:p;
      const xyz=p=>tr(p).map((v,i)=>v+c[i]);
      for(let i=0;i<16;i++){const a=i*2*Math.PI/16,b=(i+1)*2*Math.PI/16,
        ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
        poly(mat,[[length/2,radius*ca,radius*sa],[-length/2,radius*ca,radius*sa],[-length/2,radius*cb,radius*sb],[length/2,radius*cb,radius*sb]].map(xyz),
          [[0,ca,sa],[0,ca,sa],[0,cb,sb],[0,cb,sb]].map(tr),[0,1,2,0,2,3]);
        for(const sign of [-1,1])poly(mat,[[sign*length/2,0,0],[sign*length/2,radius*ca,radius*sa],[sign*length/2,radius*cb,radius*sb]].map(xyz),
          [tr([sign,0,0]),tr([sign,0,0]),tr([sign,0,0])],sign>0?[0,1,2]:[0,2,1]);
      }
    }
    function chamfered(c,size,bevel,mat=0){
      const [x,y,z]=size.map(v=>v/2);
      const ring=[[-x+bevel,z],[x-bevel,z],[x,z-bevel],[x,-z+bevel],
        [x-bevel,-z],[-x+bevel,-z],[-x,-z+bevel],[-x,z-bevel]];
      const point=([u,v],h)=>[c[0]+u,c[1]+h,c[2]+v];
      for(const [i,a] of ring.entries()){
        const b=ring[(i+1)%ring.length], dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
        const n=[-dz/length,0,dx/length];
        poly(mat,[point(a,-y),point(b,-y),point(b,y),point(a,y)],[n,n,n,n],[0,1,2,0,2,3]);
      }
      for(const sign of [-1,1]){
        const cap=sign===1?ring:[...ring].reverse();
        poly(mat,cap.map(p=>point(p,sign*y)),cap.map(()=>[0,sign,0]),cap.slice(2).flatMap((_,i)=>[0,i+1,i+2]));
      }
    }
    for(const x of [-508.5,508.5]){
      chamfered([x,105,0],[44,36,280],1.5);
      for(const z of [-80.75,80.75])chamfered([x,771.5,z],[32,1297,32],1.15);
      chamfered([x,1404,0],[32,32,193.5],1.15);
      for(const z of [-105,105]){
        const direction=Math.sign(z), axle=z+direction*8, pad=z-direction*21;
        cylinder([x,25,axle],23,25,3);cylinder([x,25,axle],29,9,1);
        cylinder([x,25,axle],33,4,2);
        for(const dx of [-16,16])chamfered([x+dx,46,z],[5,42,55],1,1);
        cylinder([x,23,pad],23,13,3,'y');
        cylinder([x,39,pad],9,14,7,'y');
        chamfered([x,57,z],[37,23,51],4,1);
        cylinder([x,76,z],14,17,1,'y');cylinder([x,89,z],14,8,2,'y');
      }
    }
    [134,435,735,1036,1337].forEach((h,i)=>{
      box([0,h,76],[985,24,24]);box([0,h+1,-74],[985,13,13],1);
      for(const x of [-508.5,508.5]){
        box([x,h,0],[16,10,162]);
        for(const y of [h-5,h+5])cylinder([x,y,97],1.5,2.4,2,'z');
      }
      const count=row.slotsPerRow[i],pitch=count===6?109:94,start=-470;
      for(let j=0;j<count;j++){
        const x=start+(j+.5)*pitch;
        chamfered([x,h-1,88.4],[22,6,1.2],.45,4);
        for(const dx of [-16,16])chamfered([x+dx,h+14,70],[11,8,32],2,1);
      }
    });
    if(row.variant==='main'){
      chamfered([358,1056,0],[228,16,186],2,1);chamfered([358,1066,0],[232,4,188],2,2);
      chamfered([356,1016,100],[126,82,25],2,1);box([356,1016,113],[112,68,1],5);
      for(let r=0;r<4;r++)for(let c=0;c<4;c++)
        box([320+c*22,1039-r*15,113.6],[r===0?16:12,4,.2],c===0?6:4);
    }
    const root=new THREE.Group();root.name=row.label;
    groups.forEach((g,i)=>{if(!g.p.length)return;
      const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(g.p,3));
      geometry.setAttribute('normal',new THREE.Float32BufferAttribute(g.n,3));geometry.setIndex(g.i);
      const [name,rgb,metalness,roughness]=palette[i],color=new THREE.Color().setRGB(...rgb);
      const material=new THREE.MeshStandardMaterial({color,metalness,roughness});
      const mesh=new THREE.Mesh(geometry,material);mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);
    });
    return root;
  }
  return Object.freeze({create(id){if(disposed)throw Error('Vault cache disposed');const row=getBiquVault(id);if(!row)throw Error('Unknown Vault');
    if(!entries.has(id))entries.set(id,build(row));return entries.get(id).clone(true);},
    dispose(){if(disposed)return;disposed=true;for(const root of entries.values())root.traverse(n=>{n.geometry?.dispose();n.material?.dispose();});entries.clear();}});
}
