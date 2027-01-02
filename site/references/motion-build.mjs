// A source group is a set of existing occurrences in the public assembly.
// These are inspection chapters, not manufacturing instructions.
const chapters = {
  m9: ['Profiles', 'Corner Brackets:1', 'Fasteners:1', 'Y Axis MGN9H:1', 'X Axis MGN9H:1',
    'Z Axis MGN9H L (1):1', 'Z Axis MGN9H R (1):1', 'Bed (2):1', 'XY GT2 Belts MGN9H:1'],
  m12: ['Y Axis MGN12H:1', 'X Axis MGN12H:1', 'Z Axis MGN12H L:1', 'Z Axis MGN12H R:1',
    'Bed:1', 'XY GT2 Belts MGN12H:1'],
  delta: ['Bottom_Frame_Assembly <1>', 'Upright_Frame <1>', 'Top_Frame_Assembly <1>',
    'Carriage <4>', 'Carriage <5>', 'Carriage <6>', 'Toolhead_With_Arms <1>',
    'Panels_Assembly <1>', 'Hinge <1>', 'Door_Assembly <1>', 'LIGHT', 'Top_Cover_Assembly <1>', 'Spoolholder_Assembly <1>'],
  baby: ['Frame', 'UnderbedSupport:1', 'ShortBoltRoller:1', 'ShortBoltRoller:2',
    'Belt', 'Drive', 'xyagntry-updated:1', 'mk8extrudermodulaer:1', 'mksgenholderfull:1'],
}
const belt = {
  Frame: ['Front Cross Brace:1', 'leftsideforgears:1', 'rightsideforwormgears (2):1'],
  Belt: ['Peeler:1', 'Beltlocker:1', 'beltpuller:1', 'beltpuller_MIR:1'],
  Drive: ['Spur Gears:1', '28ybj48Motor:1', '608Bearing:1'],
}
function check(ok) {
  if (!ok) throw Error('invalid')
}
export function catalog(key, objects) {
  const ids = new Map()
  const groups = chapters[key].map(name => ({name, parts: []}))
  for (const o of objects) {
    const {description, occurrence: id} = o.userData
    let name = description.split(' > ')[0]
    if (key === 'm9' && /^(2020|2040|4040) .+ Profile:[12]$/.test(name)) name = 'Profiles'
    if (key === 'baby') name = Object.keys(belt).find(k => belt[k].includes(name)) || name
    const group = chapters[key].indexOf(name)
    check(group >= 0 && Number.isSafeInteger(id) && id >= 0 && !ids.has(id))
    ids.set(id, {group, o, original: o.material})
    groups[group].parts.push(id)
  }
  check(groups.every(g => g.parts.length > 0))
  return {groups, ids}
}

export function validateBuild(catalog, value) {
  const {ids, groups} = catalog
  const {group, mode, removed, checked, colors, dim} = value ?? {}
  check(['motion','parts','assembly'].includes(mode) && typeof dim === 'boolean')
  check(Number.isInteger(group) && group >= 0 && group < groups.length)
  function list(values) {
    check(Array.isArray(values) && values.length <= ids.size &&
      values.every(id => ids.has(id)) && new Set(values).size === values.length)
    return values.slice()
  }
  check(Array.isArray(colors) && colors.length <= ids.size && colors.every(pair =>
    Array.isArray(pair) && pair.length === 2 && typeof pair[1] === 'string' && /^#[0-9a-fA-F]{6}$/.test(pair[1])))
  list(colors.map(pair => pair[0]))
  const excluded = list(removed)
  check(excluded.length < ids.size)
  return {group, mode, dim, removed:excluded, checked:list(checked), colors:colors.map(pair => pair.slice())}
}

export function createBuild(key, objects) {
  const source = catalog(key, objects)
  const {groups, ids} = source
  let group = 0, mode = 'motion', dim = true
  let removed = new Set(), checked = new Set(), colors = new Map()
  const past = [], future = []
  const modified = new Map()
  function snapshot() {
    return {group, mode, dim, removed:[...removed], checked:[...checked], colors:[...colors]}
  }
  function set(value) {
    const next = validateBuild(source, value)
    group = next.group
    mode = next.mode
    dim = next.dim
    removed = new Set(next.removed)
    checked = new Set(next.checked)
    colors = new Map(next.colors)
  }
  function restore(value) {
    set(value)
    past.length = future.length = 0
  }
  function edit(action, targets, color) {
    const before = snapshot()
    if (action === 'reset') {
      removed.clear()
      colors.clear()
      checked.clear()
    } else {
      check(targets.length && targets.every(id => ids.has(id)))
      if (action === 'paint') {
        check(color === null || /^#[0-9a-f]{6}$/i.test(color))
        for (const id of targets) color === null ? colors.delete(id) : colors.set(id, color)
      } else {
        check(action === 'check' || action === 'remove')
        const list = action === 'check' ? checked : removed
        const clear = targets.every(id => list.has(id))
        if (!clear && action === 'remove' && new Set([...list, ...targets]).size === ids.size) return false
        for (const id of targets) clear ? list.delete(id) : list.add(id)
      }
    }
    if (JSON.stringify(before) !== JSON.stringify(snapshot())) {
      past.push(before)
      if (past.length > 48) past.shift()
      future.length = 0
    }
    return true
  }
  function history(redo) {
    const [from, to] = redo ? [future, past] : [past, future]
    if (!from.length) return
    to.push(snapshot())
    const next = from.pop()
    set({...next, mode, group, dim})
  }
  function visible(id) {
    return ids.has(id) && !removed.has(id) && (mode !== 'assembly' || ids.get(id).group <= group)
  }
  // Own only the material clones created here. The loader can share one
  // original across hundreds of parts, including transparent panels.
  function apply(picked = null, highlight = false) {
    for (const [id, {group:index, o, original}] of ids) {
      o.visible = visible(id)
      const muted = dim && mode === 'assembly' && index < group
      const active = id === picked
      if (o.visible && (active || muted || colors.has(id))) {
        if (!modified.has(id)) modified.set(id, original.clone())
        const m = modified.get(id)
        m.color.copy(original.color)
        m.emissive.copy(original.emissive)
        m.emissiveIntensity = original.emissiveIntensity
        if (colors.has(id)) m.color.set(colors.get(id))
        if (muted && !active) m.color.setHex(0xa0a8b5)
        if (active && highlight) {
          m.color.setHex(0x1554fe)
          m.emissive.setHex(0x173cd2)
          m.emissiveIntensity = .48
        }
        o.material = m
      } else {
        o.material = original
        if (modified.has(id)) {
          modified.get(id).dispose()
          modified.delete(id)
        }
      }
    }
  }
  function dispose() {
    for (const {o,original} of ids.values()) {
      o.material = original
      o.visible = true
    }
    for (const m of modified.values()) m.dispose()
    modified.clear()
  }
  return {
    ...source, snapshot, restore, edit, history, apply, visible, dispose,
    validate:value => validateBuild(source, value),
    get mode(){return mode}, get index(){return group}, get dim(){return dim},
    get removed(){return removed}, get checked(){return checked}, get colors(){return colors},
    get canUndo(){return past.length > 0}, get canRedo(){return future.length > 0},
    view(next, index = group, muted = dim) {
      check(['motion','parts','assembly'].includes(next) && groups[index])
      mode = next
      group = index
      dim = muted
    },
  }
}
