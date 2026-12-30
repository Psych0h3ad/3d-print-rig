import {normalizeLanguage, chooseLanguage, languageURL, languageStorageKey, t} from '../layout/layout-i18n.mjs?v=8e1694e1bf84c875d059';
import {statisticsReviewKey} from './statistics-preference.mjs?v=1b1834ea1af087078b93';

// The mounted controller owns the selection. A query, an unconfirmed picker
// choice or a link remembered from a different workspace cannot select a model.
function mountedPrinter(current, id, machines) {
  if (!id || !machines) return null;
  const row = machines.find(machine => machine.id === id);
  if (!row?.page || row.available === false) return null;
  const requested = current.searchParams.getAll('machine');
  if (requested.length && (requested.length !== 1 || requested[0] !== id)) return null;
  const page = new URL(row.page, current);
  const canonical = url => url.pathname.replace(/\/index\.html$/u, '/');
  return page.origin === current.origin && canonical(page) === canonical(current) ? id : null;
}

// Called by the real shared workspace and the separate Machines gallery.
// The link leaves the CAD workspace router by using a separate /layout/ route.
export function setupLayoutNavigation(navigation, {document = globalThis.document, window = globalThis.window, machines,
  listen = (target, type, callback) => target.addEventListener(type, callback)} = {}) {
  if (!navigation) return null;
  let link = navigation.querySelector('[data-layout-nav]');
  if (!link) {
    link = document.createElement('a'); link.setAttribute('data-layout-nav', '');
    link.setAttribute('data-i18n', 'off');
    navigation.insertBefore(link, navigation.children[1] || null);
  }
  const destination = new URL('../layout/', window.location.href);
  function refresh() {
    let stored; try { stored = window.localStorage.getItem(languageStorageKey); } catch {}
    const current = new URL(window.location.href);
    const language = normalizeLanguage(current.searchParams.get('lang'))
      || normalizeLanguage(document.documentElement.lang) || chooseLanguage({stored});
    const label = t('nav.layout', {}, language);
    if (link.textContent !== label) link.textContent = label;
    const target = new URL(destination);
    const id = mountedPrinter(current, document.body?.dataset?.machineId, machines);
    if (id) {
      // Keep the live editor (including draft changes and offline playback)
      // in its own tab. Layout receives only the public catalog identifier.
      target.searchParams.set('catalog', id);
      const description = t('nav.layoutPrinter', {}, language);
      link.setAttribute('target', '_blank');
      link.setAttribute('rel', 'noopener noreferrer');
      link.setAttribute('title', description);
      link.setAttribute('aria-description', description);
    } else {
      for (const name of ['target', 'rel', 'title', 'aria-description']) link.removeAttribute(name);
    }
    // A noopener tab has its own session storage, including after a back navigation.
    let excluded = current.searchParams.getAll('analytics').includes('off');
    try { excluded ||= window.sessionStorage?.getItem(statisticsReviewKey) === 'off'; } catch {}
    if (excluded) target.searchParams.set('analytics', 'off');
    const href = languageURL(target.href, language);
    if (link.href !== href) link.href = href;
    if (/\/layout\/(?:index\.html)?$/u.test(current.pathname)) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  refresh();
  listen(window, 'rig-language-change', refresh);
  listen(window, 'pageshow', refresh);
  return {link, refresh};
}
