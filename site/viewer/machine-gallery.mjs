import {favoriteKey,favoriteText,readFavorites,bookmark} from './machine-favorites.mjs?v=11cc0eb4bdea9dbc1a3c';
import {setupUsageStatistics} from './usage-statistics.mjs?v=688b1529cd09c24ad2c6';
import {t as layoutText} from '../layout/layout-i18n.mjs?v=e6c976efe05295c4f1e0';
import {setupLayoutNavigation} from './layout-nav.mjs?v=da5f410237bf6cae722b';
import {machineChoices, machineFamilies, machineVendors} from './machines.js?v=52194532becddcb79e8a';
import {normalizeLanguage, languageURL} from './languages.mjs?v=cc941088315db1bd6d22';

export const gallerySchema = 'machine-thumbnails/114';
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
      || row.width !== 640 || row.height !== 480 || !hashPattern.test(row.thumbnail_sha256)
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

export function createMachineCard(row, options) {
  const card = buildMachineCard(row, options);
  card.localize(options.language);
  return card.item;
}

function buildMachineCard(row, {document, current, translate, message, onFavorite}) {
  const make = (tag, text, className) => {
    const element = document.createElement(tag);
    if (text !== undefined) element.textContent = text;
    if (className) element.className = className;
    return element;
  };
  const item = make('li'), card = make('a', undefined, 'machine-card');
  card.dataset.machine = row.id;
  card.dataset.i18n = 'off';
  const preview = make('div', undefined, 'machine-preview'), image = make('img');
  image.loading = 'lazy'; image.decoding = 'async'; image.width = row.width; image.height = row.height;
  let error;
  function showError() {
    error.textContent = message('gallery.preview_error');
    error.setAttribute('aria-label', image.alt + ' · ' + error.textContent);
  }
  image.addEventListener('error', () => {
    error = make('span', undefined, 'preview-error');
    error.setAttribute('role', 'img');
    showError();
    preview.replaceChildren(error);
  }, {once: true});
  preview.append(image);
  const info = make('div', undefined, 'machine-info'), heading = make('h3'), vendor = make('span');
  info.append(make('span', row.familyLabel, 'machine-family'), heading);
  const details = make('p', undefined, 'machine-details');
  details.append(vendor, make('span', row.size + ' mm', 'machine-size'));
  const open = make('span', undefined, 'machine-open'), arrow = make('span', undefined, 'external-icon'), label = make('span');
  arrow.setAttribute('aria-hidden', 'true'); open.append(label, arrow);
  info.append(details, open); card.append(preview, info); item.append(card);
  const pin = make('button', undefined, 'machine-save');
  pin.type = 'button'; pin.dataset.i18n = 'off'; pin.setAttribute('data-favorite', row.id);
  pin.setAttribute('aria-pressed', 'false');
  pin.append(bookmark(document));
  if (onFavorite) pin.addEventListener('click', () => onFavorite(row.id));
  else pin.disabled = true;
  item.append(pin);
  const tools = machineTools(row.id), actions = [];
  const action = (kind, target, labelFor) => {
    const link = make('a', undefined, 'source-map-link');
    const url = new URL(target, current);
    if (new URL(current).searchParams.getAll('analytics').includes('off')) url.searchParams.set('analytics', 'off');
    link.dataset.i18n = 'off';
    link.dataset.tool = kind;
    actions.push({link, url, labelFor});
    item.append(link);
  };
  const id = encodeURIComponent(row.id);
  if (tools.assembly) action('assembly',
    (row.id.startsWith('voron_v02') ? './v0.html?assembly=1&machine=' : './source-map.html?view=assembly&machine=') + id,
    language => translate('Start interactive assembly', language));
  if (tools.map) action('map', './source-map.html?machine=' + id, language => translate('Source part map', language));
  action('layout', '../layout/?catalog=' + id, language => layoutText('nav.layout', {}, language));

  // Localize cached cards on demand, including any failed preview, without touching src.
  let renderedLanguage;
  function localize(language = 'en') {
    if (renderedLanguage === language) return;
    const title = galleryLabel(row, translate, language);
    card.href = galleryMachineURL(row, current, language);
    heading.textContent = title;
    vendor.textContent = translate(row.vendorLabel, language);
    label.textContent = message('gallery.open');
    image.alt = message('gallery.thumbnail_alt', {0: title});
    if (!renderedLanguage) image.src = galleryThumbnailURL(row, current);
    if (error) showError();
    pin.setAttribute('aria-label', favoriteText[language].saved + ' · ' + title);
    for (const {link, url, labelFor} of actions) {
      link.href = languageURL(url.href, language);
      link.textContent = labelFor(language);
      link.setAttribute('aria-label', link.textContent + ' · ' + title);
    }
    renderedLanguage = language;
  }
  return {item, pin, localize};
}

// The URL still owns public family/tool filters. Only the originating history
// entry can supply a private search, saved-only mode and return position.
function readReturn(window, url) {
  try {
    const navigation = window.performance?.getEntriesByType?.('navigation')?.[0];
    if (navigation && navigation.type !== 'back_forward') return;
    const view = window.history.state?.machineGallery;
    if (view?.path === url.pathname && view.family === (url.searchParams.get('family') || '')
      && view.tool === (url.searchParams.get('tool') || '') && typeof view.query === 'string'
      && typeof view.savedOnly === 'boolean') return view;
  } catch {} // History may be unavailable in a restricted frame.
}

function replaceEntry(window, url, view) {
  try {
    if (url.searchParams.has('q')) url.searchParams.delete('q');
    const previous = window.history.state;
    let next = previous;
    if (previous == null || Object.getPrototypeOf(previous) === Object.prototype) {
      if (view && view !== previous?.machineGallery) next = {...previous, machineGallery: view};
      else if (!view && previous?.machineGallery) {
        next = {...previous};
        delete next.machineGallery;
      }
    }
    if (next !== previous || url.href !== window.location.href) window.history.replaceState(next, '', url);
  } catch {} // Filtering and ordinary link navigation still work.
}

const actionOf = node => node.dataset.tool || (node.hasAttribute('data-favorite') ? 'favorite' : 'machine');
function cardAction(item, action) {
  if (item) return [...item.children].find(node => actionOf(node) === action) || item.children[0];
}

function returnScrollY(window, target, previousTop) {
  const rect = target.getBoundingClientRect();
  const top = Number.isFinite(previousTop) && previousTop < window.innerHeight && previousTop + rect.height > 0
    ? previousTop : Math.max(0, (window.innerHeight - rect.height) / 2);
  return window.scrollY + rect.top - top;
}

// Native history scrolling can change scrollY during loading and layout. Only
// user input should cancel the pending restoration, even if focus stays put.
function watchReturnInput(window) {
  const waiting = new AbortController();
  const cancel = () => waiting.abort();
  for (const event of ['wheel', 'pointerdown', 'touchmove', 'keydown', 'pagehide'])
    window.addEventListener(event, cancel, {passive: true, signal: waiting.signal});
  return waiting;
}

function setupGalleryJumps({document, window, filters, grid, message}) {
  const button = (className, controls) => {
    const node = document.createElement('button');
    node.type = 'button'; node.className = className; node.hidden = true;
    node.dataset.i18n = 'off'; node.setAttribute('aria-controls', controls);
    return node;
  };
  const find = button('gallery-find', 'galleryFilters'), resume = button('gallery-resume', 'machineGrid');
  const dock = document.createElement('div'), label = document.createElement('span'), name = document.createElement('span');
  dock.className = 'gallery-jump';
  find.append(label);
  dock.append(find);
  grid.before(resume);
  // Keep the shortcut next to the count on phones. A floating button can
  // obscure the bottom row of a card, especially with browser controls open.
  const phone = window.matchMedia?.('(max-width: 620px) and (min-height: 420px)');
  const counts = document.getElementById('galleryStatus')?.parentElement;
  function placeShortcut() {
    const focused = document.activeElement === find;
    if (phone?.matches && counts) counts.append(dock);
    else grid.after(dock);
    if (focused) find.focus({preventScroll: true});
  }
  placeShortcut();
  phone?.addEventListener?.('change', placeShortcut);
  filters.tabIndex = -1;
  filters.setAttribute('aria-labelledby', 'collectionTitle');

  // Scrolling only updates the shortcut. Measure individual cards on activation.
  let available = false, queued = false, previousFocus, anchor;
  const pastFilters = () => window.scrollY > 0 && grid.getBoundingClientRect().top < 0;
  function schedule() {
    if (queued) return;
    queued = true;
    window.requestAnimationFrame(() => {
      queued = false;
      find.hidden = !available || (document.activeElement !== find && !pastFilters());
    });
  }
  window.addEventListener('scroll', schedule, {passive: true});
  window.addEventListener('resize', schedule);
  find.addEventListener('blur', schedule);
  find.addEventListener('focus', event => { previousFocus = event.relatedTarget; });

  // The gallery keeps surviving nodes across language, column and saved-list
  // changes. Only return to the original action while it is still in the grid.
  function capture() {
    const active = document.activeElement === find ? previousFocus : document.activeElement;
    if (grid.contains(active) && active !== grid) {
      const {top, height} = active.getBoundingClientRect();
      if (top < window.innerHeight && top + height > 0) return {item: active.parentElement, target: active, top};
    }
    let partial;
    for (const item of grid.children) {
      const target = item.children[0];
      const {top, height} = target.getBoundingClientRect();
      if (top >= window.innerHeight) break;
      if (top + height <= 0) continue;
      if (top + height / 2 >= 0) return {item, target, top};
      partial ??= {item, target, top};
    }
    return partial;
  }
  function refresh(canJump = available) {
    available = canJump;
    label.textContent = message('gallery.search');
    find.title = label.textContent;
    find.setAttribute('aria-label', label.textContent);
    if (!available || (anchor && !grid.contains(anchor.target))) anchor = null;
    if ((!anchor && document.activeElement === resume) || (!available && document.activeElement === find))
      filters.focus({preventScroll: true});
    resume.hidden = !anchor;
    if (anchor) {
      resume.textContent = message('gallery.return_position') + ' · ';
      name.textContent = anchor.item.querySelector('h3').textContent;
      resume.append(name);
    }
    if (!available) find.hidden = true;
    else schedule();
  }
  find.addEventListener('click', () => {
    if (find.hidden || !available) return;
    anchor = pastFilters() ? capture() : null;
    // Focus the search region, leaving the software keyboard closed until the
    // user chooses the input. Tab still reaches it first.
    filters.focus({preventScroll: true});
    find.hidden = true;
    refresh();
    window.scrollTo({top: window.scrollY + filters.getBoundingClientRect().top - 12, behavior: 'instant'});
  });
  resume.addEventListener('click', () => {
    if (!anchor || !grid.contains(anchor.target)) return;
    const {target, top} = anchor;
    anchor = null;
    target.focus({preventScroll: true});
    resume.hidden = true;
    window.scrollTo({top: returnScrollY(window, target, top), behavior: 'instant'});
    schedule();
  });
  function leave() {
    previousFocus = anchor = null;
    resume.hidden = find.hidden = true;
  }
  return {refresh, schedule, leave};
}

export async function mountGallery({document = globalThis.document, window = globalThis.window, fetcher = globalThis.fetch, services} = {}) {
  const initial = new URL(window.location.href), query = initial.searchParams;
  const legacySearch = query.get('q');
  let pending = legacySearch === null ? readReturn(window, initial) : null;
  let arrival = pending && watchReturnInput(window);
  replaceEntry(window, initial, null);
  const $ = id => document.getElementById(id), search = $('machineSearch'), family = $('machineFamily'), grid = $('machineGrid');
  search.autocomplete = family.autocomplete = 'off';
  let term = legacySearch ?? pending?.query ?? '', composing = false;
  search.value = term;
  let requestedFamily = query.get('family') || '';
  const [{setupLanguage, translate, formatMessage}, {setupHeaderThemeToggle, applyDisplay, displayKey}] = services || await Promise.all([
    import('./i18n.mjs?v=64a80c51f1942d31d4f1'), import('./display-preferences.mjs?v=8f347468def25922153c'),
  ]);
  const lang = setupLanguage({document, window});
  setupLayoutNavigation(document.querySelector('[data-gallery-nav]'), {document, window});
  setupUsageStatistics(document.querySelector('footer > div'), {document, window});
  const theme = setupHeaderThemeToggle(document.querySelector('.header-actions'));
  const message = (id, values = {}) => formatMessage(id, values, lang.language);
  const jumps = setupGalleryJumps({document, window, filters: $('galleryFilters'), grid, message});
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
  let favorites = readFavorites(window, registered) ?? new Set(), temporary = false, savedOnly = pending?.savedOnly ?? false;
  function toggleFavorite(id) {
    const remove = favorites.has(id);
    const latest = !temporary && readFavorites(window, registered);
    if (latest) favorites = latest;
    if (remove) favorites.delete(id); else favorites.add(id);
    if (!latest) temporary = true;
    else try { window.localStorage.setItem(favoriteKey, JSON.stringify([...favorites])); } catch { temporary = true; }
    render();
  }
  function syncFavorites() {
    const latest = !temporary && readFavorites(window, registered);
    if (latest) { favorites = latest; render(); }
  }
  savedFilter.addEventListener('click', () => {
    savedOnly = !savedOnly;
    filtersChanged();
  });
  for (const [key, id] of tools) {
    $(id).addEventListener('click', () => {
      if (state !== 'ready' || key === tool) return;
      tool = key;
      filtersChanged();
    });
  }
  function links() {
    for (const link of document.querySelectorAll('[data-gallery-link]')) link.href = languageURL(link.href, lang.language);
    let remembered; try { remembered = window.sessionStorage.getItem('3d-print-rig-workspace-return'); } catch {}
    $('workspacePrinterLink').href = preferredPrinterURL(window.location.href, remembered, lang.language);
    theme.setAttribute('aria-label', message('ui.dark_mode')); theme.title = message('ui.dark_mode');
    document.querySelector('[data-gallery-nav]').setAttribute('aria-label', message('text.1085'));
    search.placeholder = message('gallery.search_placeholder');
    if (state !== 'ready') for (const [, id, label] of tools) $(id).textContent = message(label);
    document.title = message('ui.machines') + ' · 3D Print Rig';
  }
  function updateEntry() {
    const url = new URL(window.location.href);
    for (const [key, value] of [['family', family.value], ['tool', tool]]) {
      if (value) url.searchParams.set(key, value); else url.searchParams.delete(key);
    }
    replaceEntry(window, url, pending);
  }
  function filtersChanged() {
    pending = null;
    updateEntry();
    render();
  }
  // Motion studies can be found by name, but have no registered machine ID,
  // saved build, assembly guide, family filter or layout destination.
  const previews = $('motionPreviews');
  function filterPreviews() {
    if (!previews) return [];
    const terms = searchText(term).split(/\s+/u).filter(Boolean);
    const matches = [];
    for (const link of previews.querySelectorAll('a[data-rig]')) {
      const fields = [link.textContent, link.dataset.maker, link.dataset.rig].map(searchText);
      link.hidden = Boolean(savedOnly || family.value || tool) || !terms.every(word =>
        fields.some(field => field.includes(word) || (compact(word) && compact(field).includes(compact(word)))));
      if (!link.hidden) matches.push(link);
    }
    previews.hidden = !matches.length;
    // Keep search hits below the input even when filtering from the home page.
    if (terms.length) {
      if (previews.nextElementSibling !== grid) grid.before(previews);
    } else {
      const intro = document.querySelector('.gallery-intro');
      if (intro.nextElementSibling !== previews) intro.after(previews);
    }
    return matches;
  }
  function render() {
    const copy = favoriteText[lang.language];
    savedLabel.textContent = copy.saved;
    savedCount.textContent = String(favorites.size);
    savedFilter.setAttribute('aria-pressed', String(savedOnly));
    if (temporary && $('gallerySaveNotice').textContent !== copy.temporary) $('gallerySaveNotice').textContent = copy.temporary;
    if (state !== 'ready') {
      jumps.refresh(false);
      $('galleryStatus').textContent = message(state === 'loading' ? 'gallery.loading' : 'gallery.error');
      return;
    }
    const pool = savedOnly ? rows.filter(row => favorites.has(row.id)) : rows;
    const candidates = filterMachines(pool, {query: term, family: family.value, language: lang.language, translate});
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
      if (!cards.has(row.id)) cards.set(row.id, buildMachineCard(row, {document, current: window.location.href, translate, message, onFavorite: toggleFavorite}));
      const {item, pin, localize} = cards.get(row.id), saved = favorites.has(row.id);
      localize(lang.language);
      if (pin.getAttribute('aria-pressed') !== String(saved)) pin.setAttribute('aria-pressed', String(saved));
      const title = saved ? copy.remove : copy.save;
      if (pin.title !== title) pin.title = title;
      return item;
    });
    const active = document.activeElement;
    const previewsFound = filterPreviews();
    $('galleryEmpty').hidden = visible.length !== 0 || previewsFound.length !== 0;
    if (!visible.length) {
      $('galleryEmptyTitle').textContent = savedOnly ? (favorites.size ? copy.none : copy.empty) : message('gallery.empty_title');
      $('galleryEmptyHint').hidden = savedOnly && favorites.size > 0;
      $('galleryEmptyHint').textContent = savedOnly ? copy.hint : message('gallery.empty');
    }
    // Every filter preserves catalog order. Never detach a surviving card.
    const keep = new Set(visible);
    let removed = -1;
    [...grid.children].forEach((item, index) => {
      if (keep.has(item)) return;
      if (item.contains(active)) removed = index;
      grid.removeChild(item);
    });
    visible.forEach((item, index) => {
      if (item !== grid.children[index]) grid.insertBefore(item, grid.children[index] ?? null);
    });
    if (removed >= 0) {
      const neighbor = visible[Math.min(removed, visible.length - 1)];
      (cardAction(neighbor, actionOf(active)) ?? $('galleryEmptyReset')).focus();
    } else if (active === $('galleryEmptyReset') && visible.length) {
      visible[0].children[0].focus();
    }
    const status = !filtered.length && previewsFound.length
      ? previewsFound.map(link => link.querySelector('.motion-name').textContent.replace(/\s+/gu, ' ')).join(' · ')
      : message('gallery.count', {0: filtered.length, 1: rows.length});
    if ($('galleryStatus').textContent !== status) $('galleryStatus').textContent = status;
    $('galleryReset').disabled = !term && !family.value && !tool && !savedOnly;
    jumps.refresh(visible.length > 1);
  }
  function families() {
    const selected = requestedFamily ?? family.value;
    const all = document.createElement('option'); all.value = ''; all.textContent = message('gallery.all_families');
    family.replaceChildren(all); family.dataset.i18n = 'off';
    const options = new Map(rows.map(row => [row.family, row.familyLabel]));
    for (const [id, label] of [...options].sort((a, b) => a[1].localeCompare(b[1]))) {
      const option = document.createElement('option'); option.value = id; option.textContent = label; family.append(option);
    }
    family.value = options.has(selected) ? selected : '';
    requestedFamily = null;
  }
  // Write on departure, not on every keystroke or scroll. A click identifies
  // the exact link even in browsers that leave focus elsewhere on touch.
  const focusIds = [...controls, 'galleryEmptyReset'];
  function remember(target, leavingCard = false) {
    if (state !== 'ready') return;
    const index = [...grid.children].findIndex(item => item.contains(target));
    pending = {path: new URL(window.location.href).pathname, query: term, family: family.value, tool, savedOnly, y: window.scrollY};
    if (index >= 0) {
      pending.id = grid.children[index].children[0].dataset.machine;
      pending.index = index;
      pending.action = actionOf(target);
      pending.top = target.getBoundingClientRect().top;
    } else {
      pending.control = focusIds.find(id => $(id) === target);
      if (target === search) pending.selection = [search.selectionStart, search.selectionEnd, search.selectionDirection];
    }
    // Keep ordinary departures and arbitrary unmatched input in memory only.
    // Only a matching, explicitly followed card has a one-use return entry.
    if (leavingCard && index >= 0) updateEntry();
  }
  function restore(persisted = false) {
    if (state !== 'ready' || !pending) return;
    const view = pending, active = document.activeElement;
    const waiting = arrival || watchReturnInput(window);
    arrival = null;
    pending = null;
    updateEntry();
    if (!persisted && active && active !== document.body) { waiting.abort(); return; }
    // Wait for the filtered grid and native history scrolling. A changed
    // column count or saved list can move the same link by several rows.
    window.requestAnimationFrame(() => {
      if (waiting.signal.aborted) return;
      waiting.abort();
      if (active !== document.activeElement || term !== view.query || savedOnly !== view.savedOnly
        || family.value !== view.family || tool !== view.tool) return;
      let target, y = view.y;
      if (registered.has(view.id) && Number.isInteger(view.index) && view.index >= 0) {
        const item = cards.get(view.id)?.item;
        const neighbor = grid.children[Math.min(view.index, grid.children.length - 1)];
        target = cardAction(item && grid.contains(item) ? item : neighbor, view.action) ?? $('galleryEmptyReset');
        y = returnScrollY(window, target, view.top);
      } else if (focusIds.includes(view.control)) {
        target = $(view.control);
      }
      target?.focus({preventScroll: true});
      if (target === search && Array.isArray(view.selection)) {
        const [start, end, direction] = view.selection;
        if (Number.isInteger(start) && Number.isInteger(end)) search.setSelectionRange(start, end, direction);
      }
      if (Number.isFinite(y) && y !== window.scrollY) window.scrollTo({top: y, behavior: 'instant'});
      jumps.schedule();
    });
  }
  grid.addEventListener('click', event => {
    if (event.defaultPrevented || event.button > 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a');
    if (link && (!link.target || link.target === '_self') && grid.contains(link)) remember(link, true);
  });
  window.addEventListener('pagehide', () => {
    if (!pending) remember(document.activeElement);
    jumps.leave();
  });

  async function load() {
    const request = ++sequence; state = 'loading';
    $('galleryError').hidden = true; $('galleryEmpty').hidden = true; grid.setAttribute('aria-busy', 'true');
    controls.forEach(id => { $(id).disabled = true; }); $('galleryRetry').disabled = true; render();
    try {
      const response = await fetcher(galleryIndexPath, {cache: 'no-cache'});
      if (!response.ok) throw Error('Machine index unavailable');
      const next = validateGallery(await response.json());
      if (request !== sequence) return;
      cards.clear(); rows = next; state = 'ready';
      search.value = term; families();
      controls.forEach(id => { $(id).disabled = false; });
      render(); if (!pending) updateEntry();
    } catch (error) {
      if (request !== sequence) return;
      state = 'error'; grid.replaceChildren(); $('galleryError').hidden = false; render();
      console.warn('Machine collection unavailable.', error);
    } finally {
      if (request === sequence) { grid.setAttribute('aria-busy', 'false'); $('galleryRetry').disabled = false; }
    }
    restore();
  }
  function reset() {
    composing = false; savedOnly = false; tool = '';
    term = ''; search.value = ''; family.value = '';
    search.focus();
    filtersChanged();
  }
  function applySearch(event) {
    if (composing || event.isComposing || term === search.value) return;
    term = search.value;
    filtersChanged();
  }
  search.addEventListener('compositionstart', () => { composing = true; });
  search.addEventListener('compositionend', event => { composing = false; applySearch(event); });
  search.addEventListener('input', applySearch);
  $('galleryFilters').addEventListener('submit', event => {
    event.preventDefault();
    if (!composing && !event.isComposing && document.activeElement === search) {
      const first = grid.children[0]?.children[0] ?? previews?.querySelector('a:not([hidden])');
      first?.focus();
    }
  });
  family.addEventListener('change', filtersChanged);
  $('galleryReset').addEventListener('click', reset); $('galleryEmptyReset').addEventListener('click', reset); $('galleryRetry').addEventListener('click', load);
  window.addEventListener('rig-language-change', () => { links(); if (state === 'ready') families(); render(); });
  window.addEventListener('storage', event => {
    if (event.key === displayKey) applyDisplay();
    if (event.key === favoriteKey || event.key === null) syncFavorites();
  });
  window.addEventListener('pageshow', event => {
    links();
    if (event.persisted) {
      // A browser can reset autocomplete-off controls even on a cached page.
      if (pending && state === 'ready') {
        if (search.value !== term) search.value = term;
        family.value = pending.family;
      }
      syncFavorites();
      restore(true);
      jumps.schedule();
    }
  });
  await lang.ready; links(); await load();
}

if (typeof document !== 'undefined' && document.body?.hasAttribute('data-machines-gallery')) await mountGallery();
