// The fragment never contains scene objects, search text, or external URLs.
// Every occurrence is scoped by the exact GLB and STEP id.
const modes = ['studio', 'front', 'right', 'back', 'top'];
const tools = ['', 'explode', 'cut', 'idex'];
const between = (n, min, max) => Number.isFinite(n) && n >= min && n <= max;
const integer = (n, min, max) => Number.isInteger(n) && between(n, min, max);
const tuple = (a, n) => Array.isArray(a) && a.length === n;
const validPart = (items, index, step) => integer(index, 0, items.length - 1) && items[index] === step;

function validPanel(panel, slug) {
  if (!Array.isArray(panel) || !tools.includes(panel[0])) return false;
  switch (panel[0]) {
    case '': return panel.length === 1;
    case 'explode': return panel.length === 2 && integer(panel[1], 0, 100);
    case 'cut': return panel.length === 6 && ['x','y','z','free'].includes(panel[1]) &&
      integer(panel[2], 0, 100) && integer(panel[3], -180, 180) &&
      integer(panel[4], -90, 90) && typeof panel[5] === 'boolean';
    case 'idex': return slug === 'tridex' && panel.length === 5 &&
      ['independent','copy','mirror'].includes(panel[1]) &&
      panel.slice(2).every(v => between(v, -1000, 1000));
  }
}

export function encodeView(state) {
  const data = JSON.stringify(state);
  return '#cad1=' + btoa(data).replaceAll('+','-').replaceAll('/','_').replace(/=+$/, '');
}

export function decodeView(hash, model, steps) {
  if (!hash.startsWith('#cad1=') || hash.length > 64000 || !/^[-\w]+$/.test(hash.slice(6))) return null;
  let data;
  try { data = JSON.parse(atob(hash.slice(6).replaceAll('-','+').replaceAll('_','/'))); }
  catch { return null; }
  if (!tuple(data, 10)) return null;
  const [id, sha, view, position, target, zoom, selected, panel, colors, theme] = data;
  const limit = Math.max(...model.center.toArray().map(Math.abs)) + model.radius * 200;
  const vector = a => tuple(a, 3) && a.every(n => between(n, -limit, limit));
  if (id !== model.id || sha !== model.sha256 || !modes.includes(view) ||
      !vector(position) || !vector(target) || !between(zoom, .00001, 100000) ||
      !['light', 'dark'].includes(theme) || !validPanel(panel, id)) return null;
  const d = Math.hypot(...position.map((x,i) => x - target[i]));
  if (d < .0001 * model.radius || d > 150 * model.radius) return null;
  if (selected !== null && (!tuple(selected, 3) || !validPart(steps, selected[0], selected[1]) ||
      typeof selected[2] !== 'boolean')) return null;
  if (!Array.isArray(colors) || colors.length > steps.length ||
      !colors.every(c => tuple(c, 2) && integer(c[0], 0, steps.length - 1) && integer(c[1], 0, 0xffffff)) ||
      new Set(colors.map(c => c[0])).size !== colors.length) return null;
  return {view, position, target, zoom, selected, panel, colors, theme};
}
