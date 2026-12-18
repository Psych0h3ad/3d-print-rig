// Layout planning symbols only. No source models, hardware or I/O belong here.
import {indexShell} from './layout-model-parts.mjs?v=74993db94ac412264eb6';
const MAX_PARTS = 128;
const MAX_TRIANGLES = 2500;
const MAX_GEOMETRIES = 192; // Two stable arrays for each of the current 72 rows, plus headroom.
const MAX_BYTES = 16 * 1024 * 1024;
const fail = message => Object.assign(new Error(`Printer preview mesh: ${message}`), {
  code: 'LAYOUT_PRINTER_PREVIEW_MESH'
});
const bytesOf = geometry => Object.values(geometry.attributes).reduce((n, a) => n + a.array.byteLength, 0)
  + (geometry.index?.array.byteLength ?? 0);

// Normalized face coordinates travel with the merged boxes. The markings
// remain visual cues: no new pick targets, textures, geometry or model loads.
function surfaceCode(role, size, nx, ny, nz) {
  const [x,y,z]=size;
  if(role==='window')return 12;
  if(role==='control')return nz>0?13:0;
  if(role==='hinge')return nz>0?14:0;
  if(role==='loom'||role==='feed')return 0;
  if(role==='sb'||role==='mini')return nz>.999?(role==='mini'?8:7):0;
  if(role==='duct')return 0;
  if(role==='sheet')return ny>.999?10:0;
  if(role==='grille')return ny===0&&(nx?z:x)>y*1.4?9:0;
  if(role==='side-fan')return (nx?x:z)<.01?11:0;

  if(role==='bracket'||role==='rail')return 0;
  if(role==='bed'||role==='bed-cue')return ny>0?2:0;
  if(role==='head'||role==='head-cue')return nz>0&&x>.025&&y>.025?3:0;
  if(role==='display')return nz>0?4:0;
  if(role==='motor')return ny===0?5:0;
  if(role==='base'||role==='base-cue')return ny===0&&(nx?z:x)>y*1.5?6:0;
  if(role==='panel'||role==='panel-cue'||role==='rear-panel-cue')return 0;
  const a=nx?z:x,b=ny?z:y;
  return Math.min(a,b)<.048&&Math.max(a,b)>3*Math.min(a,b)?1:0;
}

function finishMaterial(material){
  material.customProgramCacheKey=()=>'layout-finish-3';
  material.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec4 layoutFace; varying vec4 vFace;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvFace=layoutFace;');
    shader.fragmentShader='varying vec4 vFace;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
      {
        vec2 p=vFace.xy, a=abs(p), fw=max(fwidth(p),vec2(0.0001));
        float k=floor(vFace.z+.5),ratio=vFace.w;
        vec3 c=diffuseColor.rgb;
        float edge=min((1.-a.x)/fw.x,(1.-a.y)/fw.y);
        if(k==1.){
          // Anodized extrusion with a narrow recessed slot.
          float t=ratio>1.?a.y:a.x;
          float aa=min(0.38,ratio>1.?fw.y:fw.x);
          c*=.26+.74*smoothstep(.20-aa,.20+aa,t);
          c+=.035*(1.-smoothstep(.015,.075+aa,abs(t-.30)));
        }else if(k==2.){
          vec2 grid=abs(fract(p*5.+.5)-.5);
          float line=min(grid.x/fw.x,grid.y/fw.y);
          c*=.83+.17*smoothstep(0.,1.9,line);
          c*=1.-.55*smoothstep(.956,.978,max(a.x,a.y));
        }else if(k==3.){
          vec2 q=vec2(p.x,(p.y+.21)/max(.55,ratio));
          float r=length(q),aa=max(.002,fwidth(r));
          float fan=1.-smoothstep(.65-aa,.65+aa,r);
          float blade=sin(7.*atan(q.y,q.x+.0001)+r*5.);
          vec3 hub=mix(vec3(.013),vec3(.062),smoothstep(.1,.21,r));
          vec3 vanes=vec3(.007+.026*smoothstep(-.12,.16,blade));
          c=mix(c,mix(hub,vanes,smoothstep(.21,.24,r)),fan);
          c+=.068*(1.-smoothstep(.01,.035+aa,abs(r-.64)));
          c*=.68+.32*smoothstep(.035,.11,length(a-vec2(.79,.83)));
        }else if(k==4.){
          if(abs(p.x+.21)<.54&&a.y<.61){
            c=vec3(.008,.062,.095);
            if(abs(p.y-.24)<.06||abs(p.y+.25)<.046&&p.x<-.1)c=vec3(.13,.56,.69);
          }
          float dial=length(vec2((p.x-.64)*ratio,p.y));
          c+=vec3(.26)*(1.-smoothstep(.39,.46,dial));
        }else if(k==5.){
          c*=.65+.35*smoothstep(.01,.08,abs(fract(p.y*5.)-.5));
          if(a.y>.71)c+=vec3(.075);
        }else if(k==6.){
          vec2 q=vec2(p.x*ratio,p.y);
          float slit=abs(fract((q.x-q.y*.45)*2.6)-.5);
          if(a.x<.88&&a.y<.69)c*=.22+.78*smoothstep(.20,.32,slit);
        }else if(k==7.||k==8.){
          // Fan recess, radial impeller, hub, side fasteners and upper intake.
          bool mini=k==8.;
          vec2 q=vec2(p.x,(p.y+(mini?.37:.43))/ratio);
          float r=length(q),aa=clamp(fwidth(r),.008,.11);
          float t=atan(q.y,q.x+.0001);
          float ring=mini?.56:.60;
          float blades=smoothstep(-.28,.25,sin(t*7.+r*6.));
          vec3 fan=vec3(.003+.037*blades);
          fan=mix(vec3(.028),fan,smoothstep(.17,.22,r));
          float slot=abs(sin(t*3.+.3))*r;
          float rib=(1.-smoothstep(.014,.03+aa,slot))*smoothstep(.16,.19,r);
          fan=mix(fan,vec3(.045),rib);
          fan+=vec3(.17)*(1.-smoothstep(.004,.02+aa,abs(r-.19)));
          c=mix(fan,c,smoothstep(ring-aa,ring+aa,r));
          c+=.1*(1.-smoothstep(.008,.04+aa,abs(r-ring)));
          vec2 u=vec2(p.x,(p.y-.49)/ratio);
          float d=mini?max(abs(u.x)*1.28,abs(u.y)*1.04):length(u);
          float l=abs(fract((u.x-u.y*.38)*2.8)-.5);
          vec3 grill=vec3(.006+.054*smoothstep(.26,.38,l));
          if(!mini&&max(abs(u.y),dot(abs(u),vec2(.866,.5)))<.32){
            float slash=abs(abs(u.x-u.y*.46)-.097);
            grill=mix(vec3(.022),vec3(.82),1.-smoothstep(.036,.063,slash));
          }
          c=mix(grill,c,smoothstep(.60-aa,.60+aa,d));
          vec2 bolt=vec2(a.x-.687,(abs(p.y+.41)-.172)/ratio);
          c=mix(vec3(.009),c,smoothstep(.053,.088,length(bolt)));
          c+=.28*(1.-smoothstep(.003,.02+aa,abs(length(bolt)-.07)));
        }else if(k==9.){
          vec2 q=vec2(p.x*ratio,p.y)*1.65;
          vec2 stepSize=vec2(1.,1.732);
          vec2 h1=abs(mod(q,stepSize)-.5*stepSize);
          vec2 h2=abs(mod(q+.5*stepSize,stepSize)-.5*stepSize);
          vec2 h=dot(h1,h1)<dot(h2,h2)?h1:h2;
          float hole=max(h.x,dot(h,vec2(.5,.866)));
          if(a.x<.91&&a.y<.78)c=mix(vec3(.002),c+.028,smoothstep(.31,.42,hole));
        }else if(k==11.){
          float d=length(p);
          if(d<.84&&d>.24&&abs(fract(atan(p.y,p.x)*.955)-.5)>.06){
            c=vec3(.01+.025*sin(d*20.));
          }
          if(length(a-vec2(.84))<.09)c=vec3(.1);
        }else if(k==13.){
          vec2 lcd=vec2((p.x+.215)/.55,p.y/.61);
          c*=.78+.22*smoothstep(0.,.11,1.-max(a.x,a.y));
          if(max(abs(lcd.x),abs(lcd.y))<1.){
            c=vec3(.004,.028,.05);
            vec2 gap=abs(lcd);
            if(gap.x<.88&&gap.y<.77){
              if(lcd.y>.39&&fract(lcd.x*3.)<.74)c=vec3(.48,.86,1.);
              if(gap.y<.08)c=lcd.x<.32?vec3(.02,.72,1.):vec3(.043,.14,.23);
              if(lcd.y<-.43&&lcd.x<.06&&fract(lcd.x*4.)<.78)c=vec3(.53,.88,.93);
            }
          }
          float bolt=length((a-vec2(.9,.81))*vec2(ratio,1.));
          if(bolt<.094)c=bolt<.042?vec3(.01):vec3(.38);
        }else if(k==14.){
          float d=length((a-vec2(.6,.6))*vec2(ratio,1.));
          if(d<.19)c=d<.09?vec3(.008):vec3(.28);
          c*=.64+.36*smoothstep(.0,.105,1.-max(a.x,a.y));
        }else if(k==10.){
          float fine=sin(p.x*127.+p.y*83.)*sin(p.y*211.-p.x*150.);
          c*=.93+.07*fine;
          float rim=max(a.x,a.y);
          c*=1.-.65*smoothstep(.958,.978,rim);
          if(rim>.91&&rim<.921)c+=.15;
          if(p.y>.8&&abs(a.x-.72)<.05&&abs(a.x-.72)<(p.y-.8)*.6)c=vec3(.84);
        }
        diffuseColor.rgb=c+vec3(.026)*(1.-smoothstep(0.,1.15,edge));
      }`);
  };
}


/**
 * One renderer owns this cache until shutdown, including across scene resets.
 * Parts arrays AND their descriptors must stay unchanged while cached. Copies
 * and placement ghosts share the same returned geometry; removing a Mesh must
 * not dispose it. No material, opacity or wireframe is baked into the buffers.
 * sizeM is the world-axis bounding size, including for x/z cylinders.
 * Colors accept Three's sRGB strings/hex integers or already-linear Color objects;
 * omitted color uses the Layout default. Optional opacity is metadata only.
 * stats().bytes includes templates and every retained attribute/index buffer.
 */
// Profiles use the existing front/bed envelopes in metres. Unit templates
// are built once, then merged with the same per-machine boxes and glazing.
function contour(THREE,kind){
  const mini=kind==='mini',plate=kind==='sheet',duct=kind==='duct';
  const half=plate?[[47,-50],[50,-47],[50,47],[47,50]]:
    duct?[[33,-50],[48,-41],[50,27],[36,48],[24,50]]:
    mini?[[12,-41],[20,-50],[36,-50],[46,-42],[46,-18],[50,-9],[50,10],[40,18],[40,39],[29,50]]:
    [[13,-39],[22,-50],[34,-50],[40,-46],[48,-27],[48,-13],[39,-2],[39,4],[50,13],[50,31],[45,39],[30,47],[15,50]];
  const outline=half.concat(half.toReversed().map(([x,y])=>[-x,y]));
  if(!plate&&!duct)outline.push([0,-37]);
  const path=new THREE.Shape(outline.map(([x,y])=>new THREE.Vector2(x,y)));
  const g=new THREE.ExtrudeGeometry(path,{depth:plate?2:50,bevelEnabled:!plate,bevelSegments:1,bevelThickness:3,bevelSize:2});
  if(plate)g.rotateX(-Math.PI/2);
  g.center();g.computeBoundingBox();
  const s=g.boundingBox.getSize(new THREE.Vector3());
  g.scale(1/s.x,1/s.y,1/s.z);g.deleteAttribute('uv');g.clearGroups();
  indexShell(THREE,g);
  return g;
}

// The head and rear feed are fixed by the planning pose. Keep the bore
// circular in world units even when the available rise changes by size.
function lead(T,[w,h,d],r){
  const path=[[0,0,0],[.04,.5,.065],[.4,.91,.32],[.9,.68,.76],[1,.39,1]];
  const curve=new T.CatmullRomCurve3(path.map(([x,y,z])=>
    new T.Vector3((x-.5)*(w-2*r),(y-.5)*(h-2*r),(.5-z)*(d-2*r))));
  return new T.TubeGeometry(curve,16,r,6,false).scale(1/w,1/h,1/d);
}
// The lightweight room and Quick PNG share a single glazing pass.
function finishWindows(mat){
  mat.customProgramCacheKey=()=>'layout-window-1';
  mat.onBeforeCompile=s=>{
    s.vertexShader='attribute vec4 layoutFace; varying vec4 pane;\n'+s.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\npane=layoutFace;');
    s.fragmentShader='varying vec4 pane;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      if(floor(pane.z+.5)==12.){
        vec2 uv=pane.xy;
        vec3 eye=normalize(vViewPosition);
        vec3 r=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
        float glint=dot(r,vec3(.78,.29,.44))+uv.x*.17+uv.y*.09;
        float w=1.-smoothstep(.05,.29,abs(glint-.21));
        float line=1.-smoothstep(.005,.014,abs(glint-.32));
        float edge=1.-smoothstep(.968,.995,max(abs(uv.x),abs(uv.y)));
        float grazing=pow(max(0.,1.-abs(dot(eye,normal))),3.);
        float fill=smoothstep(.16,.94,uv.y);
        float strip=1.-smoothstep(.012,.042,abs(glint-.174));
        outgoingLight=.055*outgoingLight+vec3(.73,.88,1.)*(.018+.145*w+.18*line+.13*strip*fill+.31*grazing+.16*(1.-edge));
        diffuseColor.a=.15+.14*w+.25*grazing+.21*(1.-edge);
      }
      #include <opaque_fragment>`);
  };
}

export function createPrinterPreviewMeshCache(THREE, material = null, glass = null) {
  if(glass)finishWindows(glass);
  if(material)finishMaterial(material);
  let lookup = new WeakMap(), disposed = false, bytes = 0, triangles = 0;
  const retained = new Set(), templates = new Map();
  for (const [shape, template] of [
    ['box', new THREE.BoxGeometry(1, 1, 1)],
    ['cylinder', new THREE.CylinderGeometry(.5, .5, 1, 12, 1, false)]
  ]) {
    template.deleteAttribute('uv');
    template.clearGroups();
    templates.set(shape, template);
    bytes += bytesOf(template);
  }

  function describe(part) {
    if (!part || typeof part !== 'object' || Array.isArray(part)) throw fail('invalid part');
    if (part.wireframe !== undefined && part.wireframe !== false) throw fail('wireframe parts must be separate');
    if (part.opacity !== undefined && (!Number.isFinite(part.opacity) || part.opacity < 0 || part.opacity > 1))
      throw fail('invalid opacity metadata');
    const shape = part.shape === undefined ? 'box' : part.shape, axis = part.axis === undefined ? 'y' : part.axis;
    if (shape!=='box' && shape!=='cylinder') throw fail('unsupported shape');
    if (!['x', 'y', 'z'].includes(axis)) throw fail('unsupported axis');
    if (!Array.isArray(part.sizeM) || part.sizeM.length !== 3 || !part.sizeM.every(v => Number.isFinite(v) && v > 0)
      || !Array.isArray(part.centerM) || part.centerM.length !== 3 || !part.centerM.every(Number.isFinite))
      throw fail('invalid sizeM or centerM');
    // Finite doubles alone do not guarantee usable GPU (float32) coordinates.
    for (let i = 0; i < 3; i++) {
      const low = Math.fround(part.centerM[i] - part.sizeM[i] / 2);
      const high = Math.fround(part.centerM[i] + part.sizeM[i] / 2);
      if (!Number.isFinite(low) || !Number.isFinite(high) || !(high > low))
        throw fail('dimensions exceed float32 precision');
    }
    const input = part.color === undefined ? '#465258' : part.color;
    if (!(typeof input === 'string' && input.trim().length > 0 && input.length <= 128)
      && !(Number.isInteger(input) && input >= 0 && input <= 0xffffff) && !input?.isColor)
      throw fail('invalid color');
    // Unknown CSS strings leave the sentinel unchanged instead of silently white.
    const color = new THREE.Color(NaN, NaN, NaN).set(input);
    if (![color.r, color.g, color.b].every(v => Number.isFinite(v) && v >= 0 && v <= 1)) throw fail('invalid color');
    const profile=part.profile;
    if(profile && !['mini','sb','sheet','duct','grille','control','window','hinge','loom','feed'].includes(profile))throw fail('unsupported profile');
    const form=['mini','sb','sheet','duct'].includes(profile)?profile:shape;
    const wire=profile==='loom'||profile==='feed';
    const local=wire?lead(THREE,part.sizeM,profile==='loom'?.003:.0018):null;
    if(!templates.has(form)){
      const g=contour(THREE,form);
      if(bytes+bytesOf(g)>MAX_BYTES){g.dispose();throw fail('retained geometry byte cap exceeded');}
      templates.set(form,g);bytes+=bytesOf(g);
    }
    return {local,role:profile||part.proxyRole,shape:form,axis,size:[...part.sizeM],center:[...part.centerM],color};
  }

  function geometry(parts) {
    if (disposed) throw fail('cache is disposed');
    if (!Array.isArray(parts) || parts.length > MAX_PARTS) throw fail('expected an array of at most 128 parts');
    const existing = lookup.get(parts);
    if (existing) return existing;
    if (retained.size >= MAX_GEOMETRIES) throw fail('geometry entry cap exceeded');
    // Array.from also validates sparse slots, which Array.prototype.map skips.
    const plan = Array.from(parts, describe);
    let vertexCount = 0, indexCount = 0;
    for (const part of plan) {
      const template = part.local??templates.get(part.shape);
      vertexCount += template.attributes.position.count;
      indexCount += template.index.count;
    }
    if (indexCount / 3 > MAX_TRIANGLES) throw fail('2500 triangle cap exceeded');
    // Only face paint coordinates use half floats. Positions, normals and
    // colors retain Float32 precision, and all face IDs are small integers.
    const compact=material&&plan.some(p=>p.role==='control'||p.role==='window');
    const addedBytes = vertexCount * (compact ? 44 : material ? 52 : 36) + indexCount * 2;
    if (bytes + addedBytes > MAX_BYTES) throw fail('retained geometry byte cap exceeded');
    const position = new Float32Array(vertexCount * 3), normal = new Float32Array(vertexCount * 3);
    const color = new Float32Array(vertexCount * 3), index = new Uint16Array(indexCount);
    const face = material ? new Float32Array(vertexCount * 4) : null;
    let vertexOffset = 0, indexOffset = 0;
    for (const part of plan) {
      const template = part.local??templates.get(part.shape), p = template.attributes.position, n = template.attributes.normal;
      const [sx, sy, sz] = part.size, [cx, cy, cz] = part.center;
      for (let i = 0; i < p.count; i++) {
        let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        let nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i);
        // Proper rotations (determinant +1) preserve winding. Scale in world
        // axes afterwards; normals use the inverse scale, never the position scale.
        if (part.shape === 'cylinder' && part.axis === 'x') {
          [x, y] = [-y, x]; [nx, ny] = [-ny, nx];
        } else if (part.shape === 'cylinder' && part.axis === 'z') {
          [y, z] = [-z, y]; [ny, nz] = [-nz, ny];
        }
        if (face && part.shape !== 'cylinder') {
          const j=(vertexOffset+i)*4;
          face[j]=2*(Math.abs(nx)>.99?z:x); face[j+1]=2*(Math.abs(ny)>.99?z:y);
          face[j+2]=surfaceCode(part.role,part.size,nx,ny,nz);
          face[j+3]=(Math.abs(nx)>.99?sz:sx)/(Math.abs(ny)>.99?sz:sy);
        }
        const j = (vertexOffset + i) * 3;
        position[j] = cx + x * sx; position[j + 1] = cy + y * sy; position[j + 2] = cz + z * sz;
        nx /= sx; ny /= sy; nz /= sz;
        const length = Math.hypot(nx, ny, nz);
        normal[j] = nx / length; normal[j + 1] = ny / length; normal[j + 2] = nz / length;
        color[j] = part.color.r; color[j + 1] = part.color.g; color[j + 2] = part.color.b;
      }
      for (const i of template.index.array) index[indexOffset++] = vertexOffset + i;
      part.local?.dispose();
      vertexOffset += p.count;
    }
    if (!position.every(Number.isFinite) || !normal.every(Number.isFinite) || (face && !face.every(Number.isFinite))) throw fail('nonfinite GPU coordinates');
    // Translation/quantization can still collapse cylinder edges despite valid
    // bounding extents. Reject such triangles before retaining any new resource.
    for (let i = 0; i < index.length; i += 3) {
      const a = index[i] * 3, b = index[i + 1] * 3, c = index[i + 2] * 3;
      const ux = position[b] - position[a], uy = position[b + 1] - position[a + 1], uz = position[b + 2] - position[a + 2];
      const vx = position[c] - position[a], vy = position[c + 1] - position[a + 1], vz = position[c + 2] - position[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const facing = nx * (normal[a] + normal[b] + normal[c])
        + ny * (normal[a + 1] + normal[b + 1] + normal[c + 1])
        + nz * (normal[a + 2] + normal[b + 2] + normal[c + 2]);
      if (!(Math.hypot(nx, ny, nz) > 0) || !(facing > 0))
        throw fail('triangle collapsed or reversed at float32 precision');
    }
    const merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.BufferAttribute(position, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
    merged.setAttribute('color', new THREE.BufferAttribute(color, 3));
    if(face)merged.setAttribute('layoutFace',compact?
      new THREE.Float16BufferAttribute(Uint16Array.from(face,THREE.DataUtils.toHalfFloat),4):new THREE.BufferAttribute(face,4));
    merged.setIndex(new THREE.BufferAttribute(index, 1));
    merged.computeBoundingBox();
    if (!vertexCount) { merged.boundingBox.min.set(0, 0, 0); merged.boundingBox.max.set(0, 0, 0); }
    merged.computeBoundingSphere();
    lookup.set(parts, merged); retained.add(merged); bytes += addedBytes; triangles += indexCount / 3;
    return merged;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    for (const entry of retained) entry.dispose();
    for (const template of templates.values()) template.dispose();
    retained.clear(); templates.clear(); lookup = new WeakMap(); bytes = triangles = 0;
  }

  function stats() {
    return {bytes, geometries: retained.size, templates: templates.size, triangles, disposed,
      maxBytes: MAX_BYTES, maxGeometries: MAX_GEOMETRIES, maxTriangles: MAX_TRIANGLES, maxParts: MAX_PARTS};
  }
  return Object.freeze({geometry, dispose, stats});
}
