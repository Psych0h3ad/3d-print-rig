// Independent exterior references from BIQU's public product dimensions and photos.
const sourceURL = 'https://biqu.equipment/products/biqu-bqdry-duo-solo';
export const BQDRY_MODELS = Object.freeze([
  ['solo', 'Solo', 135.35, 255.95, 325.5, 78, 62],
  ['duo', 'Duo', 250.93, 260.24, 331.8, 81, 40],
].flatMap(([variant, name, width, depth, height, base, inletHeight]) =>
  ['assembled','container','base'].map(component => Object.freeze({
    id:`biqu-bqdry-${variant}${component==='assembled'?'':`-${component}`}`,
    label:`BIQU BQDry ${name}`, variant, component, width, depth, height, base, inletHeight,
    category:'filament-dryer', available:true, sourceURL,
    dimensionsMm:Object.freeze({
      width:component==='container'?width-(variant==='solo'?10:7):width,
      depth:component==='container'?depth-(variant==='solo'?3:4):depth,
      height:component==='base'?base+inletHeight:component==='container'?height-base:height,
    }),
  }))));
export const getBqDry = id => BQDRY_MODELS.find(row=>row.id===id);

// Small single-stroke lettering on planar and sloped dryer faces.
// Emit quads in the local print plane so the two mesh builders can batch them.
export function dryerLettering(word,h,emit){
  const font={
    A:'000718586760 0363',B:'00084867655404 5463615000',C:'681807011060',
    D:'00084867614000',E:'68080060 0454',F:'000868 0454',G:'6818070110606333',
    H:'0008 0464 6068',I:'3038',L:'080060',M:'0008346860',N:'00086068',
    O:'105061675818070110',P:'00085867655404',Q:'105061675818070110 3260',R:'00085867655404 2460',
    S:'68180705145463615000',T:'0868 3830',U:'080110506168',
    W:'0810355068',Y:'083468 3430',
  };
  const advance=ch=>ch==='I'?3.4:ch===' '?4.5:8.2;
  const unit=h/8;
  let cursor=(2.2-Array.from(word).reduce((w,ch)=>w+advance(ch),0))/2;
  for(const ch of word){
    if(ch!==' ')for(const stroke of font[ch].split(' ')){
      const px=i=>cursor+(ch==='I'?0:+stroke[i]),py=i=>+stroke[i+1]-4;
      for(let i=2;i<stroke.length;i+=2){
        const a=px(i-2),b=py(i-2),c=px(i),d=py(i),l=Math.hypot(c-a,d-b);
        const u=(c-a)*.55/l,v=(d-b)*.55/l;
        emit([[a-u+v,b-v-u],[c+u+v,d+v-u],[c+u-v,d+v+u],[a-u-v,b-v+u]]
          .map(([x,y])=>[unit*x,unit*y]));
      }
    }
    cursor+=advance(ch);
  }
}


const palette = [
  ['heater housing',[.033,.037,.043],.15,.62], ['trim and latch',[.018,.022,.027],.1,.52],
  ['smoked cover',[.038,.041,.048],0,.19,.36], ['screen',[.008,.012,.018],.1,.26],
  ['humidity display',[.25,.43,.15],0,.55], ['silver details',[.47,.51,.53],.65,.35],
  ['blue collar',[.026,.183,.43],.2,.37],
  ['molded ribs',[.08,.09,.10],0,.25,.57], ['rubber',[.012,.013,.014],0,.82],
  ['display marks',[.84,.88,.90],0,.58], ['heater indicator',[.85,.39,.035],0,.45],
];
const [housing,trim,cover,screen,humidity,silver,blue,rib,rubber,ink,amber] = palette.keys();

function section(y,width,depth,c,z=0){
  const x=width/2, d=depth/2;
  return [[-x+c,d],[x-c,d],[x,d-c],[x,-d+c],[x-c,-d],[-x+c,-d],[-x,-d+c],[-x,d-c]].map(([x,p])=>[x,y,p+z]);
}

export function createBqDryModel(THREE, row){
  const {width,depth,height,base,inletHeight,component}=row;
  const groups=new Map(), solo=row.variant==='solo', d=depth/2, seam=solo?243:253;
  const originY=component==='container'?base:0;
  const shellWidth=width-(solo?10:7), frontLimit=solo?d-1:d-2;
  const bays=solo?[0]:[-width*.23,width*.23];
  const bores=[...bays.map(x=>({x,z:solo?-5:85,r:25})),{x:0,z:solo?-94:84,r:17}];
  const ductSeat=y=>section(y,27,76,5,-6);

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
    const corner=Math.min(c,w/3,d/3);
    const rings=[section(y-h/2,w,d,corner,z),section(y+h/2,w,d,corner,z)];
    loft(material,rings.map(ring=>ring.map(([px,py,pz])=>[px+x,py,pz])));
  }
  function round(r,axis,center,end,n=24){
    return Array.from({length:n},(_,i)=>{
      const angle=i*(2*Math.PI)/n,u=r*Math.cos(angle),v=r*Math.sin(angle);
      return (axis==='x'?[end,u,v]:axis==='y'?[v,end,u]:[u,v,end]).map((q,k)=>q+center[k]);
    });
  }
  function cylinder(material,center,r,length,axis='z',n=24){
    loft(material,[-length/2,length/2].map(end=>round(r,axis,center,end,n)));
  }
  function collar(material,center,r,bore,length,axis='y'){
    const rings=[round(r,axis,center,-length/2),round(r,axis,center,length/2),
      round(bore,axis,center,length/2),round(bore,axis,center,-length/2)];
    loft(material,[...rings,rings[0]],false);
  }
  function flatCap(material,outer,holes,up){
    const points=ring=>ring.map(([x,,z])=>new THREE.Vector2(x,z));
    const vertices=[...outer,...holes.flat()];
    for(const tri of THREE.ShapeUtils.triangulateShape(points(outer),holes.map(points))){
      const [a,b,c]=tri.map(i=>vertices[i]);
      const ny=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);
      face(material,ny*up>0?[a,b,c]:[a,c,b]);
    }
  }
  function plate(material,lower,upper,holes){
    const rings=y=>[...holes.map(({x,z,r})=>round(r,'y',[x,y,z],0).reverse()),
      ...(solo?[]:[ductSeat(y).reverse()])];
    const low=rings(lower[0][1]),high=rings(upper[0][1]);
    loft(material,[lower,upper],false);
    low.forEach((ring,i)=>loft(material,[ring,high[i]],false));
    flatCap(material,lower,low,-1);
    flatCap(material,upper,high,1);
  }
  function panel(material,x0,x1,low,high,z,offset,bevel=0){
    const outline=bevel?[[x0+bevel,low],[x1-bevel,low],[x1,low+bevel],[x1,high-bevel],
      [x1-bevel,high],[x0+bevel,high],[x0,high-bevel],[x0,low+bevel]]:[[x0,low],[x1,low],[x1,high],[x0,high]];
    face(material,outline.map(([x,y])=>[x,y,z(y)+offset]));
  }
  function label(text,x,y,h,front,offset,material=ink){
    dryerLettering(text,h,quad=>face(material,quad.map(([u,v])=>[x+u,y+v,front(y+v)+offset])));
  }
  function digits(material,text,x,y,size,front,offset){
    const segments=[[1,7,13,14],[6,7,7,13],[6,7,1,7],[1,7,0,1],[0,1,1,7],[0,1,7,13],[1,7,7,8]];
    const order={0:'012345',1:'12',2:'01643',3:'01623',4:'5612',5:'05623',6:'056234',7:'012',8:'0123456',9:'012356'};
    for(const digit of text){
      if(digit===':'){
        for(const vertical of [4,9])panel(material,x,x+size,y+vertical*size,y+(vertical+1)*size,front,offset);
        x+=3*size;continue;
      }
      for(const index of order[digit]){
        const [left,right,low,high]=segments[index];
        panel(material,x+left*size,x+right*size,y+low*size,y+high*size,front,offset);
      }
      x+=9*size;
    }
  }
  const tray=y=>section(y,width-12,depth-14,13,-2);
  const caseFront=y=>d-9.5*(y-9)/(base-13);
  const side=y=>width/2-5.5*(y-9)/(base-13);
  if(component!=='container'){
    for(const x of [-width*.33,width*.33])for(const z of [-depth*.34,depth*.34])box(rubber,x,2.5,z,20,5,24,4);
    loft(trim,[section(4,width-21,depth-18,9),section(8,width-4,depth-4,12)]);
    loft(housing,[section(7,width-4,depth-4,14),section(9,width,depth,19),
      section(base-4,width-11,depth-15,17,-2),tray(base-2)]);
    loft(trim,[tray(base-2),tray(base)],false);
    face(housing,tray(base));
    const w=width*(solo?.70:.69)/2, inset=solo?4:7;
    face(trim,[[-w+inset,13],[w-inset,13],[w,base-8],[-w,base-8]]
      .map(([x,y])=>[x,y,caseFront(y)+.1]));
    const panelWidth=y=>w-inset+inset*(y-13)/(base-21);
    face(screen,[[-panelWidth(15)+1.5,15],[panelWidth(15)-1.5,15],
      [panelWidth(base-10)-1.5,base-10],[-panelWidth(base-10)+1.5,base-10]]
      .map(([x,y])=>[x,y,caseFront(y)+.25]));
    const temp=solo?9:7,digitY=solo?base-40:base-47;
    digits(ink,'60',temp,digitY,solo?1.40:1.59,caseFront,.36);
    const readoutX=solo?-w+7:-w+34;
    digits(ink,'02:30',readoutX,digitY+1,solo?.76:1.01,caseFront,.36);
    digits(ink,'55',readoutX,digitY-10,.61,caseFront,.36);
    label('PLA',readoutX+8,base-17,5,caseFront,.44);
    label('C',temp+(solo?27:31),digitY+19,3.6,caseFront,.44);
    panel(ink,temp+23,temp+24,digitY+20,digitY+21,caseFront,.44);
    const keys=solo?[-31,-11,11,31].map(x=>[x,20]):[-w+18,w-18].flatMap(x=>[24,base-30].map(y=>[x,y]));
    for(const [i,[x,y]] of keys.entries()){
      panel(ink,x-5,x+5,y-4,y+5,caseFront,.34,1.8);
      panel(screen,x-4,x+4,y-3,y+4,caseFront,.36,1.3);
      if(i===0){
        for(const a of [-2,0,2])panel(ink,x-2.2,x+2.2,y+a,y+a+.64,caseFront,.41);
        continue;
      }
      if(i===3){
        face(ink,[[-2,-1.7],[.6,.4],[-2,2.5]].map(([a,b])=>[x+a,y+b,caseFront(y+b)+.41]));
        panel(ink,x+1.1,x+1.9,y-1.7,y+2.5,caseFront,.41);
        continue;
      }
      const tip=i%2?y+1.8:y-1.5,foot=i%2?y-1.5:y+1.8;
      const mark=[[-2,foot],[2,foot],[0,tip]].map(([a,b])=>[x+a,b,caseFront(b)+.40]);
      face(ink,i%2?mark:mark.reverse());
    }
    for(let i=0;i<3;i++)panel(i?ink:amber,temp+i*5,temp+i*5+3.7,digitY-6,digitY-4+i,caseFront,.38);
    for(const sign of [-1,1]){
      const x=y=>sign*(side(y)+.15);
      // A shallow inset face and staggered printed bars on the sloping skirt.
      const graphic=(mat,yz,offset)=>face(mat,(sign>0?yz:[...yz].reverse())
        .map(([y,z])=>[x(y)+sign*offset,y,z]));
      graphic(trim,[[18,86],[51,-97],[61,-96],[26,87]],.08);
      graphic(ink,[[22,79],[53,-62],[56,-65]],.22);
      for(let i=0;i<3;i++){
        const z=-69-i*7,y=54+i*1.4;
        graphic(ink,[[y,z],[y+1.2,z-4.5],[y+4,z-7],[y+2.8,z-2.5]],.22);
      }
      for(let j=0;j<5;j++)box(trim,x(25+j*2.4),25+j*2.4,-88,.45,.8,17,.12);
    }
    for(const {x,z,r} of bores.slice(0,-1)){
      if(!solo){
        const rim=round(r-2,'y',[x,base+10,z],0);
        const lip=ring=>ring.map(([px,y,pz])=>[px,y+.5+8*Math.max(0,(pz-z)/r)**2,pz]);
        const inside=round(r-5,'y',[x,base+10,z],0);
        loft(trim,[rim,lip(rim),lip(inside),inside],false);
      }
      collar(trim,[x,base+5,z],r-2,r-7,10);
      cylinder(rubber,[x,base+.5,z],r-8,1.0,'y');
      for(let i=-2;i<=2;i++)box(housing,x+5*i,base+5,z,1.5,1,Math.sqrt((r-7)**2-(5*i)**2)*1.65,.35);
    }
    const post=bores.at(-1),postHeight=solo?23:27;
    collar(trim,[post.x,base+postHeight/2,post.z],post.r-3,post.r-8,postHeight);
    collar(housing,[post.x,base+postHeight-3,post.z],post.r-2,post.r-8,6);
    if(solo){
      // The tall molded shield stays on the heater when the container lifts out.
      const inner=shellWidth/2+.45, outer=width/2-.65;
      const profile=[[35,base-22],[-d+11,base-22],[-d+6,base+56],
        [-d+13,base+inletHeight],[-40,base+inletHeight],[-20,base+55],
        [14,base+39],[30,base+22]];
      loft(housing,[inner,outer].map(x=>profile.map(([z,y])=>[x,y,z])));
    }else{
      loft(housing,[section(base,24,73,4,-6),section(base+8,24,72,4,-6),
        section(base+inletHeight-3,20,45,4,-15),section(base+inletHeight,18,40,3,-16)]);
      for(const x of [-88,88]){
        box(trim,x,base+3,-d+3.2,31,6,4,1);
        box(housing,x,base+11,-d+3.2,23,14,4,1);
      }
    }
    const back=y=>-d+5.5*(y-9)/(base-13), socket=width*.22;
    const rearFace=(mat,x0,x1,y0,y1,offset)=>
      face(mat,[[x1,y0],[x0,y0],[x0,y1],[x1,y1]].map(([x,y])=>[socket+x,y,back(y)-offset]));
    rearFace(trim,-19,19,24,43,.2);
    rearFace(screen,-16,1,27,40,.5);
    for(const x of [-12,-5])rearFace(silver,x,x+2,31,34,.75);
    rearFace(housing,5,15,26,41,.5);
    rearFace(ink,9,10,36,39,.72);
  }
  if(component!=='base'){
    const bottom=section(base,shellWidth-12,depth-16,15,1);
    plate(trim,bottom,section(base+5,shellWidth-11,depth-15,15,1),bores);
    if(component==='container')for(const {x,z,r} of bores){
      // Detached shutters cover the intake openings with the original rim visible.
      collar(rubber,[x,base+2,z],r-.30,r-2.4,3);
      cylinder(trim,[x,base+2,z],r-2.6,2,'y');
    }
    if(!solo&&component==='container')box(trim,0,base+2,-6,25,2,74,4);
    const wall=(y,t)=>section(y,shellWidth-11+9*t,depth-15+6*t,15+3*t,1-2*t);
    loft(cover,[wall(base+5,0),wall(seam-3,1)],false);
    const gasket=y=>section(y,shellWidth,depth-7,17,-1);
    loft(rubber,[gasket(seam-3),gasket(seam+1.2)],false);
    loft(trim,[gasket(seam+1.2),section(seam+2,shellWidth-2,depth-9,17,-1)],false);
    for(const sign of [-1,1]){
      const sideWindow=(mat,zy,offset)=>{
        const area=zy.reduce((sum,[z,y],i)=>{
          const [nz,ny]=zy[(i+1)%zy.length];return sum+y*nz-z*ny;
        },0);
        face(mat,(area*sign>0?zy:[...zy].reverse()).map(([z,y])=>[
          sign*((shellWidth-11+9*(y-base-5)/(seam-base-8))/2+offset),y,z]));
      };
      const lowY=base+8, highY=seam-10;
      for(const z of [-82,82])sideWindow(rib,[[z,lowY],[z,highY],[z+2,highY],[z+4,lowY]],.24);
      sideWindow(rib,[[-54,lowY+2],[-49,lowY+8],[40,lowY+8],[48,lowY+2]],.25);
      const y=highY-21;
      sideWindow(ink,[[-67,y],[-71,y+15],[-68,y+15],[-62,y+2]],.42);
      sideWindow(ink,[[-65,y],[-64,y+1.8],[50,y+1.8],[50,y]],.43);
      for(let i=0;i<4;i++){
        const z=51-i*5;
        sideWindow(blue,[[z-3,y-14],[z-6,y-7],[z-3,y-7],[z,y-14]],.45);
      }
      for(const [word,h,cy,material] of [['FILAMENT',7,y+9,ink],['DRYER',5,y-5,ink],['BQ',14,y-19,blue]]){
        dryerLettering(word,h,quad=>sideWindow(material,quad.map(([u,v])=>[sign*(3-u),cy+v]),.5));
      }
      for(const z of [-73,-42,42,73]){
        const low=sign*(shellWidth/2-7),high=sign*(shellWidth/2-2.6);
        const ribFace=[[low,base+12,z-.75],[high,seam-8,z-.75],[high,seam-8,z+.75],[low,base+12,z+.75]];
        face(rib,sign>0?ribFace:[...ribFace].reverse());
      }
      for(const z of [-72,68]){
        box(trim,sign*(shellWidth/2-8),base+13,z,8,16,24,1.3);
        cylinder(rubber,[sign*(shellWidth/2-8),base+21,z],7.1,4,'x');
      }
    }
    const span=solo?width-32:width*.39;
    for(const x of bays)for(const z of [-66,64]){
      cylinder(silver,[x,base+22,z],5,span,'x');
      for(const sign of [-1,1]){
        const end=x+sign*(span/2-6);
        cylinder(trim,[end,base+22,z],7,8,'x');
        collar(rubber,[end,base+22,z],7.5,6.8,5,'x');
      }
    }
    const crown=height-5, shoulderY=seam+(solo?29:26);
    const lowRing=section(seam+2,shellWidth-2,depth-9,17,-1);
    const upperRing=section(shoulderY,shellWidth-(solo?9:13),depth-26,16,-4);
    const roof=section(crown,shellWidth-(solo?26:43),depth-45,13,-8);
    loft(cover,[lowRing,upperRing,roof],false);
    // The fittings sit down inside pockets in the lid molding.
    const mouths=[];
    for(const x of solo?[0]:[-width*.29,width*.29])for(const z of solo?[-73,0,67]:[-5]){
      const length=solo?27:174;
      const ring=(y,w,d)=>section(y,w,d,4,z).map(([px,py,pz])=>[px+x,py,pz]);
      const mouth=ring(crown,solo?25:27,length), floor=ring(crown-5,solo?20:22,length-6);
      mouths.push(mouth);
      loft(rib,[mouth,floor],false);
      face(trim,floor);
    }
    flatCap(cover,roof,mouths,1);
    loft(rib,[section(crown-2,shellWidth-(solo?24:42),depth-44,13,-8),roof],false);
    const latchW=solo?29:47;
    const latchPlane=y=>frontLimit-(solo?1.95:1.85)-(y-seam)*1.35/23;
    const latch=at=>[[-latchW+12,seam-23],[latchW-12,seam-23],[latchW,seam-13],
      [latchW,seam+12],[-latchW,seam+12],[-latchW,seam-13]].map(([x,y])=>[x,y,latchPlane(y)+at]);
    loft(trim,[latch(-2.4),latch(.6)]);
    label('BQ',0,seam-4,8,latchPlane,.86);
    for(const x of [-6,-2,2,6])panel(silver,x-1,x+1,seam-12,seam-10.8,latchPlane,.86);
    for(const sign of [-1,1]){
      const x=sign*(latchW-3), y=seam+9;
      cylinder(trim,[x,y,latchPlane(y)-1.2],3.1,6,'x');
      cylinder(silver,[x+sign*3.2,y,latchPlane(y)-1.2],1.6,.5,'x');
    }
    cylinder(rubber,[0,seam+10,latchPlane(seam+10)+.5],2,latchW*1.66,'x');
    panel(silver,-latchW*.53,latchW*.53,seam+8,seam+10,latchPlane,2.40);
    for(const x of bays){
      box(trim,x,seam-1,-d+11,28,13,8,2);
      cylinder(rubber,[x,seam+2,-d+8],4.8,23,'x');
    }
    const windowY=seam+(solo?20:57);
    const lidFront=y=>y<=shoulderY?d-5.5-(y-seam-2)*11.5/(shoulderY-seam-2):d-17-(y-shoulderY)*13.5/(crown-shoulderY);
    // Keep the readout and material tags seated on the actual sloping facets.
    function bezel(cx,cy,w,h,corner){
      const ring=(rise,inset)=>{
        const a=w/2-inset,b=h/2-inset,r=corner-inset*.5;
        return [[-a+r,-b],[a-r,-b],[a,-b+r],[a,b-r],[a-r,b],[-a+r,b],[-a,b-r],[-a,-b+r]]
          .map(([u,v])=>[cx+u,cy+v,lidFront(cy+v)+rise]);
      };
      loft(trim,[ring(0,0),ring(1.6,0),ring(2.3,.8)]);
    }
    bezel(0,windowY,52,17,2.7);
    panel(humidity,-20,20,windowY-6,windowY+6,lidFront,2.46,1.4);
    digits(screen,'44',-15,windowY-5,.74,lidFront,2.63);
    for(const [x,y] of [[7,2],[13,-2]])panel(screen,x-1,x+1,windowY+y-1,windowY+y+1,lidFront,2.65,.4);
    face(screen,[[7,-4],[8,-4],[13,4],[12,4]].map(([x,y])=>[x,windowY+y,lidFront(windowY+y)+2.65]));
    for(const x of solo?[0]:[-width*.27,width*.27]){
      const y=solo?seam+51:seam+54;
      bezel(x,y,30,28,4.8);
      panel(silver,x-12,x+12,y-10,y-1,lidFront,2.49,2.4);
      label('PLA',x,y+7,5,lidFront,2.5);
    }
    for(const x of solo?[0]:[-width*.29,width*.29])for(const z of solo?[-depth*.29]:[-depth*.29,depth*.25]){
      collar(trim,[x,height-7,z],7.4,3,6);
      collar(blue,[x,height-3.8,z],5.1,3,2.4);
      collar(rubber,[x,height-1.4,z],4.4,2.7,2.8);
    }
    if(solo){
      const y=base+27;
      for(const direction of [-1,1]){
        const x=direction>0?-width*.17:0, z=direction>0?d-1:-d+2;
        collar(trim,[x,y,z-6*direction],11,4,10,'z');
        collar(blue,[x,y,z-2*direction],6.2,3,4,'z');
        collar(rubber,[x,y-5.5,z-3.8*direction],8.4,5.6,2.4,'z');
      }
    }else for(const x of bays){
      collar(rubber,[x+6,base+17,-d+6],9.5,6.8,2.4,'z');
      collar(trim,[x,base+20,-d+7],9,3.3,8,'z');
      collar(blue,[x,base+20,-d+3.6],5.5,3,3,'z');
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
      roughness,opacity,transparent:opacity<1,depthWrite:opacity===1,
      ...(opacity<1?{side:THREE.DoubleSide}:{}),
      ...(i===ink||i===humidity||i===amber?{emissive:new THREE.Color().setRGB(...rgb),emissiveIntensity:.22}:{})});
    const node=new THREE.Mesh(geometry,material);
    node.name=name;node.castShadow=opacity===1;node.receiveShadow=true;root.add(node);
  }
  return root;
}
