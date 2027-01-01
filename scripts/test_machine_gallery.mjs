import {favoriteText, searchLabels, moveLabels} from '../site/viewer/locales/printer-actions.mjs';
import {setupMachineFinder} from '../site/viewer/machine-finder.mjs';
import {hasJapaneseSourceText} from './build_locales.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {machineChoices, machineFamilies, machineVendors} from '../site/viewer/machines.js';
import {chooseLanguage, languageURL, supportedLanguages} from '../site/viewer/languages.mjs';
import {createTranslator} from '../site/viewer/translation-engine.mjs';
import {sourceRevision, validateTranslations} from './build_locales.mjs';
import {gallerySchema, validateGallery, galleryMachineURL, galleryThumbnailURL, preferredPrinterURL,
  filterMachines, createMachineCard, mountGallery} from '../site/viewer/machine-gallery.mjs';

const root = fileURLToPath(new URL('../', import.meta.url)), args = process.argv.slice(2);
assert(args.length === 0 || (args.length === 1 && args[0] === '--source-only')
  || (args.length === 2 && ['--site', '--support-index'].includes(args[0])),
  'Usage: node scripts/test_machine_gallery.mjs [--source-only | --site assembled-site | --support-index actual-index.json]');
const sourceOnly = args[0] === '--source-only', site = args[0] === '--site' ? path.resolve(args[1]) : path.join(root, 'site');
const read = async relative => JSON.parse(await fs.readFile(path.join(root, relative), 'utf8'));
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const canonicalHash = map => digest(JSON.stringify(Object.fromEntries(Object.entries(map).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0))));
const [coverage, source, html, css, moduleSource] = await Promise.all([
  read('docs/MACHINE_REVIEW_COVERAGE.json'), read('localization/source.json'),
  fs.readFile(path.join(root, 'site/viewer/machines.html'), 'utf8'), fs.readFile(path.join(root, 'site/viewer/machine-gallery.css'), 'utf8'),
  fs.readFile(path.join(root, 'site/viewer/machine-gallery.mjs'), 'utf8'),
]);
const records = new Map(coverage.machines.map(row => [row.id, row]));
const available = machineChoices.filter(row => row.available !== false), unavailable = machineChoices.filter(row => row.available === false);
assert.equal(gallerySchema, 'machine-thumbnails/114', 'Keep the exact thumbnail schema');
assert.equal(records.size, available.length, 'Release coverage must include every current available machine');
assert.deepEqual(available.map(row => row.id).sort(), [...records.keys()].sort(), 'Source registrations must equal current actual model coverage, including V0 and community printers');
assert.equal(unavailable.length, 6, 'Six CAD-missing registrations stay outside the collection');

const dictionaries = Object.fromEntries(await Promise.all(supportedLanguages.filter(language=>!['en','ja'].includes(language)).map(async language=>[language,await read('localization/'+language+'.json')])));
const definitions = Object.fromEntries(Object.entries(source.entries).map(([id, entry]) => [id, {...entry, revision: sourceRevision(entry)}]));
const translator = createTranslator(definitions, {dictionaries: new Map(Object.entries(dictionaries).map(([language, locale]) => [language,
  Object.fromEntries(Object.entries(locale.messages).map(([id, record]) => [id, [record.source_revision, record.text]]))]))});
const galleryIDs = Object.keys(source.entries).filter(id => id.startsWith('gallery.') || id === 'ui.machines');
assert.equal(galleryIDs.length, 33);
for (const language of supportedLanguages) {
  const label = id => translator.formatMessage(id, {}, language);
  assert.equal(searchLabels[language], label('gallery.find_printer'));
  for (const key of ['saved', 'save', 'remove', 'empty', 'hint', 'none', 'temporary'])
    assert.equal(favoriteText[language][key], label('gallery.favorite_' + key));
  assert.deepEqual(moveLabels[language], [label('ui.gcode_previous_move'), label('ui.gcode_next_move')]);
  if (language === 'zh-Hans' || language === 'zh-Hant') {
    for (const id of ['ui.lift_off_tophat_hinges', 'ui.cat_flap_lift_off_hinges']) {
      const name = translator.translate(source.entries[id].en, language);
      assert.equal(name, label(id));
      assert.match(name, /Lift-Off/u);
    }
  }
}
assert.deepEqual(validateTranslations({schema_version: 1, source_language: 'en', entries: Object.fromEntries(galleryIDs.map(id => [id, source.entries[id]]))},
  Object.fromEntries(Object.entries(dictionaries).map(([language, locale]) => [language, {...locale, messages: Object.fromEntries(galleryIDs.map(id => [id, locale.messages[id]]))}]))), [], 'All gallery translations have current revisions and preserved arguments');
for (const id of [...galleryIDs, 'ui.printer', 'ui.toolhead', 'ui.gantry', 'ui.just_for_fun', 'ui.support_index', 'ui.dark_mode', 'text.1085']) {
  for (const language of supportedLanguages) {
    const text = translator.formatMessage(id, {0: 'VORON Trident 350', 1: String(available.length)}, language);
    assert(text && text !== id && !/\{\d+\}/u.test(text), id + ' in ' + language);
    if (language !== 'ja') assert(!hasJapaneseSourceText(text,language), 'No untranslated Japanese: ' + id + ' in ' + language);
  }
}
assert.equal(chooseLanguage({}), 'en'); assert.equal(chooseLanguage({query: 'ko-KR', stored: 'ru'}), 'ko');
assert.equal(chooseLanguage({query: 'invalid', stored: 'es-MX'}), 'es');
assert.match(html, /<html lang="en">/u); assert.match(html, /data-machines-gallery/u);
assert.match(html, /href="\.\/machines\.html" aria-current="page"[^>]*data-i18n-id="ui\.machines"/u);
const nav = html.match(/<nav\b[^>]*>([\s\S]*?)<\/nav>/u)[1];
assert.deepEqual([...nav.matchAll(/data-i18n-id="([^"]+)"/gu)].map(match => match[1]), ['ui.machines', 'ui.printer', 'ui.toolhead', 'ui.gantry', 'ui.just_for_fun', 'ui.support_index']);
for (const contract of [/id="galleryStatus" role="status" aria-live="polite" aria-atomic="true"/u,
  /<button type="button" id="gallerySaved" aria-pressed="false" aria-controls="machineGrid"[^>]*disabled/u,
  /id="gallerySaveNotice" role="status"/u,
  /id="galleryError"[^>]*role="alert" hidden/u, /id="galleryEmpty"[^>]*hidden/u,
  /id="machineGrid"[^>]*aria-busy="true"/u, /<label[^>]*for="machineSearch"/u, /<label[^>]*for="machineFamily"/u]) assert.match(html, contract);
assert.match(css, /\.language-picker select\s*\{[^}]*color-scheme:dark/u, 'Keep the native language menu readable in the dark gallery header in both themes');
assert.match(css, /:root\[data-theme=dark\]/u); assert.match(css, /prefers-reduced-motion/u); assert.match(css, /:focus-visible/u);
assert.match(css, /@media\(max-width:480px\)/u); assert.match(css, /grid-template-columns:minmax\(0,1fr\)/u);
assert.match(css, /\.machine-save\s*\{[^}]*width:44px/u);
assert.match(css, /\.machine-save\s*\{[^}]*min-height:44px/u);
assert.match(css, /\.gallery-jump\s*\{[^}]*position:sticky[^}]*safe-area-inset-bottom[^}]*pointer-events:none/u);
assert.match(css, /\.gallery-find,\.gallery-resume\s*\{[^}]*min-height:44px/u);
assert.match(css, /\.gallery-resume::after\s*\{[^}]*chevron-down\.svg/u);
assert(!/\p{Extended_Pictographic}/u.test(html + css + moduleSource), 'No emoji UI icons');
assert(!/rel=["'](?:preload|modulepreload)["']/u.test(html), 'The gallery never preloads CAD or thumbnails');
assert(!/innerHTML|insertAdjacentHTML/u.test(moduleSource), 'Catalog strings use text nodes');

// Audit the actual import graph too: the small shared registry must not pull a
// model loader, controller, Three.js, or a workspace bootstrap into this page.
const visited = new Set();
async function imports(file) {
  if (visited.has(file)) return; visited.add(file);
  assert(!/(?:workspace-ui|workspace-router|three|model-loader|configuration-model|head-assembly|bootstrap)\.(?:m?js)$/u.test(file), 'No 3D preload: ' + file);
  const text = await fs.readFile(file, 'utf8');
  for (const match of text.matchAll(/(?:^(?:import|export)[^\n;]*?\bfrom\s*|^import\s*)(['"])([^'"]+)\1/gmu)) {
    if (!match[2].startsWith('.')) { assert(!/three|https?:/u.test(match[2]), file + ': ' + match[2]); continue; }
    const target = path.resolve(path.dirname(file), match[2].split('?')[0]);
    if (/\.(?:mjs|js)$/u.test(target)) await imports(target);
  }
}
await imports(path.join(root, 'site/viewer/machine-gallery.mjs'));
for (const loaded of ['i18n.mjs', 'display-preferences.mjs', ...supportedLanguages.filter(language=>!['en','ja'].includes(language)).map(language=>'locales/'+language+'.mjs')])
  await imports(path.join(root, 'site/viewer', loaded));

// Fixture records isolate source behavior. They are never written as assets,
// and a source-only pass explicitly does not qualify actual thumbnail delivery.
const fixture = {schema: gallerySchema, machines: available.map(row => {
  const reviewed = records.get(row.id), companions = reviewed.companion_sha256 || {};
  return {id: row.id, label: row.label, family: row.family, size: row.size, page: row.page, thumbnail: row.id + '.webp',
    width: 640, height: 480, thumbnail_bytes: 1, thumbnail_sha256: 'a'.repeat(64),
    model_pins: [{model_sha256: reviewed.model_sha256, stored_model_sha256: reviewed.stored_model_sha256,
      companion_sha256: companions, companions_sha256: canonicalHash(companions)}]};
})};
const rows = validateGallery(fixture), current = 'https://example.test/3d-print-rig/viewer/machines.html?lang=en&configuration=unrelated#gallery';
for (const row of rows) {
  assert.equal(row.familyLabel, machineFamilies[row.family]); assert.equal(row.vendorLabel, machineVendors[row.vendor]);
  for (const language of supportedLanguages) {
    const url = new URL(galleryMachineURL(row, current, language));
    assert.equal(url.pathname, new URL(row.page, current).pathname); assert.equal(url.searchParams.get('machine'), row.id);
    assert.equal(url.searchParams.get('lang'), language); assert.deepEqual([...url.searchParams.keys()].sort(), ['lang', 'machine']); assert.equal(url.hash, '');
    const imageURL = new URL(galleryThumbnailURL(row, current));
    assert.equal(imageURL.pathname, '/3d-print-rig/assets/machines/' + row.id + '.webp');
    assert.equal(imageURL.searchParams.get('v'), row.thumbnail_sha256.slice(0, 20), 'Image URL pins the current thumbnail revision');
    assert.deepEqual([...imageURL.searchParams.keys()], ['v']);
  }
  assert(filterMachines(rows, {query: row.id}).some(result => result.id === row.id));
  assert(filterMachines(rows, {query: String(row.size)}).some(result => result.id === row.id));
  assert(filterMachines(rows, {query: row.vendorLabel}).some(result => result.id === row.id));
}
assert.equal(filterMachines(rows, {query: 'not-a-registered-printer'}).length, 0);
for (const family of new Set(rows.map(row => row.family))) assert.deepEqual(filterMachines(rows, {family}), rows.filter(row => row.family === family));
const trident = rows.find(row => row.id === 'siboor_trident_350');
assert(filterMachines(rows, {query: '  SIBOOR   350 ', family: 'trident'}).includes(trident));
assert.equal(filterMachines(rows, {query: 'SIBOOR', family: 'annex_k1'}).length, 0);
assert.equal(filterMachines([{...trident, label: 'Máquina de prueba'}], {query: 'maquina'}).length, 1);
for (const language of supportedLanguages) {
  const remembered = new URL(trident.page, current); remembered.search = '?machine=' + trident.id + '&configuration=actual_saved_selection&rgb=1'; remembered.hash = '#assembly';
  const link = new URL(preferredPrinterURL(current, remembered.href, language));
  assert.equal(link.searchParams.get('lang'), language); assert.equal(link.searchParams.get('configuration'), 'actual_saved_selection');
  assert.equal(link.searchParams.get('rgb'), '1'); assert.equal(link.hash, '#assembly');
  for (const invalid of ['javascript:alert(1)', 'https://external.test/viewer/?machine=' + trident.id,
    './toolheads.html?machine=' + trident.id, './trident.html?machine=unknown', './?machine=' + unavailable[0].id,
    'https://user:pass@example.test/3d-print-rig/viewer/' + trident.page.slice(2) + '?machine=' + trident.id]) {
    const fallback = new URL(preferredPrinterURL(current, invalid, language));
    assert.equal(fallback.pathname, '/3d-print-rig/viewer/'); assert.equal(fallback.searchParams.get('lang'), language); assert(!fallback.searchParams.has('machine'));
  }
}
for (const mutate of [index => {index.schema = 'old'}, index => {index.machines.pop()}, index => {index.machines[1] = index.machines[0]},
  index => {index.machines[0].id = unavailable[0].id}, index => {index.machines[0].family = 'wrong'}, index => {index.machines[0].size += 1},
  index => {index.machines[0].page = 'javascript:alert(1)'}, index => {index.machines[0].thumbnail = '../other.webp'},
  index => {index.machines[0].thumbnail_bytes = 0}, index => {index.machines[0].thumbnail_sha256 = 'bad'},
  index => {index.machines[0].width = 1}, index => {index.machines[0].height = 240},
  index => {Object.assign(index.machines[0], {width: 320, height: 240})}, index => {index.machines[0].model_pins = []},
  index => {index.machines[0].model_pins[0].model_sha256 = 'bad'}]) {
  const index = structuredClone(fixture); mutate(index); assert.throws(() => validateGallery(index));
}
for (const value of ['https://external.test/model.webp', '//external.test/model.webp', 'data:image/png;base64,abc', '../evil.webp', 'x.webp?url=evil'])
  assert.throws(() => galleryThumbnailURL({...trident, thumbnail: value}, current));
assert.throws(() => galleryMachineURL({...trident, page: './trident.html?configuration=bogus'}, current));

class Element extends EventTarget {
  constructor(tag) { super(); this.tagName = tag.toUpperCase(); this.children = []; this.attrs = new Map(); this.dataset = {}; this.value = ''; this._text = ''; this.hidden = false; }
  append(...children) {
    for (const child of children) {
      if (child.tagName === 'FRAGMENT') this.append(...child.children);
      else { child.parentElement = this; this.children.push(child); }
    }
  }
  replaceChildren(...children) { this.children = []; this._text = ''; this.append(...children); }
  set textContent(text) { this._text = String(text); this.children = []; }
  get textContent() { return this._text + this.children.map(child => child.textContent || '').join(''); }
  setAttribute(key, value) { this.attrs.set(key, String(value)); }
  getAttribute(key) { return this.attrs.get(key) ?? null; }
  hasAttribute(key) { return this.attrs.has(key); }
  removeAttribute(key) { this.attrs.delete(key); }
  removeChild(child) {
    const index = this.children.indexOf(child);
    assert(index >= 0, 'Removed node must be a child');
    this.children.splice(index, 1);
    if (this.doc && child.contains(this.doc.activeElement)) this.doc.activeElement = null;
    return child;
  }
  contains(node) { return !!node && descendants(this).includes(node); }
  querySelector(selector) {
    if (selector === 'h3') return descendants(this).find(child => child.tagName === 'H3') ?? null;
    const match = /^\[([\w-]+)\]$/u.exec(selector); assert(match, 'Fixture selector contract: ' + selector);
    return descendants(this).slice(1).find(child => child.attrs.has(match[1])) ?? null;
  }
  insertBefore(child, reference) {
    const index = reference === null ? this.children.length : this.children.indexOf(reference);
    assert(index >= 0, 'Reference must be a child'); this.children.splice(index, 0, child); return child;
  }
  focus(options) {
    this.focused = true;
    this.focusOptions = options;
    if (this.doc) this.doc.activeElement = this;
  }
  set src(value) { this._src = value; this.srcWrites = (this.srcWrites ?? 0) + 1; }
  get src() { return this._src; }
  getBoundingClientRect() { return {top: this.top ?? 0, height: this.height ?? 44}; }
  setSelectionRange(start, end, direction) {
    this.selectionStart = start; this.selectionEnd = end; this.selectionDirection = direction;
  }
}
const descendants = node => [node, ...node.children.flatMap(descendants)];
const click = button => button.dispatchEvent(new Event('click'));
function environment(search = '') {
  const window = new EventTarget(); window.location = {href: current.split('?')[0] + search};
  const entries = [], frames = [];
  window.history = {state: null, replaceState(state, _title, url) {
    this.state = structuredClone(state);
    window.location.href = new URL(url, window.location.href).href;
    entries.push(window.location.href);
  }};
  window.scrollY = 0; window.innerHeight = 720;
  window.scrollTo = ({top}) => { window.scrollY = Math.max(0, top); };
  window.requestAnimationFrame = callback => frames.push(callback);
  const paint = () => frames.splice(0).forEach(callback => callback());
  window.sessionStorage = {getItem() { return null; }};
  const storage = new Map();
  window.localStorage = {getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, String(value))};
  const ids = Object.fromEntries(['machineSearch', 'machineFamily', 'galleryReset', 'galleryStatus', 'galleryError', 'galleryEmpty', 'machineGrid',
    'gallerySaved', 'gallerySaveNotice', 'galleryEmptyTitle', 'galleryEmptyHint',
    'galleryRetry', 'galleryEmptyReset', 'galleryFilters', 'galleryAll', 'galleryAssembly', 'galleryMap', 'workspacePrinterLink'].map(id => [id, new Element(id === 'machineGrid' ? 'ul' : 'div')]));
  const header = new Element('div'), nav = new Element('nav');
  const jumps = {};
  ids.machineGrid.before = button => { jumps.resume = button; };
  ids.machineGrid.after = dock => { [jumps.find] = dock.children; };
  const links = ['./machines.html', './toolheads.html', './gantries.html', '../fun/', '../support/', './art/credits.html'].map(href => {const link = new Element('a'); link.href = new URL(href, window.location.href).href; return link;});
  nav.append(...links);
  const document = {documentElement: {lang: 'en'}, getElementById: id => ids[id], createElement: tag => Object.assign(new Element(tag), {doc: document}), createDocumentFragment: () => new Element('fragment'),
    createElementNS: (namespace, tag) => { assert.equal(namespace, 'http://www.w3.org/2000/svg'); return new Element(tag); },
    querySelector: selector => selector === '.header-actions' ? header : nav, querySelectorAll: () => links, title: ''};
  let language = chooseLanguage({query: new URL(window.location.href).searchParams.get('lang')});
  const lang = {get language() { return language; }, ready: Promise.resolve(),
    setLanguage(value) {language = value; window.location.href = languageURL(window.location.href, value); window.dispatchEvent(new Event('rig-language-change')); }};
  const theme = new Element('button');
  const services = [{setupLanguage: () => lang, translate: translator.translate, formatMessage: translator.formatMessage},
    {setupHeaderThemeToggle: () => theme, applyDisplay: () => {}, displayKey: '3d-print-rig-display-v1'}];
  for (const element of Object.values(ids)) element.doc = document;
  return {window, document, ids, links, lang, theme, services, storage, entries, paint, jumps};
}

for (const language of supportedLanguages) {
  const env = environment('?lang=' + language + '&q=SIBOOR&family=trident');
  let requests = 0, release;
  const response = new Promise(resolve => { release = resolve; });
  const mounted = mountGallery({...env, fetcher: async url => {requests++; assert.equal(url, '../assets/machines/index.json'); return response; }});
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(env.ids.machineGrid.getAttribute('aria-busy'), 'true'); assert.equal(env.ids.machineSearch.disabled, true);
  assert.equal(env.ids.gallerySaved.disabled, true);
  assert.equal(env.ids.machineSearch.value, 'SIBOOR', 'Legacy inbound search still works');
  assert(!new URL(env.window.location.href).searchParams.has('q'), 'Strip legacy search before fetching the list');
  assert.equal(env.ids.galleryStatus.textContent, translator.formatMessage('gallery.loading', {}, language));
  assert(env.jumps.find.hidden && env.jumps.resume.hidden);
  release({ok: true, json: async () => structuredClone(fixture)}); await mounted;
  assert.equal(requests, 1, 'Only the static index is fetched'); assert.equal(env.ids.machineGrid.getAttribute('aria-busy'), 'false');
  assert.equal(env.ids.machineSearch.disabled, false); assert.equal(env.ids.galleryEmpty.hidden, true);
  assert.equal(env.ids.gallerySaved.disabled, false);
  assert(env.ids.machineGrid.children.length > 0 && env.ids.machineGrid.children.length < available.length);
  for (const card of env.ids.machineGrid.children) {
    const image = descendants(card).find(node => node.tagName === 'IMG');
    assert.equal(image.loading, 'lazy'); assert.equal(image.decoding, 'async'); assert.equal(image.width, 640); assert.equal(image.height, 480);
    assert(image.alt.includes('350') || image.alt.includes('300')); assert.equal(new URL(card.children[0].href).searchParams.get('lang'), language);
  }
  for (const link of env.links) assert.equal(new URL(link.href).searchParams.get('lang'), language);
  const image = descendants(env.ids.machineGrid.children[0]).find(node => node.tagName === 'IMG');
  image.dispatchEvent(new Event('error'));
  assert(descendants(env.ids.machineGrid.children[0]).some(node => node.textContent === translator.formatMessage('gallery.preview_error', {}, language)));
  assert(!descendants(env.ids.machineGrid.children[0]).some(node => node.tagName === 'IMG'), 'No substitute image after a preview error');
  env.ids.machineSearch.value = 'no-such-model'; env.ids.machineSearch.dispatchEvent(new Event('input'));
  assert.equal(env.ids.machineGrid.children.length, 0); assert.equal(env.ids.galleryEmpty.hidden, false);
  assert(!new URL(env.window.location.href).searchParams.has('q'));
  assert(!env.entries.some(url => url.includes('no-such-model')));
  env.ids.galleryEmptyReset.dispatchEvent(new Event('click')); assert.equal(env.ids.machineGrid.children.length, available.length);
  assert.equal(env.ids.machineSearch.focused, true); assert.equal(env.ids.galleryReset.disabled, true);
  assert(!new URL(env.window.location.href).searchParams.has('q')); assert(!new URL(env.window.location.href).searchParams.has('family'));
  const first = env.ids.machineGrid.children.find(item => descendants(item).some(node => node.tagName === 'IMG'));
  const thumb = descendants(first).find(element => element.tagName === 'IMG');
  const failedPreview = env.ids.machineGrid.children.find(item => descendants(item).some(node => node.className === 'preview-error'));
  assert(failedPreview, 'Filtering retains the existing preview error');
  for (const next of [...supportedLanguages, ...supportedLanguages.toReversed(), language]) {
    env.lang.setLanguage(next);
    assert.equal(env.ids.machineGrid.children.length, available.length);
    for (const card of env.ids.machineGrid.children) assert.equal(new URL(card.children[0].href).searchParams.get('lang'), next);
    assert.equal(env.theme.getAttribute('aria-label'), translator.formatMessage('ui.dark_mode', {}, next));
    assert(env.ids.machineGrid.children.includes(first));
    assert.equal(descendants(first).find(element => element.tagName === 'IMG'), thumb);
    assert.equal(thumb.srcWrites, 1, 'Language changes must not reload the thumbnail');
    assert(descendants(failedPreview).some(node => node.textContent === translator.formatMessage('gallery.preview_error', {}, next)));
  }
}
// All registered gallery entries have a corresponding room-planning entry.
const planner = await read('site/layout/layout-catalog.json');
assert.deepEqual(planner.machines.map(m => m.id).sort(), rows.map(m => m.id).sort());
const printed = ['250','300','350'].flatMap(size => ['voron_trident_' + size, 'voron_v24_' + size + '_printed']);
const guideIds = [...printed, 'voron_v02_120', 'voron_v02r1_120'].sort();
const mapIds = [...printed, ...['250','300','350'].map(size => 'voron_v24_' + size + '_ldo_cnc')].sort();
for (const language of supportedLanguages) {
  const env = environment('?tool=assembly&analytics=off&lang=' + language);
  await mountGallery({...env, fetcher: async () => ({ok:true, json:async () => fixture})});
  const {galleryAssembly, galleryAll, galleryMap, galleryReset, machineGrid, machineSearch} = env.ids;
  const found = () => machineGrid.children.map(li => li.children[0].dataset.machine).sort();
  assert.deepEqual(found(), guideIds);
  assert.equal(galleryAssembly.getAttribute('aria-pressed'), 'true');
  assert.equal(galleryAssembly.textContent, translator.formatMessage('assembly.workbench.title', {}, language) + '8');
  const initial = machineGrid.children[0];
  click(galleryMap);
  assert.deepEqual(found(), mapIds);
  assert.equal(new URL(env.window.location.href).searchParams.get('tool'), 'map');
  assert.equal(galleryMap.textContent, translator.formatMessage('source.map.1', {}, language) + '9');
  click(galleryAll);
  assert(machineGrid.children.includes(initial), 'Filtering reuses cards and images in the same language');
  for (const li of machineGrid.children) {
    const id = li.children[0].dataset.machine;
    assert.equal(new URL(li.children[0].href).searchParams.get('analytics'), 'off');
    if (printed.includes(id)) {
      const title = descendants(li).find(node => node.tagName === 'H3').textContent;
      assert(!title.includes('R2standard'));
      if (language === 'ja') assert(title.includes('標準プリント構造'));
    }
    const [card, pin, ...links] = li.children;
    assert.equal(card.tagName, 'A');
    assert.equal(pin.tagName, 'BUTTON'); assert.equal(pin.type, 'button');
    assert.equal(pin.getAttribute('data-favorite'), id);
    assert.equal(pin.getAttribute('aria-pressed'), 'false');
    assert(pin.getAttribute('aria-label').includes(descendants(card).find(node => node.tagName === 'H3').textContent));
    assert.equal(pin.children[0].getAttribute('aria-hidden'), 'true');
    assert.equal(descendants(li).filter(node => node.tagName === 'BUTTON').length, 1);
    for (const link of [card, ...links]) {
      assert.equal(link.tagName, 'A');
      assert(!descendants(link).some(node => node.tagName === 'BUTTON'), 'A bookmark must never be nested in a link');
    }
    const actions = links.map(a => a.dataset.tool);
    assert.deepEqual(actions, [...(guideIds.includes(id) ? ['assembly'] : []), ...(mapIds.includes(id) ? ['map'] : []), 'layout']);
    for (const a of links) {
      const url = new URL(a.href);
      assert.equal(url.origin, new URL(current).origin);
      assert.equal(url.searchParams.get('lang'),language);
      assert.equal(url.searchParams.get('analytics'),'off');
      const layout = a.dataset.tool === 'layout', v0 = id.startsWith('voron_v02');
      assert.equal(url.pathname, '/3d-print-rig/' + (layout ? 'layout/' : v0 ? 'viewer/v0.html' : 'viewer/source-map.html'));
      assert.equal(url.searchParams.get(layout ? 'catalog' : 'machine'), id);
      assert.equal(url.searchParams.get('view'), a.dataset.tool === 'assembly' && !v0 ? 'assembly' : null);
      assert.equal(url.searchParams.get('assembly'), v0 && !layout ? '1' : null);
    }
  }
  click(galleryAssembly);
  for (const q of ['Ｖ２．４ ３５０ｍｍ', 'v24 350mm', 'v2-4 350 mm']) {
    machineSearch.value=q; machineSearch.dispatchEvent(new Event('input'));
    assert.deepEqual(found(), ['voron_v24_350_printed']);
  }
  machineSearch.value='CNC'; machineSearch.dispatchEvent(new Event('input'));
  assert.equal(env.ids.galleryEmpty.hidden,false);
  click(galleryMap);assert.equal(found().length,3);
  click(galleryReset);
  assert.equal(found().length,available.length);
  assert.equal(galleryAll.getAttribute('aria-pressed'),'true');
  assert.equal(new URL(env.window.location.href).search,'?analytics=off&lang='+language);
}
const favoriteKey = '3d-print-rig:favorite-machines:v1', cnc = 'voron_v24_350_ldo_cnc';
const mountFixture = env => mountGallery({...env, fetcher: async () => ({ok: true, json: async () => fixture})});
// A change in orientation moves the same accessible control between the
// counters and the desktop dock. It must keep its label and return target.
{
  const env = environment('?analytics=off&lang=en'), media = new EventTarget();
  media.matches = true;
  env.window.matchMedia = query => {
    assert.match(query, /max-width: 620px.*min-height: 420px/u);
    return media;
  };
  const counts = new Element('div');
  counts.append(env.ids.gallerySaved, env.ids.galleryStatus);
  let desktop;
  env.ids.machineGrid.after = dock => {
    if (dock.parentElement === counts) counts.removeChild(dock);
    desktop = dock;
  };
  await mountFixture(env);
  const dock = counts.children[2], find = dock.children[0];
  assert.equal(find.getAttribute('aria-label'), 'Find a machine');
  assert.equal(find.getAttribute('aria-controls'), 'galleryFilters');
  assert.equal(desktop, undefined);
  media.matches = false;
  media.dispatchEvent(new Event('change'));
  assert.equal(desktop, dock);
  assert.equal(counts.children.length, 2);
  media.matches = true;
  media.dispatchEvent(new Event('change'));
  assert.equal(counts.children[2].children[0], find);
}
const pinFor = (env, id) => env.ids.machineGrid.children.find(item => item.children[0].dataset.machine === id).querySelector('[data-favorite]');
// Node EventTarget has no bubbling or layout. Model the nested click target
// and supply viewport positions before and after the filtered grid is laid out.
function follow(env, link, modifiers = {}) {
  const event = Object.assign(new Event('click', {cancelable: true}), {button: 0, ...modifiers});
  Object.defineProperty(event, 'target', {value: {closest: selector => selector === 'a' ? link : null}});
  env.ids.machineGrid.dispatchEvent(event);
  assert(!event.defaultPrevented, 'Keep native link navigation');
}
function reopen(env, sameEntry = true) {
  const url = new URL(env.window.location.href), next = environment(url.search + url.hash);
  if (sameEntry) next.window.history.state = structuredClone(env.window.history.state);
  for (const [key, value] of env.storage) next.storage.set(key, value);
  return next;
}
function typeSearch(env, value) {
  env.ids.machineSearch.value = value;
  env.ids.machineSearch.dispatchEvent(new Event('input'));
}
const showCached = env => {
  env.window.dispatchEvent(Object.assign(new Event('pageshow'), {persisted: true}));
  env.paint();
};

// The floating action never scrolls on its own. Only an explicit click samples
// the card positions, and the return trip measures the resulting layout again.
function scrollGallery(env, y) {
  env.window.scrollY = y;
  env.ids.galleryFilters.top = 240 - y;
  env.ids.machineGrid.top = 540 - y;
  env.window.dispatchEvent(new Event('scroll'));
  env.paint();
}
{
  const env = environment('?analytics=off&lang=en#catalog'), {window, document, ids, jumps, entries, storage} = env;
  const other = {navigation: {position: 3}};
  window.history.state = other;
  await mountFixture(env);
  const {find, resume} = jumps, {galleryFilters, machineGrid, machineSearch} = ids;
  for (const [button, controls] of [[find, 'galleryFilters'], [resume, 'machineGrid']]) {
    assert.equal(button.type, 'button');
    assert.equal(button.getAttribute('aria-controls'), controls);
  }
  scrollGallery(env, 0);
  assert(find.hidden && resume.hidden);
  scrollGallery(env, 370);
  assert(find.hidden, 'The counts and saved filter are still on screen');
  const item = machineGrid.children.find(li => li.children[0].dataset.machine === 'voron_v24_350_printed');
  const link = item.children.find(node => node.dataset.tool === 'map');
  link.top = 217;
  link.focus();
  let reads = 0;
  const rect = machineGrid.getBoundingClientRect.bind(machineGrid);
  machineGrid.getBoundingClientRect = () => { reads++; return rect(); };
  for (let n = 0; n < 8; n++) window.dispatchEvent(new Event('scroll'));
  scrollGallery(env, 4300);
  assert.equal(reads, 1, 'Coalesce scroll events into one visibility check per frame');
  assert(!find.hidden && resume.hidden);
  assert.equal(window.scrollY, 4300);
  assert.equal(document.activeElement, link);
  find.focus();
  scrollGallery(env, 370);
  assert(!find.hidden && document.activeElement === find, 'Do not hide a focused shortcut while scrolling');
  link.focus();
  find.dispatchEvent(new Event('blur'));
  env.paint();
  assert(find.hidden);
  scrollGallery(env, 4300);
  find.focus();
  find.dispatchEvent(Object.assign(new Event('focus'), {relatedTarget: link}));
  click(find);
  assert.equal(document.activeElement, galleryFilters);
  assert.equal(galleryFilters.focusOptions.preventScroll, true);
  assert(!machineSearch.focused, 'A pointer jump must not summon a software keyboard');
  assert.equal(window.scrollY, 228);
  scrollGallery(env, window.scrollY);
  assert(find.hidden && !resume.hidden);
  for (const language of supportedLanguages) {
    env.lang.setLanguage(language);
    assert.equal(find.textContent, translator.formatMessage('gallery.search', {}, language));
    assert.equal(resume.textContent, translator.formatMessage('gallery.return_position', {}, language) + ' · ' + item.querySelector('h3').textContent);
    assert.equal(document.activeElement, galleryFilters);
    assert.equal(window.scrollY, 228);
  }
  link.top = 2789;
  window.dispatchEvent(new Event('resize'));
  env.paint();
  resume.focus();
  click(resume);
  assert.equal(document.activeElement, link);
  assert.equal(link.focusOptions.preventScroll, true);
  assert.equal(window.scrollY, 228 + 2789 - 217, 'Return to the same action after columns and labels change');
  assert(resume.hidden);
  assert.equal(window.history.state, other);
  assert.deepEqual(entries, []);
  assert.equal(storage.size, 0);
  assert.equal(new URL(window.location.href).hash, '#catalog');
}
{
  const env = environment(), {window, ids, jumps, document} = env;
  await mountFixture(env);
  const cards = ids.machineGrid.children.map(li => li.children[0]);
  cards[0].focus();
  for (const [index, card] of cards.entries()) {
    card.top = (index - 12) * 280 - 24;
    card.height = 260;
  }
  scrollGallery(env, 3924);
  click(jumps.find);
  assert(jumps.resume.textContent.includes(ids.machineGrid.children[12].querySelector('h3').textContent));
  cards[12].top = 1980;
  click(jumps.resume);
  assert.equal(document.activeElement, cards[12], 'Offscreen focus must not override the visible card');
  assert.equal(window.scrollY, 228 + 1980 + 24, 'Preserve the partially visible card offset');

  cards[12].top = -24;
  scrollGallery(env, 3924);
  click(jumps.find);
  assert(!jumps.resume.hidden);
  ids.machineSearch.focus();
  typeSearch(env, 'no-such-model');
  assert(jumps.find.hidden && jumps.resume.hidden);
  click(jumps.resume);
  assert.equal(document.activeElement, ids.machineSearch);
  assert.equal(window.scrollY, 228);
  typeSearch(env, cnc);
  scrollGallery(env, 1500);
  assert(jumps.find.hidden && jumps.resume.hidden, 'No shortcut with only one result');
  typeSearch(env, '');
  assert(jumps.resume.hidden, 'Restoring a removed card must not revive an old return action');
}
{
  const env = environment(), {window, storage, ids, jumps, document} = env;
  const saved = ['voron_trident_250', 'voron_trident_300', 'voron_trident_350'];
  storage.set(favoriteKey, JSON.stringify(saved));
  await mountFixture(env);
  click(ids.gallerySaved);
  scrollGallery(env, 900);
  click(jumps.find);
  const removed = ids.machineGrid.children[0].children[0].dataset.machine;
  const update = list => {
    storage.set(favoriteKey, JSON.stringify(list));
    window.dispatchEvent(Object.assign(new Event('storage'), {key: favoriteKey}));
  };
  jumps.resume.focus();
  update(saved.filter(id => id !== removed));
  assert(jumps.resume.hidden);
  assert.equal(document.activeElement, ids.galleryFilters);
  assert.equal(ids.galleryFilters.focusOptions.preventScroll, true);
  scrollGallery(env, 1100);
  click(jumps.find);
  ids.machineFamily.focus();
  update([]);
  assert(jumps.resume.hidden && jumps.find.hidden);
  assert.equal(document.activeElement, ids.machineFamily, 'Do not move focus from another control on storage changes');
  assert.equal(window.scrollY, 228);
}

for (const input of ['wheel', 'pointerdown', 'touchmove', 'keydown']) {
  const env = environment(), {window, document, jumps, ids} = env;
  await mountFixture(env);
  scrollGallery(env, 1600);
  click(jumps.find);
  assert(!jumps.resume.hidden);
  const link = ids.machineGrid.children[2].children[0];
  link.top = 404;
  follow(env, link);
  window.dispatchEvent(new Event('pagehide'));
  window.dispatchEvent(Object.assign(new Event('pageshow'), {persisted: true}));
  window.scrollY = 800;
  link.top = 580;
  const active = document.activeElement;
  assert(window.dispatchEvent(new Event(input, {cancelable: true})), 'Keep native ' + input);
  env.paint();
  assert.equal(window.scrollY, 800, 'Respect user input before history restoration: ' + input);
  assert.equal(document.activeElement, active);
  assert(!window.history.state?.machineGallery);
  assert(jumps.resume.hidden, 'Do not reuse a jump from before a cached departure');
}
{
  const origin = environment();
  await mountFixture(origin);
  typeSearch(origin, 'Trident');
  const card = origin.ids.machineGrid.children[0].children[0];
  card.top = 300;
  follow(origin, card);
  const back = reopen(origin);
  await mountGallery({...back, fetcher: async () => {
    back.window.scrollY = 110;
    back.window.dispatchEvent(new Event('wheel'));
    return {ok: true, json: async () => fixture};
  }});
  back.paint();
  assert.equal(back.ids.machineSearch.value, 'Trident', 'Restore the filters even if the user scrolls while loading');
  assert.equal(back.window.scrollY, 110);
  assert(!back.document.activeElement);
  assert(!back.window.history.state?.machineGallery);
}

for (const language of supportedLanguages) {
  const env = environment('?lang=' + language + '&analytics=off&keep=1#catalog');
  const {ids, window, storage} = env, other = {navigation: {position: 3}};
  window.history.state = structuredClone(other);
  const saved = JSON.stringify(['voron_trident_350', cnc]);
  storage.set(favoriteKey, saved);
  await mountFixture(env);
  const query = '  ＴＲＩＤＥＮＴ　３５０  ';
  typeSearch(env, query);
  ids.machineFamily.value = 'trident';
  ids.machineFamily.dispatchEvent(new Event('change'));
  click(ids.galleryMap); click(ids.gallerySaved);
  assert.equal(ids.machineGrid.children.length, 1);
  const action = ['machine', 'assembly', 'map', 'layout'][supportedLanguages.indexOf(language) % 4];
  const linkFor = item => item.children.find(node => action === 'machine' ? node.dataset.machine : node.dataset.tool === action);
  const link = linkFor(ids.machineGrid.children[0]);
  window.scrollY = 600; link.top = 237;
  for (const modified of [{ctrlKey: true}, {metaKey: true}, {shiftKey: true}, {altKey: true}, {button: 1}]) follow(env, link, modified);
  assert.deepEqual(window.history.state, other, 'Opening another tab leaves this entry alone');
  follow(env, link);
  window.dispatchEvent(new Event('pagehide'));
  assert.deepEqual(window.history.state.navigation, other.navigation);
  assert.deepEqual([...storage], [[favoriteKey, saved]], 'Search and view preferences never enter the favorites store');
  assert(env.entries.every(href => !new URL(href).searchParams.has('q') && !decodeURIComponent(href).includes('ＴＲＩＤＥＮＴ')));
  for (const node of [...env.links, ...descendants(ids.machineGrid)]) {
    for (const url of [node.src, node.href].filter(Boolean)) assert(!decodeURIComponent(url).includes('ＴＲＩＤＥＮＴ'));
  }

  const back = reopen(env);
  await mountFixture(back);
  assert.equal(back.ids.machineSearch.value, query);
  assert.deepEqual(back.window.history.state,other,'Return data is consumed once');
  const reload = reopen(env);
  reload.window.performance = {getEntriesByType: () => [{type: 'reload'}]};
  await mountFixture(reload);
  assert.equal(reload.ids.machineSearch.value, '');
  assert.deepEqual(reload.window.history.state,other);
  assert.equal(back.ids.machineFamily.value, 'trident');
  for (const key of ['gallerySaved', 'galleryMap']) assert.equal(back.ids[key].getAttribute('aria-pressed'), 'true');
  const [returned] = back.ids.machineGrid.children;
  assert.equal(returned.children[0].dataset.machine, 'voron_trident_350');
  const target = linkFor(returned);
  back.window.scrollY = 125; target.top = 490;
  back.paint();
  assert.equal(back.document.activeElement, target);
  assert.equal(target.focusOptions.preventScroll, true);
  assert.equal(back.window.scrollY, 125 + 490 - 237, 'Anchor the same action after native scrolling and reflow');
  assert.equal(back.window.location.href, window.location.href);
  click(back.ids.galleryReset);
  assert.deepEqual(back.window.history.state, other);
  assert.equal(new URL(back.window.location.href).search, '?lang=' + language + '&analytics=off&keep=1');
  assert.equal(new URL(back.window.location.href).hash, '#catalog');
  assert.equal(back.document.activeElement, back.ids.machineSearch);

  const fresh = reopen(env, false);
  await mountFixture(fresh);
  fresh.paint();
  assert.equal(fresh.ids.machineSearch.value, '');
  assert.equal(fresh.ids.gallerySaved.getAttribute('aria-pressed'), 'false');
  assert.equal(fresh.ids.machineGrid.children.length, 3, 'Only the public map and family filters carry to a new visit');
  assert(!fresh.document.activeElement);
}

{
  const env = environment(), {ids, window, document} = env;
  await mountFixture(env);
  const item = ids.machineGrid.children.at(-2), card = item.children[0];
  const image = descendants(card).find(node => node.tagName === 'IMG');
  window.scrollY = 5630; card.top = -27; card.height = 360;
  follow(env, card);
  window.dispatchEvent(new Event('pagehide'));
  window.scrollY = 4200; card.top = 306;
  showCached(env);
  assert.equal(window.scrollY, 4200 + 306 + 27, 'Retain a partially visible tall card on a cached return');
  assert.equal(document.activeElement, card);
  assert.equal(descendants(ids.machineGrid).find(node => node === image), image);
  window.scrollY = 800;
  showCached(env);
  assert.equal(window.scrollY, 800, 'A return position is applied once');
  const back = reopen(env);
  await mountFixture(back);
  back.ids.machineSearch.focus();
  back.paint();
  assert.equal(back.document.activeElement, back.ids.machineSearch, 'Do not steal focus during a delayed return');
  assert.equal(back.window.scrollY, 0);
}

{
  const env = environment(), {ids, window, document} = env;
  await mountFixture(env);
  const input = ids.machineSearch;
  input.focus();
  input.dispatchEvent(new Event('compositionstart'));
  typeSearch(env, 'uncommitted');
  const submit = () => ids.galleryFilters.dispatchEvent(new Event('submit', {cancelable: true}));
  assert(!submit()); assert.equal(document.activeElement, input);
  assert.equal(ids.machineGrid.children.length, rows.length);
  input.value = '  Ｖ２．４　３５０ｍｍ LDO CNC ';
  input.dispatchEvent(new Event('compositionend'));
  assert.equal(ids.machineGrid.children.length, 1);
  assert.equal(ids.machineGrid.children[0].children[0].dataset.machine, cnc);
  assert(!submit());
  assert.equal(document.activeElement, ids.machineGrid.children[0].children[0]);
  typeSearch(env, 'no-such-model');
  input.focus();
  input.setSelectionRange(1, 5, 'backward');
  window.dispatchEvent(new Event('pagehide'));
  assert.equal(window.history.state?.machineGallery, undefined,'Unmatched input must never enter history');
  const fresh = reopen(env);
  await mountFixture(fresh);
  assert.equal(fresh.ids.machineSearch.value, '');
  showCached(env);
  const back = env;
  assert.equal(back.ids.galleryEmpty.hidden, false);
  assert.equal(back.document.activeElement, back.ids.machineSearch);
  assert.equal(back.ids.machineSearch.value, 'no-such-model');
  assert.equal(back.ids.machineSearch.selectionStart, 1);
  assert.equal(back.ids.machineSearch.selectionEnd, 5);
  assert.equal(back.ids.machineSearch.selectionDirection, 'backward');
  for (const patch of [{path: '/other'}, {query: {}}, {family: 'trident'}, {savedOnly: 'true'}]) {
    const wrong = reopen(env);
    wrong.window.history.state = {machineGallery:{path:new URL(wrong.window.location.href).pathname, query:'invalid', family:'',tool:'',savedOnly:false,...patch}};
    await mountFixture(wrong);
    wrong.paint();
    assert.equal(wrong.ids.machineSearch.value, '');
    assert.equal(wrong.ids.machineGrid.children.length, rows.length);
  }
}
{
  const env = environment('?family=trident&tool=map'), {ids, storage, document, window} = env;
  const favorites = ['voron_trident_250', 'voron_trident_300', 'voron_trident_350'];
  storage.set(favoriteKey, JSON.stringify(favorites));
  await mountFixture(env);
  typeSearch(env, 'Trident');
  click(ids.gallerySaved);
  const middle = ids.machineGrid.children[1], map = middle.children.find(node => node.dataset.tool === 'map');
  const selectedId = middle.children[0].dataset.machine;
  const keep = favorites.filter(id => id !== selectedId);
  map.focus();
  const detached = [], remove = ids.machineGrid.removeChild.bind(ids.machineGrid);
  ids.machineGrid.removeChild = node => { detached.push(node); return remove(node); };
  const update = ids => {
    storage.set(favoriteKey, JSON.stringify(ids));
    window.dispatchEvent(Object.assign(new Event('storage'), {key: favoriteKey}));
  };
  update([selectedId]);
  env.lang.setLanguage('ja');
  update(favorites);
  assert.equal(document.activeElement, map);
  assert.equal(ids.machineGrid.children[1], middle);
  assert(!detached.includes(middle));
  assert.equal(new URL(map.href).searchParams.get('lang'), 'ja');
  follow(env, map);
  window.dispatchEvent(new Event('pagehide'));
  storage.set(favoriteKey, JSON.stringify(keep));
  ids.machineFamily.value = ''; ids.machineSearch.value = '';
  showCached(env);
  assert.equal(ids.machineSearch.value, 'Trident');
  assert.equal(ids.machineFamily.value, 'trident');
  assert.equal(ids.machineGrid.children.length, 2);
  assert.equal(document.activeElement, ids.machineGrid.children[1].children.find(node => node.dataset.tool === 'map'));
  update([]);
  assert.equal(document.activeElement, ids.galleryEmptyReset);
  update(keep);
  assert.equal(document.activeElement, ids.machineGrid.children[0].children[0]);
}

{
  const env = environment();
  env.window.history.replaceState = () => { throw Error('History unavailable'); };
  await mountFixture(env);
  typeSearch(env, 'SIBOOR');
  click(env.ids.galleryMap);
  click(env.ids.galleryAll);
  assert.equal(env.ids.machineGrid.children.length, filterMachines(rows, {query: 'SIBOOR'}).length);
  const link = env.ids.machineGrid.children[0].children[0];
  follow(env, link);
  showCached(env);
  assert.equal(env.document.activeElement, link);
  assert(!env.window.location.href.includes('SIBOOR'));
}
const savedLabels = {en: 'Saved', ja: 'お気に入り', es: 'Guardadas', ko: '즐겨찾기', ru: 'Избранное', de: 'Gespeichert', 'zh-Hans': '已收藏', 'zh-Hant': '已收藏'};
for(const lang of Object.keys(savedLabels)){
  const {document,window,storage}=environment(),content=new Element('div'),select=new Element('select');
  document.documentElement.lang=lang;
  let root,pin,selection=[];
  content.prepend=node=>root=node;select.after=node=>pin=node;
  select.value=trident.id;
  const finder=setupMachineFinder({document,window,content,select,machines:machineChoices,
    listen:(target,type,cb)=>target.addEventListener(type,cb),translate:name=>name,
    pick:(el,id)=>{selection.push(id);el.value=id;return true;}});
  const [bar,results,notice]=root.children,[input,saved]=bar.children;
  assert(input.getAttribute('aria-label'));assert.equal(saved.title,savedLabels[lang]);
  click(pin);assert.equal(storage.get(favoriteKey),JSON.stringify([trident.id]));
  click(saved);assert.equal(results.children.length,1);
  input.value='Trident 350';input.dispatchEvent(new Event('input'));
  assert.equal(results.children.length,1);click(results.children[0]);
  assert.deepEqual(selection,[trident.id]);assert.equal(input.value,'');assert(results.hidden);
  input.value='V24 350 LDO';input.dispatchEvent(new Event('input'));
  assert.equal(results.children.length,1);click(results.children[0]);assert.equal(selection.at(-1),cnc);
  click(pin);assert.deepEqual(JSON.parse(storage.get(favoriteKey)),[trident.id,cnc]);
  storage.set(favoriteKey,JSON.stringify([cnc,'unknown',cnc]));finder.refresh();click(saved);
  assert.equal(results.children.length,1);click(pin);assert.equal(storage.get(favoriteKey),'[]');assert(!notice.hidden);
  window.localStorage.setItem=()=>{throw Error('Storage unavailable');};
  click(pin);assert(!notice.hidden);assert.equal(results.children.length,1);assert.equal(storage.get(favoriteKey),'[]');
}

{
  const {document,window,ids,storage}=environment('?analytics=off&lang=ja');
  document.documentElement.lang='ja';
  document.createElement=tag=>{
    const el=new Element(tag);
    el.focus=()=>{document.activeElement=el;};
    el.click=()=>click(el);
    return el;
  };
  const content=document.createElement('div'),select=document.createElement('select'),show=document.createElement('button');
  let root,opened=0;
  const picks=[];
  show.id='showMachine';ids.showMachine=show;show.addEventListener('click',()=>opened++);
  content.prepend=node=>root=node;select.after=()=>{};select.value=trident.id;
  setupMachineFinder({document,window,content,select,machines:machineChoices,
    listen:(target,type,cb)=>target.addEventListener(type,cb),translate:name=>name,
    pick:(el,id)=>{if(el.disabled)return false;picks.push(id);el.value=id;return true;}});
  const [bar,results,notice]=root.children,[input,saved]=bar.children;
  const search=value=>{input.value=value;input.dispatchEvent(new Event('input'));};
  function press(key,extra={}){
    const target=document.activeElement,event=Object.assign(new Event('keydown',{cancelable:true}),{key,...extra});
    // Node's EventTarget has neither bubbling to the dialog body nor default button clicks.
    if(target===show){Object.defineProperty(event,'target',{value:show});content.dispatchEvent(event);}
    else target.dispatchEvent(event);
    if(!event.defaultPrevented&&key==='Enter'&&target.tagName==='BUTTON')click(target);
    return event.defaultPrevented;
  }
  input.focus();search('V24');
  input.dispatchEvent(new Event('compositionstart'));
  for(const key of ['ArrowDown','ArrowUp','Enter','Escape'])assert(!press(key));
  assert.equal(input.value,'V24');assert.equal(document.activeElement,input);
  input.value='Ｖ２．４　３５０ｍｍ';input.dispatchEvent(new Event('compositionend'));
  for(const extra of [{isComposing:true},{keyCode:229},{shiftKey:true}])
    for(const key of ['ArrowDown','ArrowUp','Enter','Escape'])assert(!press(key,extra));
  assert.equal(document.activeElement,input);
  const [first,second]=results.children,last=results.children.at(-1);
  assert(second&&results.children.some(item=>item.dataset.machine===cnc));
  assert(press('ArrowDown'));assert.equal(document.activeElement,first);
  assert(press('ArrowDown'));assert.equal(document.activeElement,second);
  assert(press('ArrowUp'));assert.equal(document.activeElement,first);
  assert(press('ArrowUp'));assert.equal(document.activeElement,input);
  assert(press('ArrowUp'));assert.equal(document.activeElement,last);
  window.dispatchEvent(new Event('rig-language-change'));
  assert.equal(document.activeElement,results.children.at(-1));assert.equal(document.activeElement.dataset.machine,last.dataset.machine);
  assert(press('Escape'));assert.equal(document.activeElement,input);assert.equal(input.value,'Ｖ２．４　３５０ｍｍ');
  search('no-such-model');assert(results.hidden&&!notice.hidden);assert.equal(results.children.length,0);
  press('ArrowDown');press('Enter');click(last);
  assert.equal(document.activeElement,input);assert.equal(select.value,trident.id);assert.deepEqual(picks,[]);
  search('V24 350 LDO');assert.equal(results.children.length,1);assert(notice.hidden);
  assert.equal(document.activeElement,input);assert.deepEqual(picks,[]);
  assert(press('Escape'));assert.equal(input.value,'');assert(results.hidden);assert(!press('Escape'));

  const updateSaved=list=>{
    storage.set(favoriteKey,JSON.stringify(list));
    window.dispatchEvent(Object.assign(new Event('storage'),{key:favoriteKey}));
  };
  updateSaved([trident.id,cnc]);saved.focus();click(saved);assert(press('ArrowUp'));
  const keep=document.activeElement.dataset.machine;
  updateSaved([keep]);assert.equal(document.activeElement,results.children[0]);assert.equal(document.activeElement.dataset.machine,keep);
  updateSaved([]);assert.equal(document.activeElement,input);assert(results.hidden&&!notice.hidden);
  assert(press('Escape'));assert.equal(saved.getAttribute('aria-pressed'),'false');
  search('Ｖ２．４ ３５０ ｍｍ LDO');assert.equal(results.children.length,1);assert(notice.hidden);
  assert(press('Enter'));assert.equal(document.activeElement,results.children[0]);
  assert(press('Enter',{repeat:true}));assert(press('Enter',{isComposing:true}));assert.deepEqual(picks,[]);
  select.disabled=true;assert(press('Enter'));assert.equal(document.activeElement,results.children[0]);assert(input.value);
  select.disabled=false;assert(press('Enter'));assert.deepEqual(picks,[cnc]);assert.equal(select.value,cnc);
  assert(results.hidden);assert.equal(input.value,'');assert.equal(document.activeElement,show);
  assert(press('Enter',{repeat:true}));assert.equal(opened,0,'Holding Enter must not confirm a draft');
  assert(!press('Enter'));assert.equal(opened,1);
}

{
  const env = environment('?analytics=off&lang=en'), {storage, ids, window, document} = env;
  const {gallerySaved, galleryAll, galleryAssembly, galleryMap, galleryEmpty, galleryReset, machineGrid, machineSearch, machineFamily} = ids;
  const raw = JSON.stringify([trident.id, unavailable[0].id, 'unknown', trident.id, null, {}, [cnc], 17, printed[0]]);
  storage.set(favoriteKey, raw);
  await mountFixture(env);
  assert.equal(storage.get(favoriteKey), raw, 'Loading never rewrites stored data');
  assert.equal(gallerySaved.textContent, 'Saved2');
  const pin = pinFor(env, cnc), before = window.location.href, name = pin.getAttribute('aria-label');
  assert(name.startsWith('Saved · '));
  click(pin);
  assert.equal(pinFor(env, cnc), pin); assert.equal(pin.getAttribute('aria-label'), name);
  assert.equal(pin.getAttribute('aria-pressed'), 'true');
  assert.equal(storage.get(favoriteKey), JSON.stringify([trident.id, printed[0], cnc]));
  click(pinFor(env, trident.id)); click(pinFor(env, trident.id));
  const saved = JSON.stringify([printed[0], cnc, trident.id]);
  assert.deepEqual([...storage], [[favoriteKey, saved]], 'Re-adding appends the ID and only the shared key is written');
  click(gallerySaved);
  assert.equal(window.location.href, before); assert.equal(galleryReset.disabled, false);
  assert.equal(machineGrid.children.length, 3);
  assert.deepEqual([galleryAll, galleryAssembly, galleryMap].map(button => button.children[0].textContent), ['3', '1', '2']);
  click(galleryMap);
  machineFamily.value = 'trident'; machineFamily.dispatchEvent(new Event('change'));
  assert.deepEqual(machineGrid.children.map(item => item.children[0].dataset.machine), [printed[0]]);
  machineSearch.value = 'SIBOOR'; machineSearch.dispatchEvent(new Event('input'));
  assert.equal(galleryEmpty.hidden, false); assert.equal(ids.galleryEmptyHint.hidden, true);
  assert.match(ids.galleryEmptyTitle.textContent, /match these filters/u);
  assert.equal(gallerySaved.textContent, 'Saved3');
  click(galleryAll);
  assert.deepEqual(machineGrid.children.map(item => item.children[0].dataset.machine), [trident.id]);
  click(gallerySaved); assert.equal(machineGrid.children.length, filterMachines(rows, {family: 'trident', query: 'SIBOOR'}).length);
  click(gallerySaved); click(galleryReset);
  assert.equal(window.location.href, before); assert.equal(machineGrid.children.length, rows.length);
  assert.equal(gallerySaved.getAttribute('aria-pressed'), 'false'); assert.equal(storage.get(favoriteKey), saved);
  click(gallerySaved);
  for (const language of [...supportedLanguages, 'en']) {
    env.lang.setLanguage(language);
    assert.equal(gallerySaved.textContent, savedLabels[language] + '3');
    assert.equal(gallerySaved.getAttribute('aria-pressed'), 'true');
    assert.equal(pinFor(env, cnc).getAttribute('aria-pressed'), 'true');
    assert.notEqual(pinFor(env, cnc).title, pinFor(env, cnc).getAttribute('aria-label').split(' · ')[0]);
    assert.equal(ids.galleryStatus.textContent, translator.formatMessage('gallery.count', {0: 3, 1: rows.length}, language));
  }
  for (let remaining = 3; remaining > 0; remaining--) {
    assert.equal(machineGrid.children.length, remaining);
    document.activeElement = machineGrid.children[0].children[1];
    click(document.activeElement);
    assert.equal((machineGrid.children[0]?.children[1] ?? ids.galleryEmptyReset).focused, true, 'Unpinning keeps keyboard focus in the results');
  }
  assert.equal(storage.get(favoriteKey), '[]'); assert.equal(ids.galleryEmptyHint.hidden, false);
  assert.equal(ids.galleryEmptyTitle.textContent, 'No saved printers yet'); assert.equal(galleryEmpty.hidden, false);
  click(ids.galleryEmptyReset); assert.equal(machineGrid.children.length, rows.length);
  assert.equal(pinFor(env, cnc).getAttribute('aria-pressed'), 'false'); assert.equal(machineSearch.focused, true);
}
{
  const env = environment(), {storage, window, ids} = env;
  storage.set(favoriteKey, '{bad');
  await mountFixture(env);
  assert.equal(ids.gallerySaved.textContent, 'Saved0');
  storage.set(favoriteKey, JSON.stringify([cnc]));
  click(pinFor(env, trident.id));
  assert.equal(storage.get(favoriteKey), JSON.stringify([cnc, trident.id]), 'Keep additions made by another tab before its storage event');
  click(ids.gallerySaved);
  storage.set(favoriteKey, JSON.stringify({id: cnc}));
  window.dispatchEvent(Object.assign(new Event('storage'), {key: favoriteKey}));
  assert.equal(ids.machineGrid.children.length, 0);
  storage.set(favoriteKey, JSON.stringify([cnc]));
  window.dispatchEvent(Object.assign(new Event('pageshow'), {persisted: true}));
  assert.equal(ids.machineGrid.children.length, 1); assert.equal(pinFor(env, cnc).getAttribute('aria-pressed'), 'true');
  storage.clear(); window.dispatchEvent(Object.assign(new Event('storage'), {key: null}));
  assert.equal(ids.gallerySaved.textContent, 'Saved0');
}
for (const failure of ['blocked', 'quota']) {
  const env = environment(), {ids, window, storage} = env;
  const fail = () => { throw Error(failure); };
  if (failure === 'blocked') Object.defineProperty(window, 'localStorage', {get: fail});
  else { storage.set(favoriteKey, JSON.stringify([cnc])); window.localStorage.setItem = fail; }
  await mountFixture(env);
  click(pinFor(env, trident.id)); click(ids.gallerySaved);
  assert.equal(ids.machineGrid.children.length, failure === 'blocked' ? 1 : 2);
  assert(ids.gallerySaveNotice.textContent.length > 0);
  window.dispatchEvent(Object.assign(new Event('pageshow'), {persisted: true}));
  env.lang.setLanguage('ja'); assert.match(ids.gallerySaveNotice.textContent, /お気に入り/u);
  click(pinFor(env, trident.id));
  assert.equal(ids.machineGrid.children.length, failure === 'blocked' ? 0 : 1);
  assert.equal(storage.get(favoriteKey), failure === 'blocked' ? undefined : JSON.stringify([cnc]));
}
const failed = environment(); let failures = 0;
const originalWarn = console.warn; console.warn = () => {};
try {
  await mountGallery({...failed, fetcher: async () => {failures++; return failures === 1 ? {ok: false} : {ok: true, json: async () => fixture}; }});
  assert.equal(failed.ids.galleryError.hidden, false); assert.equal(failed.ids.machineGrid.getAttribute('aria-busy'), 'false');
  assert(failed.jumps.find.hidden && failed.jumps.resume.hidden);
  assert.equal(failed.ids.gallerySaved.disabled, true);
  assert.equal(failed.ids.galleryRetry.disabled, false); assert.equal(failed.ids.machineGrid.children.length, 0);
  failed.ids.galleryRetry.dispatchEvent(new Event('click')); await new Promise(resolve => setImmediate(resolve));
  assert.equal(failures, 2); assert.equal(failed.ids.galleryError.hidden, true); assert.equal(failed.ids.machineGrid.children.length, available.length);
} finally { console.warn = originalWarn; }
const hostile = createMachineCard({...trident, label: '<img src=x onerror=alert(1)>'}, {document: failed.document, current, language: 'en', translate: text => text, message: id => id});
assert.equal(descendants(hostile).filter(node => node.tagName === 'IMG').length, 1, 'Hostile catalog text cannot create markup');
assert(descendants(hostile).some(node => node.tagName === 'H3' && node.textContent === '<img src=x onerror=alert(1)>'));
console.log('Gallery source checks passed: exact ' + available.length + ' registrations, ' + supportedLanguages.length + ' languages, entry-local search and return focus, saved printers, storage fallback, all card routes, filters, lazy images, safe URLs, loading/error/retry/empty states and A-to-B-to-A language changes.');
if (sourceOnly) { console.log('SOURCE ONLY: actual thumbnail/index/support delivery is not audited by this mode.'); process.exit(0); }

// Current actual image/model evidence is mandatory for the asset phase. The
// repository intentionally does not store generated support detail catalogs.
const indexPath = path.join(site, 'assets/machines/index.json');
let index;
try { index = JSON.parse(await fs.readFile(indexPath, 'utf8')); }
catch (error) { throw Error('Actual machine gallery index is required at ' + indexPath + '. Parent thumbnail generation remains pending; this is not an asset pass.', {cause: error}); }
const actual = validateGallery(index);
// Exercise the delivered index as well as the synthetic source fixture.
const actualEnvironment = environment();
await mountGallery({...actualEnvironment, fetcher: async () => ({ok: true, json: async () => index})});
assert.equal(actualEnvironment.ids.galleryError.hidden, true, 'Actual gallery index must mount without an error');
assert.equal(actualEnvironment.ids.machineGrid.children.length, available.length, 'Actual gallery must contain every registered card');
assert(actualEnvironment.ids.machineGrid.children.some(card => new URL(card.children[0].href).searchParams.get('machine') === 'rh3d_e3ng_v12_235'), 'Actual gallery includes the E3NG card');
assert.deepEqual(actual.map(row => row.id).sort(), [...records.keys()].sort());
function webpSize(bytes) {
  assert.equal(bytes.readUInt32LE(4), bytes.length - 8, 'Complete WebP container');
  let canvas, frame;
  for (let offset = 12; offset < bytes.length;) {
    assert(offset + 8 <= bytes.length, 'Complete WebP chunk header');
    const chunk = bytes.toString('ascii', offset, offset + 4), length = bytes.readUInt32LE(offset + 4), start = offset + 8;
    const next = start + length + (length % 2);
    assert(next <= bytes.length, 'Complete WebP chunk with padding');
    assert(!['ANIM', 'ANMF'].includes(chunk), 'Thumbnails are static');
    if (chunk === 'VP8X') {
      assert.equal(offset, 12, 'VP8X must be first');
      assert.equal(length, 10); assert.equal(bytes[start] & 2, 0, 'Thumbnails are static');
      canvas = [bytes.readUIntLE(start + 4, 3) + 1, bytes.readUIntLE(start + 7, 3) + 1];
    } else if (chunk === 'VP8 ') {
      assert(!frame, 'One WebP frame');
      assert(length >= 10); assert.equal(bytes.toString('hex', start + 3, start + 6), '9d012a');
      frame = [bytes.readUInt16LE(start + 6) & 0x3fff, bytes.readUInt16LE(start + 8) & 0x3fff];
    } else if (chunk === 'VP8L') {
      assert(!frame, 'One WebP frame');
      assert(length >= 5); assert.equal(bytes[start], 0x2f);
      const bits = bytes.readUInt32LE(start + 1); assert.equal(bits >>> 29, 0);
      frame = [(bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1];
    }
    offset = next;
  }
  assert(frame, 'Missing WebP frame');
  if (canvas) assert.deepEqual(frame, canvas, 'WebP frame and canvas dimensions differ');
  return frame;
}
// A VP8X canvas alone used to satisfy the dimensions check. These fixtures
// exercise the container parser only, without decoding any pixels.
{
  const canvas = Buffer.alloc(30);
  canvas.write('RIFF', 0); canvas.writeUInt32LE(22, 4); canvas.write('WEBPVP8X', 8);
  canvas.writeUInt32LE(10, 16); canvas.writeUIntLE(319, 24, 3); canvas.writeUIntLE(239, 27, 3);
  assert.throws(() => webpSize(canvas), /Missing WebP frame/);
  const mismatch = Buffer.concat([canvas, Buffer.alloc(18)]);
  mismatch.writeUInt32LE(mismatch.length - 8, 4); mismatch.write('VP8 ', 30); mismatch.writeUInt32LE(10, 34);
  mismatch.write('9d012a', 41, 'hex'); mismatch.writeUInt16LE(160, 44); mismatch.writeUInt16LE(120, 46);
  assert.throws(() => webpSize(mismatch), /WebP frame and canvas dimensions differ/);
}
let imageBytes = 0;
for (const row of actual) {
  assert(!/[\u3040-\u30ff\u3400-\u9fff]/u.test(row.label), row.id + ' index uses cleaned English descriptions');
  const reviewed = records.get(row.id);
  for (const pin of row.model_pins) {
    assert.equal(pin.model_sha256, reviewed.model_sha256, row.id + ' current decoded model');
    assert.equal(pin.stored_model_sha256, reviewed.stored_model_sha256, row.id + ' current stored model');
    assert.deepEqual(pin.companion_sha256, reviewed.companion_sha256, row.id + ' current exact companions');
    assert.equal(pin.companions_sha256, canonicalHash(reviewed.companion_sha256), row.id + ' canonical companion hash');
  }
  const image = await fs.readFile(path.join(site, 'assets/machines', row.thumbnail));
  assert.equal(image.length, row.thumbnail_bytes, row.id + ' image byte count'); assert.equal(digest(image), row.thumbnail_sha256, row.id + ' actual WebP hash');
  assert.equal(image.toString('ascii', 0, 4), 'RIFF'); assert.equal(image.toString('ascii', 8, 12), 'WEBP');
  assert.deepEqual(webpSize(image), [640, 480], row.id + ' actual image dimensions'); imageBytes += image.length;
  const registeredPage = path.resolve(site, 'viewer', row.page === './' ? 'index.html' : row.page);
  assert((await fs.stat(registeredPage)).isFile(), row.id + ' registered viewer page exists');
}
const translationBytes = Buffer.byteLength(JSON.stringify(Object.fromEntries(galleryIDs.map(id => [id, source.entries[id]])))
  + ['es', 'ko', 'ru', 'de', 'zh-Hans', 'zh-Hant'].map(language => JSON.stringify(Object.fromEntries(galleryIDs.map(id => [id, dictionaries[language].messages[id]])))).join(''));
const sourceBytes = Buffer.byteLength(html + css + moduleSource), totalBytes = sourceBytes + translationBytes + imageBytes;
assert(totalBytes < 1_300_000, 'Gallery source + new translations + actual registered thumbnails exceed 1.3 MB: ' + totalBytes);
console.log('Actual gallery asset checks passed: current' + available.length + ' coverage model/stored/companion hashes, exact image hashes and registered routes; gallery payload ' + totalBytes + ' bytes.');
if (['--site', '--support-index'].includes(args[0])) {
  const supportPath = args[0] === '--support-index' ? path.resolve(args[1]) : path.join(site, 'support/data/index.json');
  const support = JSON.parse(await fs.readFile(supportPath, 'utf8'));
  const targets = new Map(support.targets.map(row => [row.id, row]));
  for (const row of actual) {
    const target = targets.get(row.id); assert(target, row.id + ' must be registered in the actual support index');
    assert(['supported', 'stock', 'available'].includes(target.status), row.id + ': ' + target.status);
    assert.equal(target.page, row.page); assert.equal(target.family, row.family); assert.equal(target.size, row.size);
    assert(!/[\u3040-\u30ff\u3400-\u9fff]/u.test(row.label), row.id + ' index uses cleaned English descriptions');
    const identity = target.label.split(/[\u3040-\u30ff\u3400-\u9fff]/u)[0].trim();
    assert(row.label.toLocaleLowerCase().startsWith(identity.toLocaleLowerCase()),
      row.id + ' source printer label identity remains present; legacy descriptors can be translated');
  }
  assert.deepEqual(support.targets.filter(target => ['supported', 'stock', 'available'].includes(target.status) && records.has(target.id)).map(target => target.id).sort(), [...records.keys()].sort());
  for (const row of unavailable) { assert.equal(targets.get(row.id)?.status, 'missing'); assert(!actual.some(machine => machine.id === row.id)); }
  console.log('Actual support-index audit passed: exact' + available.length + ' coverage IDs/pages/families/sizes, including V0/community; all6 missing-CAD registrations excluded.');
} else console.log('Support delivery remains a separate required audit: run --site against the assembled release before publication.');
