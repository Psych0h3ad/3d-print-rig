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
    for(const x of [-508.5,508.5]){
      box([x,105,0],[44,36,280]);
      for(const z of [-80.75,80.75])box([x,771.5,z],[32,1297,32]);
      box([x,1404,0],[32,32,193.5]);
      for(const y of [445,790,1135])box([x,y,0],[18,12,161.5],2);
      for(const z of [-105,105]){cylinder([x,30,z],24,30,3);cylinder([x,30,z],30,7,2);
        for(const dx of [-15,15])box([x+dx,49,z],[5,45,38],1);
        cylinder([x,76,z],14,21,0,'y');cylinder([x,89,z],14,8,2,'y');box([x+18.5,59,z+8],[7,10,18],7);}
    }
    [200,490,780,1070,1360].forEach((h,i)=>{
      box([0,h,76],[985,24,22]);cylinder([0,h+1,-70],985,8,2);box([0,h-11,89],[985,5,6],2);
      const count=row.slotsPerRow[i],pitch=count===6?105:80,start=count===6?-455:-400;
      for(let j=0;j<count;j++){const x=start+(j+.5)*pitch;box([x,h-2,88],[20,7,1],4);
        for(const dx of [-13,13])box([x+dx,h+18,71],[8,14,28],1);box([x,h+9,89.5],[7,3,2],4);}
    });
    if(row.variant==='main'){
      box([355,1085,0],[230,24,180]);box([355,1098,0],[232,3,182],2);
      box([366,1035,111],[120,84,24],1);box([366,1035,123.5],[108,72,1],5);
      for(let r=0;r<4;r++)for(let c=0;c<4;c++)box([331+c*22,1059-r*16,124.1],[13,6,.2],c<2?6:4);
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
