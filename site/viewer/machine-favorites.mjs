export const favoriteKey = '3d-print-rig:favorite-machines:v1';
export {favoriteText} from './locales/printer-actions.mjs?v=2e4f351094a66a5aa6af';

// Layout reads the same oldest-first array. Never write back on a read or filter change.
export function readFavorites(window, registered) {
  let raw;
  try { raw = window.localStorage.getItem(favoriteKey); } catch { return null; }
  if (!raw || raw.length > 32768) return new Set();
  try {
    const ids = JSON.parse(raw);
    if (Array.isArray(ids)) return new Set(ids.filter(id => registered.has(id)));
  } catch {}
  return new Set();
}

export function bookmark(document) {
  const svg = tag => document.createElementNS('http://www.w3.org/2000/svg', tag);
  const icon = svg('svg'), path = svg('path');
  icon.setAttribute('viewBox', '0 0 24 24'); icon.setAttribute('aria-hidden', 'true');
  path.setAttribute('d', 'M5 5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-4.5L5 21Z');
  icon.append(path);
  return icon;
}
