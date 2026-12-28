import {favoriteKey,favoriteText,readFavorites,bookmark} from './machine-favorites.mjs?v=d1ebf11110139c2475e8';
import {setupUsageStatistics} from './usage-statistics.mjs?v=d8aa5108a474af0da8cc';
import {t as layoutText} from '../layout/layout-i18n.mjs?v=cc6a34d2054fbf977125';
import {setupLayoutNavigation} from './layout-nav.mjs?v=3d301983e5f2c3b4fa51';
import {machineChoices, machineFamilies, machineVendors} from './machines.js?v=52194532becddcb79e8a';
import {normalizeLanguage, languageURL} from './languages.mjs?v=cc941088315db1bd6d22';

export const gallerySchema = 'machine-thumbnails/113';
export const galleryIndexPath = '../assets/machines/index.json';
const hashPattern = /^[a-f0-9]{64}$/u;
const idPattern = /^[a-z0-9_]+$/u;
const registered = new Map(machineChoices.filter(row => row.available !== false).map(row => [row.id, row]));
// Use only local, exact registered routes; catalog data never becomes HTML.
export function galleryMachineURL(row, current, language = 'en') {
  const native = registered.get(row?.id);
  if (!native || row.page !== native.page || !/^\.\/(?:[a-z0-9-]+\.html)?$/u.test(row.page)) throw Error('Unregistered machine route');
  const url = new URL(row.page, current);
  url.search = ''; url.hash = '';
  if (new URL(current).searchParams.getAll('analytics').includes('off')) url.searchParams.set('analytics', 'off');
  url.searchParams.set('machine', row.id);
  url.searchParams.set('lang', normalizeLanguage(language) || 'en');
  return url.href;
}

export function galleryThumbnailURL(row, current) {
  if (!idPattern.test(row?.id) || row.thumbnail !== row.id + '.webp' || !hashPattern.test(row.thumbnail_sha256)) throw Error('Invalid machine thumbnail');
  const url = new URL('../assets/machines/' + row.thumbnail, current);
  url.searchParams.set('v', row.thumbnail_sha256.slice(0, 20));
  return url.href;
}

export function validateGallery(index) {
  if (index?.schema !== gallerySchema || !Array.isArray(index.machines) || index.machines.length !== registered.size) throw Error('Incomplete machine collection');
  const seen = new Set();
  return index.machines.map(row => {
    const native = registered.get(row?.id);
    if (!native || seen.has(row.id) || row.family !== native.family || row.size !== native.size || row.page !== native.page
      || typeof row.label !== 'string' || !row.label.trim() || row.thumbnail !== row.id + '.webp'
      || row.width !== 320 || row.height !== 240 || !hashPattern.test(row.thumbnail_sha256)
      || !Number.isSafeInteger(row.thumbnail_bytes) || row.thumbnail_bytes <= 0
      || !Array.isArray(row.model_pins) || !row.model_pins.length
      || row.model_pins.some(pin => !hashPattern.test(pin?.model_sha256) || !hashPattern.test(pin?.stored_model_sha256)
        || (pin.companions_sha256 != null && !hashPattern.test(pin.companions_sha256)))) throw Error('Invalid machine record: ' + row?.id);
    seen.add(row.id);
    return {...row, vendor: native.vendor, familyLabel: machineFamilies[native.family], vendorLabel: machineVendors[native.vendor]};
  });
}

// Availability and destinations use the same registration rules. CNC models
// have part maps, but never inherit the printed assembly sequence.
function machineTools(id) {
  const printed = /^voron_(?:trident_(?:250|300|350)|v24_(?:250|300|350)_printed)$/u.test(id);
  return {
    assembly: printed || /^voron_v02(?:r1)?_120$/u.test(id),
    map: printed || /^voron_v24_(?:250|300|350)_ldo_cnc$/u.test(id),
  };
}

// Use the translated print-structure names for the six standard builds.
// Keep the original index labels searchable, including older compact spellings.
function galleryLabel(row, translate, language) {
  if (/^voron_v24_(250|300|350)_printed$/u.test(row.id))
    return 'VORON V2.4 ' + row.size + ' · ' + translate('Standard R2 printed structure', language);
  if (/^voron_trident_(250|300|350)$/u.test(row.id))
    return translate(registered.get(row.id).label, language);
  return translate(row.label, language);
}

const searchText = text => String(text ?? '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().trim();
const compact = text => text.replace(/[._\s-]+/gu, '');
export function filterMachines(rows, {query = '', family = '', language = 'en', translate = text => text} = {}) {
  const terms = searchText(query).split(/\s+/u).filter(Boolean);
  return rows.filter(row => {
    if (family && row.family !== family) return false;
    if (!terms.length) return true;
    const fields = [row.id, row.label, galleryLabel(row, translate, language), row.family, row.familyLabel,
      row.vendor, row.vendorLabel, translate(row.vendorLabel, language), row.size + ' mm'].map(searchText);
    const raw = fields.join(' '), joined = fields.map(compact).join(' ');
    return terms.every(term => raw.includes(term) || (compact(term) && joined.includes(compact(term))));
  });
}

// Keep the user's exact valid remembered selection; no fabricated configuration.
export function preferredPrinterURL(current, remembered, language = 'en') {
  const here = new URL(current), fallback = new URL('./', here);
  fallback.searchParams.set('lang', normalizeLanguage(language) || 'en');
  if (!remembered) return fallback.href;
  try {
    const saved = new URL(remembered, here), native = registered.get(saved.searchParams.get('machine'));
    if (!native || saved.origin !== here.origin || saved.username || saved.password) return fallback.href;
    const route = new URL(native.page, here);
    if (saved.pathname !== route.pathname && !(route.pathname.endsWith('/') && saved.pathname === route.pathname + 'index.html')) return fallback.href;
    return languageURL(saved.href, normalizeLanguage(language) || 'en');
  } catch { return fallback.href; }
}

export function createMachineCard(row, {document, current, language, translate, message, onFavorite}) {
  const make = (tag, text, className) => {
    const element = document.createElement(tag);
    if (text !== undefined) element.textContent = text;
    if (className) element.className = className;
    return element;
  };
  const item = make('li'), card = make('a', undefined, 'machine-card');
  card.href = galleryMachineURL(row, current, language); card.dataset.machine = row.id;
  card.dataset.i18n = 'off';
  const preview = make('div', undefined, 'machine-preview'), image = make('img');
  image.loading = 'lazy'; image.decoding = 'async'; image.width = row.width; image.height = row.height;
  const title = galleryLabel(row, translate, language);
  image.alt = message('gallery.thumbnail_alt', {0: title});
  image.src = galleryThumbnailURL(row, current);
  image.addEventListener('error', () => {
    image.hidden = true;
    const error = make('span', message('gallery.preview_error'), 'preview-error');
    error.setAttribute('role', 'img'); error.setAttribute('aria-label', image.alt + ' · ' + message('gallery.preview_error'));
    preview.replaceChildren(error);
  }, {once: true});
  preview.append(image);
  const info = make('div', undefined, 'machine-info');
  info.append(make('span', row.familyLabel, 'machine-family'), make('h3', title));
  const details = make('p', undefined, 'machine-details');
  details.append(make('span', translate(row.vendorLabel, language)), make('span', row.size + ' mm', 'machine-size'));
  const open = make('span', undefined, 'machine-open'), arrow = make('span', undefined, 'external-icon');
  arrow.setAttribute('aria-hidden', 'true'); open.append(make('span', message('gallery.open')), arrow);
  info.append(details, open); card.append(preview, info); item.append(card);
  const pin = make('button', undefined, 'machine-save');
  pin.type = 'button'; pin.dataset.i18n = 'off'; pin.setAttribute('data-favorite', row.id);
  pin.setAttribute('aria-label', favoriteText[language].saved + ' · ' + title);
  pin.setAttribute('aria-pressed', 'false');
  pin.append(bookmark(document));
  if (onFavorite) pin.addEventListener('click', () => onFavorite(row.id));
  else pin.disabled = true;
  item.append(pin);
  const tools = machineTools(row.id);
  const action = (label, target, kind) => {
    const link = make('a', label, 'source-map-link');
    const url = new URL(target, current);
    if (new URL(current).searchParams.getAll('analytics').includes('off')) url.searchParams.set('analytics', 'off');
    link.href = languageURL(url.href, language);
    link.dataset.i18n = 'off';
    link.dataset.tool = kind;
    link.setAttribute('aria-label', label + ' · ' + title);
    item.append(link);
  };
  const id = encodeURIComponent(row.id);
  if (tools.assembly) action(translate('Start interactive assembly', language),
    (row.id.startsWith('voron_v02') ? './v0.html?assembly=1&machine=' : './source-map.html?view=assembly&machine=') + id, 'assembly');
  if (tools.map) action(translate('Source part map', language), './source-map.html?machine=' + id, 'map');
  action(layoutText('nav.layout', {}, language), '../layout/?catalog=' + id, 'layout');
  return item;
}

export async function mountGallery({document = globalThis.document, window = globalThis.window, fetcher = globalThis.fetch, services} = {}) {
  const [{setupLanguage, translate, formatMessage}, {setupHeaderThemeToggle, applyDisplay, displayKey}] = services || await Promise.all([
    import('./i18n.mjs?v=927258f2551d8dd0c3de'), import('./display-preferences.mjs?v=8f347468def25922153c'),
  ]);
  const $ = id => document.getElementById(id), lang = setupLanguage({document, window});
  setupLayoutNavigation(document.querySelector('[data-gallery-nav]'), {document, window});
  setupUsageStatistics(document.querySelector('footer > div'), {document, window});
  const theme = setupHeaderThemeToggle(document.querySelector('.header-actions'));
  const message = (id, values = {}) => formatMessage(id, values, lang.language);
  const query = new URL(window.location.href).searchParams;
  $('machineSearch').value = query.get('q') || ''; let requestedFamily = query.get('family') || '';
  let rows = [], state = 'loading', sequence = 0;
  const tools = [
    ['', 'galleryAll', 'support.all'],
    ['assembly', 'galleryAssembly', 'assembly.workbench.title'],
    ['map', 'galleryMap', 'source.map.1'],
  ];
  let tool = tools.find(([key]) => key === query.get('tool'))?.[0] || '';
  const controls = ['machineSearch', 'machineFamily', 'galleryReset', 'gallerySaved', ...tools.map(([, id]) => id)];
  const cards = new Map();
  const savedFilter = $('gallerySaved'), savedLabel = document.createElement('span'), savedCount = document.createElement('span');
  savedFilter.replaceChildren(bookmark(document), savedLabel, savedCount);
  let favorites = readFavorites(window, registered) ?? new Set(), temporary = false, savedOnly = false;
  function toggleFavorite(id) {
    const remove = favorites.has(id);
    const latest = !temporary && readFavorites(window, registered);
    if (latest) favorites = latest;
    if (remove) favorites.delete(id); else favorites.add(id);
    if (!latest) temporary = true;
    else try { window.localStorage.setItem(favoriteKey, JSON.stringify([...favorites])); } catch { temporary = true; }
    render({updateURL: false});
  }
  function syncFavorites() {
    const latest = !temporary && readFavorites(window, registered);
    if (latest) { favorites = latest; render({updateURL: false}); }
  }
  savedFilter.addEventListener('click', () => {
    savedOnly = !savedOnly;
    render({updateURL: false});
  });
  for (const [key, id] of tools) {
    $(id).addEventListener('click', () => {
      if (state !== 'ready' || key === tool) return;
      tool = key;
      render();
    });
  }
  function links() {
    for (const link of document.querySelectorAll('[data-gallery-link]')) link.href = languageURL(link.href, lang.language);
    let remembered; try { remembered = window.sessionStorage.getItem('3d-print-rig-workspace-return'); } catch {}
    $('workspacePrinterLink').href = preferredPrinterURL(window.location.href, remembered, lang.language);
    theme.setAttribute('aria-label', message('ui.dark_mode')); theme.title = message('ui.dark_mode');
    document.querySelector('[data-gallery-nav]').setAttribute('aria-label', message('text.1085'));
    $('machineSearch').placeholder = message('gallery.search_placeholder');
    if (state !== 'ready') for (const [, id, label] of tools) $(id).textContent = message(label);
    document.title = message('ui.machines') + ' · 3D Print Rig';
  }
  function setURL() {
    const url = new URL(window.location.href);
    for (const [key, value] of [['q', $('machineSearch').value.trim()], ['family', $('machineFamily').value], ['tool', tool]]) {
      if (value) url.searchParams.set(key, value); else url.searchParams.delete(key);
    }
    window.history.replaceState(null, '', url);
  }
  function render({updateURL = true} = {}) {
    links();
    const copy = favoriteText[lang.language];
    savedLabel.textContent = copy.saved;
    savedCount.textContent = String(favorites.size);
    savedFilter.setAttribute('aria-pressed', String(savedOnly));
    if (temporary && $('gallerySaveNotice').textContent !== copy.temporary) $('gallerySaveNotice').textContent = copy.temporary;
    if (state !== 'ready') { $('galleryStatus').textContent = message(state === 'loading' ? 'gallery.loading' : 'gallery.error'); return; }
    const pool = savedOnly ? rows.filter(row => favorites.has(row.id)) : rows;
    const candidates = filterMachines(pool, {query: $('machineSearch').value, family: $('machineFamily').value, language: lang.language, translate});
    let filtered = candidates;
    for (const [key, id, label] of tools) {
      const group = key ? candidates.filter(row => machineTools(row.id)[key]) : candidates;
      if (key === tool) filtered = group;
      const count = document.createElement('span');
      count.textContent = String(group.length);
      $(id).textContent = message(label);
      $(id).append(count);
      $(id).setAttribute('aria-pressed', String(key === tool));
    }
    const visible = filtered.map(row => {
      if (!cards.has(row.id)) cards.set(row.id, createMachineCard(row, {document, current: window.location.href, language: lang.language, translate, message, onFavorite: toggleFavorite}));
      const item = cards.get(row.id), pin = item.querySelector('[data-favorite]'), saved = favorites.has(row.id);
      if (pin.getAttribute('aria-pressed') !== String(saved)) pin.setAttribute('aria-pressed', String(saved));
      const title = saved ? copy.remove : copy.save;
      if (pin.title !== title) pin.title = title;
      return item;
    });
    $('galleryEmpty').hidden = visible.length !== 0;
    if (!visible.length) {
      $('galleryEmptyTitle').textContent = savedOnly ? (favorites.size ? copy.none : copy.empty) : message('gallery.empty_title');
      $('galleryEmptyHint').hidden = savedOnly && favorites.size > 0;
      $('galleryEmptyHint').textContent = savedOnly ? copy.hint : message('gallery.empty');
    }
    // Keep focus and thumbnails in place unless the list actually changes.
    const grid = $('machineGrid');
    if (grid.children.length !== visible.length || visible.some((item, i) => item !== grid.children[i])) {
      const active = document.activeElement;
      const index = [...grid.children].findIndex(item => item.contains(active));
      grid.replaceChildren(...visible);
      if (index >= 0) {
        const neighbor = visible[Math.min(index, visible.length - 1)];
        const target = grid.contains(active) ? active : neighbor?.querySelector('[data-favorite]') ?? $('galleryEmptyReset');
        target.focus();
      }
    }
    const status = message('gallery.count', {0: filtered.length, 1: rows.length});
    if ($('galleryStatus').textContent !== status) $('galleryStatus').textContent = status;
    $('galleryReset').disabled = !$('machineSearch').value && !$('machineFamily').value && !tool && !savedOnly;
    if (updateURL) setURL();
  }
  function families() {
    const selected = $('machineFamily').value || requestedFamily;
    const all = document.createElement('option'); all.value = ''; all.textContent = message('gallery.all_families');
    $('machineFamily').replaceChildren(all); $('machineFamily').dataset.i18n = 'off';
    for (const [id, label] of [...new Map(rows.map(row => [row.family, row.familyLabel]))].sort((a, b) => a[1].localeCompare(b[1]))) {
      const option = document.createElement('option'); option.value = id; option.textContent = label; $('machineFamily').append(option);
    }
    $('machineFamily').value = selected;
    if (!$('machineFamily').value) $('machineFamily').value = '';
    requestedFamily = '';
  }
  async function load() {
    const request = ++sequence; state = 'loading';
    $('galleryError').hidden = true; $('galleryEmpty').hidden = true; $('machineGrid').setAttribute('aria-busy', 'true');
    controls.forEach(id => { $(id).disabled = true; }); $('galleryRetry').disabled = true; render({updateURL: false});
    try {
      const response = await fetcher(galleryIndexPath, {cache: 'no-cache'});
      if (!response.ok) throw Error('Machine index unavailable');
      const next = validateGallery(await response.json());
      if (request !== sequence) return;
      cards.clear(); rows = next; state = 'ready'; families(); controls.forEach(id => { $(id).disabled = false; }); render();
    } catch (error) {
      if (request !== sequence) return;
      state = 'error'; $('machineGrid').replaceChildren(); $('galleryError').hidden = false; render({updateURL: false});
      console.warn('Machine collection unavailable.', error);
    } finally {
      if (request === sequence) { $('machineGrid').setAttribute('aria-busy', 'false'); $('galleryRetry').disabled = false; }
    }
  }
  function reset() { savedOnly = false; tool = ''; $('machineSearch').value = ''; $('machineFamily').value = ''; render(); $('machineSearch').focus(); }
  $('galleryFilters').addEventListener('submit', event => {
    event.preventDefault();
    if (document.activeElement === $('machineSearch')) $('machineSearch').blur();
  });
  $('machineSearch').addEventListener('input', () => render()); $('machineFamily').addEventListener('change', () => render());
  $('galleryReset').addEventListener('click', reset); $('galleryEmptyReset').addEventListener('click', reset); $('galleryRetry').addEventListener('click', load);
  window.addEventListener('rig-language-change', () => { cards.clear(); if (state === 'ready') families(); render({updateURL: false}); });
  window.addEventListener('storage', event => {
    if (event.key === displayKey) applyDisplay();
    if (event.key === favoriteKey || event.key === null) syncFavorites();
  });
  window.addEventListener('pageshow', event => { links(); if (event.persisted) syncFavorites(); });
  links(); await lang.ready; await load();
}

if (typeof document !== 'undefined' && document.body?.hasAttribute('data-machines-gallery')) await mountGallery();
