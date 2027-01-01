import {applyDisplay} from './display-preferences.mjs?v=8f347468def25922153c';
import {captureCamera, restoreCamera, validateCamera} from './source-assembly-view-state.mjs?v=fd9ad51b6102c745bc55';
import {normalizeLanguage} from './languages.mjs?v=cc941088315db1bd6d22';

// The query still owns installation and part selection. Check it both before
// and after startup, since a controller may repair a missing or retired ID.
const prefix = '#rig1=';
const identityKeys = ['machine','configuration','tools','v0_mods','component','view','part','changer','gantry','head_configuration','mount','probe','base','accent','board','extruder','arm','nudge','wiper','routing'];
const viewerKeys = new Set([...identityKeys,'lang','analytics','return_machine','return_configuration','return_head','return_gantry']);
const record = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const color = v => typeof v === 'string' && /^#[a-f0-9]{6}$/iu.test(v);
const id = v => typeof v === 'string' && /^[a-z0-9_.:+-]{1,1024}$/iu.test(v);
const check = ok => { if (!ok) throw Error('Invalid shared printer view'); };
export const machineLinkLimit = 16384;
export const isMachineFragment = hash => /^#rig\d+=/u.test(hash);
function identity(url, machine) {
  check(['https:', 'http:'].includes(url.protocol) && !url.username && !url.password);
  const page = url.pathname.split('/').pop() || 'index.html', q = url.searchParams;
  check(id(machine) && id(page) && !q.has('embed'));
  const standalone = ['components.html','toolheads.html','gantries.html','toolchangers.html','e3ng.html'].includes(page);
  check(standalone ? machine === page.slice(0, -5) : q.get('machine') === machine);
  const keys = {};
  for (const key of identityKeys) {
    if (!q.has(key)) continue;
    const values = q.getAll(key);
    check(values.length === 1 && values[0].length <= (['tools','v0_mods'].includes(key) ? 4096 : 1024));
    keys[key] = values[0];
  }
  return {page, machine, keys};
}

function bounded(value, depth = 0) {
  check(depth < 9);
  if (value === null || typeof value === 'boolean') return;
  if (typeof value === 'number') return check(Number.isFinite(value) && Math.abs(value) <= 1e6);
  if (typeof value === 'string') return check(value.length <= 1024 && !/[\u0000-\u001f]/u.test(value));
  check((Array.isArray(value) || record(value)) && Object.keys(value).length <= 96);
  for (const [k, v] of Object.entries(value)) {
    check(!['__proto__','prototype','constructor'].includes(k) && /^[a-z0-9_. -]{1,96}$/iu.test(k));
    bounded(v, depth + 1);
  }
}
function encode(value) {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  check(bytes.length <= 9216);
  return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/u,'');
}
function cameraPose(camera) {
  check(record(camera) && Object.keys(camera).sort().join() === 'position,target,up');
  return validateCamera(camera);
}

export function machineShareURL(href, machine, state, camera) {
  const url = new URL(href);
  const target = identity(url, machine);
  for (const [key,value] of [...url.searchParams]) {
    if (!viewerKeys.has(key) || (key.startsWith('return_') && !id(value)) ||
        (key === 'lang' && !normalizeLanguage(value)) || (key === 'analytics' && value !== 'off')) url.searchParams.delete(key);
  }
  check(record(state));
  bounded(state);
  url.hash = prefix + encode({target,state,camera:cameraPose(camera)});
  check(url.href.length <= machineLinkLimit);
  return url.href;
}

export function readMachineShare(href, machine, installedHref = href) {
  check(typeof href === 'string' && href.length <= machineLinkLimit);
  const url = new URL(href);
  if (!isMachineFragment(url.hash) || url.searchParams.has('embed')) return null;
  check(url.hash.startsWith(prefix));
  const body = url.hash.slice(prefix.length);
  check(body.length <= 12288 && /^[a-z0-9_-]+$/iu.test(body));
  const bytes = Uint8Array.from(atob(body.replaceAll('-','+').replaceAll('_','/')), c => c.charCodeAt(0));
  const value = JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  check(record(value) && Object.keys(value).sort().join() === 'camera,state,target' && record(value.state));
  bounded(value.state);
  cameraPose(value.camera);
  const target = JSON.stringify(identity(url, machine));
  check(JSON.stringify(value.target) === target && JSON.stringify(identity(new URL(installedHref), machine)) === target);
  // Also reject duplicate JSON fields, noncanonical encodings and trailing data.
  check(encode(value) === body);
  return value;
}

// File imports may include arbitrary additional properties. Only copy the
// fields used by this viewer, never the imported object, file name or G-code.
export function shareFields(data, keys) {
  return Object.fromEntries(keys.filter(k => Object.hasOwn(data,k)).map(k => [k,data[k]]));
}

function sameFields(value, sample, key = '') {
  if (key === 'palette' || key === 'colors') {
    check(record(value) && Object.keys(value).every(k => ['base','accent','frame','M','A'].includes(k) && (value[k] === null || color(value[k]))));
    if (Object.hasOwn(sample,'M')) check(Object.keys(value).length === 2 && color(value.M) && color(value.A));
    return;
  }
  if (key === 'accessories' && Array.isArray(sample)) {
    check(Array.isArray(value) && value.every(id) && new Set(value).size === value.length);
    return;
  }
  if (Array.isArray(sample)) {
    check(Array.isArray(value) && value.length === sample.length);
    return value.forEach((v,i) => sameFields(v,sample[i]));
  }
  if (record(sample)) {
    check(record(value) && Object.keys(value).length === Object.keys(sample).length);
    for (const k of Object.keys(sample)) {
      check(Object.hasOwn(value,k));
      sameFields(value[k],sample[k],k);
    }
    return;
  }
  if (['schema','machine','machine_id','configuration','model_sha256','inventory_sha256','view','packet','source_revision'].includes(key)) return check(value === sample);
  check(sample === null ? value === null : value !== null && typeof value === typeof sample);
}

const messages = {
  en: ['Link includes the current configuration and camera.', 'Could not restore this shared view.', 'Only the page link is available.'],
  ja: ['現在の構成と視点をリンクに含めました。','共有された表示を復元できませんでした。','ページのリンクのみ共有できます。'],
  es: ['El enlace incluye la configuración y la cámara actuales.','No se pudo restaurar esta vista compartida.','Solo se puede compartir el enlace de la página.'],
  ko: ['현재 구성과 시점이 링크에 포함됩니다.','공유된 화면을 복원할 수 없습니다.','페이지 링크만 공유할 수 있습니다.'],
  de: ['Der Link enthält die aktuelle Konfiguration und Kameraposition.','Die geteilte Ansicht konnte nicht wiederhergestellt werden.','Nur der Seitenlink ist verfügbar.'],
  ru: ['Ссылка содержит текущую конфигурацию и положение камеры.','Не удалось восстановить вид по ссылке.','Можно поделиться только ссылкой на страницу.'],
  'zh-Hans': ['链接包含当前配置和视角。','无法恢复分享的视图。','只能分享页面链接。'],
  'zh-Hant': ['連結包含目前的設定和視角。','無法還原分享的檢視畫面。','只能分享頁面連結。'],
};
export const machineShareText = index => messages[normalizeLanguage(document.documentElement.lang) || 'en'][index];

let current;
export function beginMachineSharing(scope) {
  current = scope;
  const url = new URL(location.href);
  // Head-only links may reduce the load. Full assemblies always retain the
  // existing device memory decision and explicit confirmation.
  scope.openingSharedView = isMachineFragment(url.hash) && !url.searchParams.has('embed');
  if (scope.openingSharedView && url.searchParams.has('machine')) {
    try { scope.sharedHead = readMachineShare(url.href,url.searchParams.get('machine'))?.state.view === 'head'; }
    catch { /* report malformed payload after the model has loaded */ }
  }
  scope.cleanup(() => { if (current === scope) current = null; });
}

export function currentMachineLink(href) {
  const view = current?.sharedView;
  const url = new URL(href);
  if (isMachineFragment(url.hash)) url.hash = '';
  if (!view || url.searchParams.has('embed')) return {url:url.href, included:false};
  try {
    check(!current.openingSharedView && !current.restoringView && !view.busy?.() && !document.getElementById('saveConfiguration')?.disabled);
    const state = view.capture?.() ?? {};
    view.query?.(url.searchParams, state);
    return {url:machineShareURL(url.href,view.machine,state,captureCamera(view.camera,view.controls)), included:true};
  } catch { return {url:url.href, included:false}; }
}

export async function restoreMachineLink(scope, href) {
  if (scope.disposed || !isMachineFragment(new URL(href).hash) || new URL(href).searchParams.has('embed')) return;
  const view = scope.sharedView;
  try {
    check(scope === current && view && !view.busy?.());
    const {state,camera} = readMachineShare(href,view.machine,location.href);
    const sample = view.capture?.() ?? {};
    sameFields(state,sample);
    scope.restoringView = true;
    check(await view.restore?.(state,camera) !== false);
    if (scope.disposed || scope !== current) return;
    restoreCamera(camera,view.camera,view.controls);
    const night = document.getElementById('night');
    if (night) applyDisplay(night.checked);
    view.render?.();
    document.body.dataset.sharedView = 'restored';
  } catch {
    if (scope.disposed || scope !== current) return;
    document.body.dataset.sharedView = 'invalid';
    const status = document.getElementById('configurationStatus') || document.getElementById('configStatus');
    if (status) { status.hidden = false; status.textContent = machineShareText(1); }
  } finally { scope.restoringView = false; scope.openingSharedView = false; }
}

export function paletteView(machine, camera, controls, getPalette, setPalette, configuration, {allowOriginal = true} = {}) {
  const roles = ['base','accent','frame'];
  return {
    machine,camera,controls,
    busy: () => configuration?.busy(),
    capture: () => ({...configuration?.capture(), palette:shareFields(getPalette(),roles)}),
    async restore(data) {
      const palette = data.palette;
      check(record(palette) && Object.keys(palette).length === 3 && roles.every(k => color(palette[k]) || (allowOriginal && palette[k] === null)));
      if (configuration && !await configuration.restore(data)) return false;
      setPalette(palette,data);
    },
  };
}

// These viewers use the same camera shape in their official JSON exports.
// Strip unrelated fields even when the scene was created from an imported file.
export function fileView(machine, camera, controls, capture, restore, fields) {
  return {
    machine,camera,controls,
    capture() {
      const data = shareFields(capture(), ['schema','machine','palette','grid','night',...fields]);
      data.palette = shareFields(data.palette,['base','accent','frame']);
      return data;
    },
    restore: (data,pose) => restore({...data,camera:pose}, {shared:true}),
  };
}

export function referenceQuery(query, state) {
  const configuration = (state.display || state).configuration;
  if (configuration) query.set('configuration',configuration);
  else query.delete('configuration');
}

export function benchView(machine, camera, controls, busy, roles, appearance) {
  const element = key => document.getElementById(key);
  return {
    machine,camera,controls,busy,
    capture: () => ({palette:Object.fromEntries(roles.map(k=>[k,element(k).value])), grid:element('grid').checked}),
    restore({palette,grid}) {
      check(Object.keys(palette).length === roles.length && roles.every(k=>color(palette[k])));
      for (const k of roles) element(k).value = palette[k];
      element('grid').checked = grid;
      appearance();
    },
  };
}
