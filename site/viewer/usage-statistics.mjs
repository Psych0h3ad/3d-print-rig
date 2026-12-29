import {createReviewExclusion,createUsageAnalytics} from './usage-analytics.mjs?v=877d9ea014aad81d549a';
import {usageAnalyticsConfig} from './usage-analytics-config.mjs?v=54e6c921795b1e6b18ff';
import {messageSource} from './i18n.mjs?v=65c5c470394d4bb213ab';
import {onWorkspaceDispose, workspaceListen} from './workspace-lifecycle.mjs?v=515fc62bbb4b109d92c0';

import {statisticsConsentKey,statisticsReviewKey,statisticsPreference,storeStatisticsConsent} from './statistics-preference.mjs?v=1b1834ea1af087078b93';
export {statisticsConsentKey,statisticsReviewKey,statisticsConsentVersion,statisticsConsentLifetime,statisticsPreference,statisticsConsent,storeStatisticsConsent} from './statistics-preference.mjs?v=1b1834ea1af087078b93';
let tracker;
let sessionRecord = null, storageSnapshot = null, prompted = false;

export function publicStatisticsURL(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.port
      || !['lookerstudio.google.com', 'datastudio.google.com'].includes(url.hostname)
      || !/^\/reporting\/[A-Za-z0-9-]+(?:\/page\/[A-Za-z0-9_-]+)?\/?$/u.test(url.pathname)
      || url.search || url.hash) return null;
    return url.href;
  } catch { return null; }
}

function element(document, tag, id) {
  const node = document.createElement(tag);
  if (id) { node.textContent = messageSource(id); node.setAttribute('data-i18n-id', id); }
  return node;
}

export function setupUsageStatistics(container, {
  document = globalThis.document, window = globalThis.window,
  config = usageAnalyticsConfig, create = createUsageAnalytics, prompt = true, machines = [],
} = {}) {
  if (!container || !document?.documentElement?.dataset || !window?.navigator || window.self !== window) return null;
  if (document.documentElement.dataset.embedded === 'true' || window.self !== window.top) return null;
  const policyLink = element(document, 'a', 'privacy.title');
  policyLink.href = new URL('./privacy.html', import.meta.url).href;
  container.append(policyLink);
  onWorkspaceDispose(() => policyLink.remove());
  const configured = /^G-[A-Z0-9]{10}$/u.test(config.measurementId || '');
  const publicURL = publicStatisticsURL(config.publicReportUrl);
  if (!configured && !publicURL) return null;
  let storage;
  try { storage = window.localStorage; } catch { /* Storage may be unavailable. */ }
  const preference = () => {
    const saved = statisticsPreference(storage);
    if (sessionRecord && JSON.stringify(saved) !== storageSnapshot) sessionRecord = null;
    return sessionRecord?.expiresAt > Date.now() ? sessionRecord : saved;
  };
  const choice = () => preference()?.choice ?? null;
  const excluded = createReviewExclusion(window, statisticsReviewKey);
  const privacySignal = () => window.navigator.globalPrivacyControl === true || window.navigator.doNotTrack === '1'
    || window.doNotTrack === '1' || window.navigator.msDoNotTrack === '1';
  const blocked = () => excluded() || privacySignal();
  const hasConsent = () => choice() === 'granted' && !blocked();
  if (!tracker && configured) {
    tracker = create({...config, excluded: excluded(), machines, hasConsent}, {window, document});
    window.addEventListener('pagehide', event => { if (!event.persisted) tracker?.dispose(); });
  }
  // Controllers can replace a missing or ambiguous selector with a default.
  // Keep the opening selector through mode changes and late consent.
  const machineIds = new URL(window.location.href).searchParams.getAll('machine');
  let assembly;
  function sync(clear = false) {
    if (!configured) return;
    if (hasConsent()) {
      tracker.allow(assembly, machineIds);
      tracker.page(window.location.href, assembly, machineIds);
    } else {
      tracker.deny();
      if (clear && choice() !== 'granted') expireCookies();
    }
  }
  sync();
  workspaceListen(window, 'rig-v0-assembly', event => {
    if (typeof event.detail !== 'boolean') return;
    assembly = event.detail;
    sync();
  });
  if (!document.querySelector('link[data-usage-statistics]')) {
    const style = document.createElement('link');
    style.rel = 'stylesheet'; style.href = new URL('./usage-statistics.css?v=b011c06fb2056c08d819', import.meta.url).href;
    style.setAttribute('data-usage-statistics', ''); document.head.append(style);
  }

  const open = element(document, 'button', 'statistics.title');
  open.className = 'usage-statistics-open';
  open.type = 'button'; open.setAttribute('aria-haspopup', 'dialog'); container.append(open);
  const dialog = element(document, 'dialog');
  dialog.className = 'usage-statistics-dialog'; dialog.setAttribute('aria-labelledby', 'usageStatisticsTitle');
  const heading = element(document, 'h2', 'statistics.title'); heading.id = 'usageStatisticsTitle';
  const description = element(document, 'p', 'statistics.description');
  const report = publicURL ? element(document, 'a', 'statistics.public_report') : element(document, 'p', 'statistics.report_pending');
  if (publicURL) { report.href = publicURL; report.target = '_blank'; report.rel = 'noopener noreferrer'; }
  const status = element(document, 'p'); status.setAttribute('role', 'status');
  const actions = element(document, 'div'); actions.className = 'usage-statistics-actions';
  const allow = element(document, 'button', 'statistics.allow'); allow.type = 'button';
  const deny = element(document, 'button', 'statistics.deny'); deny.type = 'button';
  const close = element(document, 'button', 'text.1234'); close.type = 'button';
  const privacy = element(document, 'a', 'statistics.google_privacy');
  privacy.href = 'https://policies.google.com/privacy'; privacy.target = '_blank'; privacy.rel = 'noopener noreferrer';
  const policy = element(document, 'a', 'privacy.title');
  policy.href = new URL('./privacy.html', import.meta.url).href;
  policy.className = 'usage-statistics-policy';
  actions.append(allow, deny, close); dialog.append(heading, description, report, status, policy, actions, privacy);
  document.body.append(dialog);
  const refresh = () => {
    const id = excluded() ? 'statistics.excluded' : privacySignal() ? 'statistics.privacy_signal' : choice() === 'granted'
      ? 'statistics.enabled' : 'statistics.disabled';
    status.textContent = messageSource(id); status.setAttribute('data-i18n-id', id);
    allow.disabled = !configured || blocked(); deny.disabled = !configured;
  };
  function expireCookies() {
    // Only our host-only, project-scoped GA cookies; leave other sites alone.
    for (const name of ['_ga', '_ga_' + config.measurementId.slice(2)])
      document.cookie = `${name}=; Max-Age=0; Path=${config.basePath}; Secure; SameSite=Lax`;
  }
  function choose(value) {
    if (value === 'granted' && blocked()) { refresh(); return; }
    const record = storeStatisticsConsent(storage, value);
    storageSnapshot = JSON.stringify(statisticsPreference(storage));
    sessionRecord = storageSnapshot === JSON.stringify(record) ? null : record;
    sync(true);
    refresh(); armExpiry(); dialog.close();
  }
  let expiryTimer;
  function armExpiry() {
    if (expiryTimer !== undefined) window.clearTimeout?.(expiryTimer);
    const record = preference();
    if (!record || typeof window.setTimeout !== 'function') return;
    expiryTimer = window.setTimeout(() => {
      if (choice() === null) { tracker?.deny(); if (configured) expireCookies(); refresh(); }
      else armExpiry();
    }, Math.min(record.expiresAt - Date.now() + 1, 2147483647));
  }
  workspaceListen(open, 'click', () => { dialog.close(); refresh(); dialog.showModal(); });
  workspaceListen(allow, 'click', () => choose('granted'));
  workspaceListen(deny, 'click', () => choose('denied'));
  workspaceListen(close, 'click', () => dialog.close());
  workspaceListen(window, 'storage', event => {
    if (!configured || (event.key !== statisticsConsentKey && event.key !== null)) return;
    sessionRecord = null;
    sync(true); refresh(); armExpiry();
    if (choice() !== null) dialog.close();
  });
  workspaceListen(window, 'pageshow', event => {
    if (event.persisted) { sync(true); refresh(); armExpiry(); }
  });
  refresh(); armExpiry();
  // A non-modal choice leaves the model and controls available.
  if (prompt && configured && !blocked() && choice() === null && !prompted) { prompted = true; dialog.show(); }
  onWorkspaceDispose(() => { if (expiryTimer !== undefined) window.clearTimeout?.(expiryTimer); dialog.close(); dialog.remove(); open.remove(); });
  return {dialog, open, refresh};
}
