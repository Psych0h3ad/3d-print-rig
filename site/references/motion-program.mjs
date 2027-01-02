// Interpreter for the viewer only. Coordinates are the values displayed in the three axis controls.
export const maxCodeBytes = 32768
const vector = v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite)
const small = v => vector(v) && v.every(x => Math.abs(x) < 100)
const byteLength = text => new TextEncoder().encode(text).length
const fail = (reason,line) => {throw Object.assign(new Error(reason),{line})}
const mix = (from,to,t) => t === 1 ? to.slice() : from.map((x,i) => x + (to[i]-x)*t)

export function example(spec) {
  const moves = spec.links
    ? ['X0 Y0 Z25','X-25 Y-10','X18 Y20','X0 Y0 Z65']
    : spec.roller
    ? ['X0 Y0 A0','X-5 Y12','A75','X0 Y0 A0']
    : ['X0 Y0 Z0','X35 Y40','X-32 Y40 Z18','X0 Y0 Z0']
  return 'G21\nG90\nG1 '+moves.join('\nG1 ')+' F1800'
}

// Strict subset. Unsupported machine instructions and ambiguous multi-command lines reject the whole input.
export function compile(text, spec, start, check) {
  if (typeof text !== 'string' || byteLength(text) > maxCodeBytes) fail('limit')
  const axes = spec.roller ? 'XYA' : 'XYZ'
  const segments = []
  let relative = false, feed = 1800, from = start.slice(), time = 0, samples = 0
  for (const [i,raw] of text.split(/\r\n?|\n/).entries()) {
    const line = i+1
    const source = raw.split(';',1)[0].trim().toUpperCase()
    if (!source) continue
    if (/^G(?:90|91|21)$/.test(source)) {
      if (source !== 'G21') relative = source === 'G91'
      continue
    }
    const prefix = source.match(/^G0?[01](?=\s|[A-Z])/)
    if (!prefix) fail('syntax',line)
    const words = /([A-Z])([+-]?(?:\d+(?:\.\d*)?|\.\d+))\s*/y
    const used = new Set()
    const to = from.slice()
    let cursor = prefix[0].length
    while (source[cursor] === ' ' || source[cursor] === '\t') cursor++
    while (cursor < source.length) {
      words.lastIndex = cursor
      const word = words.exec(source)
      if (!word || used.has(word[1])) fail('syntax',line)
      const axis = word[1], value = Number(word[2])
      if (!Number.isFinite(value)) fail('syntax',line)
      used.add(axis)
      cursor = words.lastIndex
      if (axis === 'F') {
        if (value <= 0 || value > 1e6) fail('range',line)
        feed = value
        continue
      }
      const j = axes.indexOf(axis)
      if (j === -1) fail('syntax',line)
      to[j] = relative ? from[j]+value : value-(spec.home?.[j] ?? 0)
      const [min,max] = spec.limits[j]
      // Permit only roundoff at a closed endpoint when accumulating relative commands.
      if (to[j] < min-1e-10 || to[j] > max+1e-10) fail('range',line)
      to[j] = Math.min(max,Math.max(min,to[j]))
    }
    if (!used.size) fail('syntax',line)
    if (used.size === 1 && used.has('F')) continue
    const change = to.map((x,j) => x-from[j])
    const distance = spec.roller ? Math.hypot(...change.slice(0,2)) || Math.abs(change[2]) : Math.hypot(...change)
    // Sample the coupled tower limits along each line. The animation rechecks the actual poses.
    const count = spec.links ? Math.max(1,Math.ceil(distance)) : 1
    samples += count
    if (samples > 4096 || segments.length >= 512) fail('limit',line)
    try {
      for (let n=1;n<=count;n++) check(mix(from,to,n/count))
    } catch {fail('range',line)}
    const duration = distance*60000/feed
    if (time+duration > 3600000) fail('limit',line)
    if (duration > 0) segments.push({from,to,begin:time,end:time+duration,line})
    from = to
    time += duration
  }
  if (!segments.length) fail('syntax')
  return {segments,duration:time}
}

export function atTime(program,elapsed) {
  const t = Math.max(0,Math.min(elapsed,program.duration))
  const s = program.segments.find(step=>t<=step.end) || program.segments.at(-1)
  return {coords:mix(s.from,s.to,(t-s.begin)/(s.end-s.begin)),line:s.line,done:t>=program.duration}
}

export function readPose(text, key, model, plan, check, hasPart) {
  if (typeof text !== 'string' || byteLength(text)>262144) fail('invalid')
  let value
  try {value=JSON.parse(text)} catch {fail('invalid')}
  if (value?.format!=='3d-print-rig.motion.v1') fail('invalid')
  if (value.key!==key || value.model!==model || value.plan!==plan) fail('wrong')
  const {coords,aligned,eye,target,part,code,view}=value
  if (!vector(coords) || typeof aligned!=='boolean' || !small(eye) || !small(target)
      || !['iso','front','side','top','fit',''].includes(view)
      || !(part===null || (Number.isSafeInteger(part) && part>=0 && hasPart(part)))
      || typeof code!=='string' || byteLength(code)>maxCodeBytes) fail('invalid')
  const d=Math.hypot(...eye.map((x,i)=>x-target[i]))
  if (d<.028-1e-9 || d>6+1e-9) fail('invalid')
  try {check(coords,aligned)} catch {fail('invalid')}
  return {coords,aligned,eye,target,part,code,view}
}
