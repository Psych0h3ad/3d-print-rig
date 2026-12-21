// Screen-space plan annotations; lengths always come from the saved mm outline.
// Shared by the editable preview and flat PNG export. No printer CAD is loaded.
const finitePoint = p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite);
const area = p => p.reduce((n, a, i) => { const b = p[(i + 1) % p.length]; return n + a[0] * b[1] - b[0] * a[1]; }, 0);

export function planMeasurementMarks({polygonMm, selectedPolygonMm, project, width, height, pixelScale = 1}) {
  if (!Number.isFinite(width + height) || width <= 0 || height <= 0 || typeof project !== 'function') return [];
  const ui = Number.isFinite(pixelScale) ? Math.max(1, Math.min(8, pixelScale)) : 1;
  const marks = [];
  function edges(points, kind, offset, limit = points?.length) {
    if (!Array.isArray(points) || points.length < 3 || !points.every(finitePoint)) return;
    const projected = points.map(p => project(...p));
    if (!projected.every(finitePoint)) return;
    const sign = area(projected) >= 0 ? 1 : -1;
    for (let i = 0; i < limit; i++) {
      const j = (i + 1) % points.length, a = projected[i], b = projected[j];
      const dx = b[0] - a[0], dy = b[1] - a[1], pixels = Math.hypot(dx, dy);
      if (pixels < 76 * ui) continue;
      const n = [sign * dy / pixels, -sign * dx / pixels];
      const middle = a.map((v, k) => (v + b[k]) / 2);
      let distance = offset;
      for (const [k, size, padding] of [[0, width, 20 * ui], [1, height, 14 * ui]]) {
        if (n[k] > 0) distance = Math.min(distance, (size - padding - middle[k]) / n[k]);
        if (n[k] < 0) distance = Math.min(distance, (padding - middle[k]) / n[k]);
      }
      // Small GPU-limited PNGs may have less than a text-height of outside
      // margin. Place that annotation inside the outline instead of losing it.
      if (distance < 4 * ui) distance = -18 * ui;
      const start = a.map((v, k) => v + n[k] * distance), end = b.map((v, k) => v + n[k] * distance);
      const label = start.map((v, k) => (v + end[k]) / 2);
      if (label[0] < 20 * ui || label[0] > width - 20 * ui || label[1] < 14 * ui || label[1] > height - 14 * ui) continue;
      marks.push({kind, start, end, label, tick: n, lengthMm: Math.hypot(points[j][0] - points[i][0], points[j][1] - points[i][1])});
    }
  }
  edges(polygonMm, 'room', 25 * ui);
  // Two adjacent dimensions suffice for a rectangular furniture/printer envelope.
  if (selectedPolygonMm?.length === 4) edges(selectedPolygonMm, 'selected', 17 * ui, 2);
  const a = project(0, 0), b = project(1000, 0);
  if (finitePoint(a) && finitePoint(b)) {
    const pixelsPerMm = Math.hypot(b[0] - a[0], b[1] - a[1]) / 1000;
    if (Number.isFinite(pixelsPerMm) && pixelsPerMm > 0 && width >= 180 * ui && height >= 90 * ui) {
      const desired = 110 * ui / pixelsPerMm, base = 10 ** Math.floor(Math.log10(desired));
      const lengthMm = [1, 2, 5, 10].map(n => n * base).filter(n => n <= desired).at(-1);
      const start = [24 * ui, height - 24 * ui], end = [24 * ui + lengthMm * pixelsPerMm, height - 24 * ui];
      if (Number.isFinite(lengthMm) && lengthMm > 0) marks.push({kind: 'scale', start, end, tick: [0, 1], label: [(start[0] + end[0]) / 2, height - 38 * ui], lengthMm});
    }
  }
  return marks;
}

export function drawPlanMeasurements(ctx, options) {
  const marks = planMeasurementMarks(options), format = options.formatLength || (n => `${Math.round(n * 10) / 10} mm`);
  const ui = Number.isFinite(options.pixelScale) ? Math.max(1, Math.min(8, options.pixelScale)) : 1;
  ctx.save();
  ctx.font = `${12 * ui}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const occupied = options.tools ? [options.tools] : [], captions = [];
  for (const m of marks) {
    const color = m.kind === 'selected' ? '#a44628' : '#415760';
    ctx.strokeStyle = color; ctx.lineWidth = (m.kind === 'scale' ? 2 : 1) * ui;
    ctx.beginPath(); ctx.moveTo(...m.start); ctx.lineTo(...m.end);
    for (const p of [m.start, m.end]) {
      ctx.moveTo(p[0] - m.tick[0] * 4 * ui, p[1] - m.tick[1] * 4 * ui);
      ctx.lineTo(p[0] + m.tick[0] * 4 * ui, p[1] + m.tick[1] * 4 * ui);
    }
    ctx.stroke();
    const text = format(m.lengthMm), tw = ctx.measureText?.(text)?.width ?? text.length * 7 * ui;
    if (tw + 12 * ui > options.width || options.height < 20 * ui) continue;
    const label = [Math.max(tw / 2 + 6 * ui, Math.min(options.width - tw / 2 - 6 * ui, m.label[0])), Math.max(10 * ui, Math.min(options.height - 10 * ui, m.label[1]))];
    occupied.push({x:label[0],y:label[1],w:tw+10*ui,h:18*ui});
    captions.push({label,tw,text,color});
  }
  drawGaps(ctx,options,occupied,format,ui);
  for (const {label,tw,text,color} of captions) {
    ctx.fillStyle = '#f9fbfc'; ctx.fillRect(label[0] - tw / 2 - 5 * ui, label[1] - 9 * ui, tw + 10 * ui, 18 * ui);
    ctx.fillStyle = color; ctx.fillText(text, ...label);
  }
  ctx.restore();
  return marks;
}

// Keep the measured endpoints fixed. Offset a label on short spans or when
// another dimension already occupies its midpoint. Never cover a wall label.
function drawGaps(ctx, options, occupied, format, ui) {
  if (!options.gaps) return;
  const {width,height,project}=options;
  const gaps=Object.entries(options.gaps).sort((a,b)=>a[1].mm-b[1].mm);
  const labels=[];
  const ink='#214bd6';
  for (const [side,gap] of gaps) {
    const axis=gap.axis, cross=1-axis;
    const intersects=(x,y,w,h)=>occupied.some(r=>Math.abs(r.x-x)<(w+r.w)/2+3*ui && Math.abs(r.y-y)<(h+r.h)/2+3*ui);
    let a,b,mid;
    // Only slide the witness along a constant-distance pair of parallel edges.
    // A unique corner minimum must keep its original endpoints.
    const positions=gap.span ? [.5,.28,.72,.1,.9] : [.5];
    for(const k of positions){
      const p=gap.from.slice(), q=gap.to.slice();
      if(gap.span) p[cross]=q[cross]=gap.span[0]+(gap.span[1]-gap.span[0])*k;
      const start=project(...p), end=project(...q);
      if(!finitePoint(start)||!finitePoint(end)||start.some((n,i)=>n<0||n>(i?height:width))) continue;
      const center=start.map((n,i)=>(n+end[i])/2);
      if(!a){a=start;b=end;mid=center;}
      if(intersects(...center,Math.abs(start[0]-end[0])+8*ui,Math.abs(start[1]-end[1])+8*ui))continue;
      a=start;b=end;mid=center;break;
    }
    if(!a) continue;
    const text=format(gap.mm), w=(ctx.measureText?.(text)?.width??text.length*7*ui)+12*ui, h=20*ui;
    const short=Math.abs(b[axis]-a[axis])<(axis?h:w)+10*ui;
    const distances=short ? [1,-1,2,-2] : [0,1,-1,2,-2];
    // Long spans can place the caption closer to either endpoint when
    // the floating controls cover the middle, even in a narrow viewport.
    const positionsAlong = [mid[axis]];
    if(!short){
      const step = Math.sign(b[axis]-a[axis])*((axis?h:w)/2+4*ui);
      positionsAlong.push(a[axis]+step,b[axis]-step);
    }
    place: for(const coordinate of positionsAlong) for(const k of distances){
      const center=mid.slice();
      center[axis]=coordinate;
      center[cross]+=k*((axis?w:h)/2+7*ui);
      const [x,y]=center, left=x-w/2, top=y-h/2;
      if (left<2*ui||left+w>width-2*ui||top<2*ui||top+h>height-2*ui) continue;
      if(intersects(x,y,w,h)) continue;
      occupied.push({x,y,w,h});
      labels.push({left,top,w,h,text,x,y});
      options.onGapLabel?.({side,left,top,w,h});
      if(k) {
        ctx.beginPath();ctx.moveTo(...(axis?[mid[0],y]:[x,mid[1]]));ctx.lineTo(x,y);
        ctx.lineWidth=ui;ctx.strokeStyle=ink;ctx.stroke();
      }
      break place;
    }
    ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);
    for(const p of [a,b]){
      const tick=p.slice();tick[cross]-=4*ui;ctx.moveTo(...tick);
      tick[cross]+=8*ui;ctx.lineTo(...tick);
    }
    ctx.strokeStyle='#fff';ctx.lineWidth=3*ui;ctx.stroke();
    ctx.strokeStyle=ink;ctx.lineWidth=1.4*ui;ctx.stroke();
  }
  for(const {left,top,w,h,text,x,y} of labels){
    ctx.fillStyle=ink;
    if(ctx.roundRect&&ctx.fill){ctx.beginPath();ctx.roundRect(left,top,w,h,5*ui);ctx.fill();}
    else ctx.fillRect(left,top,w,h);
    ctx.fillStyle='#fff';ctx.fillText(text,x,y);
  }
}
