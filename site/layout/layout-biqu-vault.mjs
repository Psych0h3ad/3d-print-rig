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

// Only the six container positions on the second tier of Main are depicted
// by BIQU. These centres are layout references within the published rack size.
export const VAULT_SOLO_MACHINE_ID='biqu-bqdry-solo-container';
export const VAULT_SOLO_SLOTS=Object.freeze(Array.from({length:6},(_,i)=>Object.freeze({
  id:`solo-${i+1}`,xMm:-423.5+127*i,zMm:0,heightMm:1048,widthMm:127,depthMm:258,
})));
export const getVaultSoloSlot=(modelId,id)=>modelId==='biqu-vault-main'
  ? VAULT_SOLO_SLOTS.find(slot=>slot.id===id) : undefined;
const palette=[['frame',[.085,.09,.095],.45,.48],['guides',[.045,.05,.055],.15,.68],
  ['steel',[.24,.25,.26],.7,.42],['rubber',[.018,.02,.022],0,.88],
  ['labels',[.64,.65,.66],.12,.7],['screen',[.025,.075,.095],.2,.24],
  ['ui',[.045,.22,.43],0,.49],['red',[.53,.026,.029],0,.52],
  ['anodized edges',[.053,.058,.061],.5,.27],['lens',[.36,.41,.43],.15,.24]];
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
    function face(mat,points){
      const [a,b,c]=points.map(p=>new THREE.Vector3(...p));
      const n=b.sub(a).cross(c.sub(a)).normalize().toArray();
      poly(mat,points,points.map(()=>n),points.slice(2).flatMap((_,i)=>[0,i+1,i+2]));
    }
    function extrudeX(x,width,profile,mat){
      const winding=profile.reduce((area,[y,z],i)=>{
        const [nextY,nextZ]=profile[(i+1)%profile.length];
        return area+y*nextZ-z*nextY;
      },0);
      const contour=winding>0?profile:[...profile].reverse();
      const slice=end=>contour.map(([y,z])=>[x+end,y,z]);
      const left=slice(-width/2),right=slice(width/2);
      for(let i=0;i<left.length;i++){
        const j=(i+1)%left.length;
        face(mat,[left[i],left[j],right[j],right[i]]);
      }
      face(mat,[...left].reverse());
      face(mat,right);
    }
    function tread(x,y,z){
      // Narrow shoulders and the hub remain visible inside the caster fork.
      const profile=[[-12,20.4],[-11,23.5],[-8,25],[8,25],[11,23.5],[12,20.4]];
      const rings=profile.map(([axle,r])=>Array.from({length:24},(_,i)=>{
        const a=i*Math.PI/12;
        return [x+axle,y+r*Math.cos(a),z+r*Math.sin(a)];
      }));
      for(let j=0;j<rings.length-1;j++)for(let k=0;k<24;k++){
        const n=(k+1)%24;
        face(3,[rings[j][k],rings[j][n],rings[j+1][n],rings[j+1][k]]);
      }
      face(3,[...rings[0]].reverse());
      face(3,rings.at(-1));
      for(const sign of [-1,1]){
        cylinder([x+13*sign,y,z],2,12,1);
        cylinder([x+15*sign,y,z],3,5,2);
      }
    }
    for(const x of [-508.5,508.5]){
      chamfered([x,105,0],[44,36,280],1.5);
      for(const z of [-80.75,80.75]){
        chamfered([x,771.5,z],[32,1297,32],1.15);
        for(const side of [-1,1])box([x+16.03*side,769,z],[.18,1257,1.45],8);
        chamfered([x,1387.8,z],[27,1.2,27],1,8);
      }
      chamfered([x,1404,0],[32,32,193.5],1.15);
      for(const z of [-105,105]){
        const direction=Math.sign(z), axle=z+direction*8, pad=z-direction*21;
        tread(x,25,axle);
        const fork=[[18,2],[18,17],[29,24],[51,24],[63,6],[60,-17],[43,-17],[27,-8]]
          .map(([y,offset])=>[y,z+direction*offset]);
        for(const dx of [-18,18])extrudeX(x+dx,4.5,fork,1);
        cylinder([x,22,pad],25,13,3,'y');
        cylinder([x,39,pad],8,14.5,7,'y');
        for(let i=0;i<12;i++){
          const a=i*Math.PI/6;
          box([x+13.5*Math.cos(a),39,pad+13.5*Math.sin(a)],[2.6,5,2.6],7);
        }
        cylinder([x,47,pad],9,11.4,8,'y');
        chamfered([x,61,z],[37,15,47],4,1);
        cylinder([x,74,z],12,17,8,'y');cylinder([x,82,z],9,8,2,'y');
        chamfered([x,86,z],[33,7,35],3,8);
      }
    }
    [134,435,735,1036,1337].forEach((h,i)=>{
      box([0,h-1,76],[985,21.5,20]);
      box([0,h+11,76],[985,2,24],8);
      box([0,h-12.2,77],[985,2,22],8);
      box([0,h+1,-74],[985,13,13],1);
      box([0,h+7.7,-74],[985,1.6,15],8);
      for(const x of [-508.5,508.5]){
        box([x,h,0],[16,10,162]);
        for(const y of [h-5,h+5])cylinder([x,y,97],1.5,2.4,2,'z');
      }
      const count=row.slotsPerRow[i],containers=count===6;
      for(let j=0;j<count;j++){
        const x=containers?VAULT_SOLO_SLOTS[j].xMm:-470+(j+.5)*94;
        chamfered([x,h-2,86.5],[24,7,1.2],.44,1);
        chamfered([x,h-2,87.3],[19,4.5,.65],.27,9);
        if(containers){
          for(const z of [-68,68]){
            chamfered([x,h+10,z],[121,4,28],2,1);
            for(const dx of [-40,40])chamfered([x+dx,h+11.6,z],[21,.8,17],1,3);
          }
        }else for(const dx of [-18,18]){
          extrudeX(x+dx,11,[[h+12,84],[h+13,91],[h+18,84],[h+17,78],[h+13,54],[h+12,57]],1);
          extrudeX(x+dx,8,[[h+17.5,84],[h+18.6,84],[h+16.6,76],[h+15.1,76]],8);
        }
      }
    });
    if(row.variant==='main'){
      // Continuous curved corners and a dark separation line under the scale pan.
      function trayRing(y,w,d,r){
        const ring=[];
        for(let corner=0;corner<4;corner++){
          const cx=380+(corner<2?1:-1)*(w/2-r),cz=(corner===0||corner===3?1:-1)*(d/2-r);
          for(let i=0;i<=4;i++){
            const a=Math.PI/2*(1-corner-i/4);
            ring.push([cx+r*Math.cos(a),y,cz+r*Math.sin(a)]);
          }
        }
        return ring;
      }
      const bands=[[1047,202,181,8,1],[1049,207,186,9,1],[1062,207,186,9,0],
        [1063,204,184,9,3],[1065,204,184,9,3],[1066,210,188,10,8],[1070,210,188,10,2],[1071,208,186,9,2]];
      let lower;
      for(const [y,w,d,r,mat] of bands){
        const ring=trayRing(y,w,d,r);
        if(lower)for(let i=0;i<ring.length;i++){
          const j=(i+1)%ring.length;face(mat,[lower[i],lower[j],ring[j],ring[i]]);
        }else face(mat,[...ring].reverse());
        lower=ring;
      }
      face(2,lower);
      cylinder([458,1056,94],3.2,5.9,3,'z');
      chamfered([380,1049,98],[16,21,19],2,1);
      chamfered([380,1017,108],[136,82,16],4,8);
      chamfered([380,1017,116.3],[121,69,1.2],.4,3);
      box([380,1017,117],[112,60,.24],5);
      // Illustrative status card and navigation on the weighing-station screen.
      box([333,1017,117.3],[12,56,.3],1);
      for(let i=0;i<5;i++)cylinder([333,1037-i*10,117.55],.24,1.5,i?9:6,'z');
      box([385,1017,117.3],[53,52,.3],8);
      box([385,1037,117.55],[45,5,.2],6);
      for(let i=0;i<5;i++){
        box([373,1028-i*6,117.55],[16,1.4,.2],9);
        box([395,1028-i*6,117.55],[i===0?14:9,1.4,.2],4);
      }
      box([385,996,117.55],[43,3,.2],6);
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
