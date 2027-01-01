import {catalog} from './catalog.mjs?v=2747062e429a92050a5d';
import {copy} from './reference-copy.mjs?v=00b0f3103e926c2d3837';

function element(tag, className) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  return node;
}

function preview(machine) {
  const item = element('li');
  const link = element('a', 'reference-link');
  const image = element('img');
  image.alt = '';
  image.decoding = 'async';
  image.addEventListener('error', () => image.remove(), {once: true});
  image.src = new URL(`./${machine.id}.webp?v=${machine.thumbnail_sha256}`, import.meta.url);
  const label = element('span', 'reference-label');
  label.textContent = machine.label;
  link.append(image, label);
  item.append(link);
  return {item, link, machine};
}

function setupCarousel(list, controls) {
  const [previous, next] = controls.children;
  function update() {
    const end = list.scrollWidth - list.clientWidth;
    controls.hidden = end <= 1;
    previous.setAttribute('aria-disabled', list.scrollLeft <= 1);
    next.setAttribute('aria-disabled', list.scrollLeft >= end - 1);
  }
  function move(button, direction) {
    if (button.getAttribute('aria-disabled') === 'true') return;
    const [first, second] = list.children;
    list.scrollBy({left: direction * (second.offsetLeft - first.offsetLeft)});
  }
  previous.addEventListener('click', () => move(previous, -1));
  next.addEventListener('click', () => move(next, 1));
  list.addEventListener('scroll', update, {passive: true});
  new ResizeObserver(update).observe(list);
  update();
}

async function mount(collection) {
  const section = element('section');
  section.id = 'reference-machines';
  section.dataset.i18n = 'off';
  const head = element('div', 'reference-head');
  const title = element('h2');
  title.id = 'reference-title';
  const intro = element('p');
  intro.id = 'reference-intro';
  section.setAttribute('aria-labelledby', title.id);
  section.setAttribute('aria-describedby', intro.id);
  const list = element('ul', 'reference-list');
  list.id = 'reference-previews';
  const loading = element('li');
  list.append(loading);
  const controls = element('div', 'reference-controls');
  controls.hidden = true;
  const previous = element('button');
  const next = element('button');
  for (const button of [previous, next]) {
    button.type = 'button';
    button.setAttribute('aria-controls', list.id);
    controls.append(button);
  }
  head.append(title, intro, controls);
  section.append(head, list);

  const cards = [];
  function localize(language) {
    const params = new URLSearchParams(location.search);
    language ||= params.get('lang') || document.documentElement.lang || 'en';
    const locale = Object.hasOwn(copy, language) ? language : 'en';
    const text = copy[locale];
    const numbers = new Intl.NumberFormat(locale);
    title.textContent = text.title;
    intro.textContent = text.intro;
    if (!cards.length) loading.textContent = text.loading;
    previous.setAttribute('aria-label', text.previous);
    next.setAttribute('aria-label', text.next);
    for (const {link, machine} of cards) {
      const url = new URL('../references/inspect.html', import.meta.url);
      url.searchParams.set('id', machine.id);
      url.searchParams.set('lang', language);
      if (params.getAll('analytics').includes('off')) url.searchParams.set('analytics', 'off');
      link.href = url.href;
      link.setAttribute('aria-label', `${machine.label} · ${text.open}`);
      link.title = `${text.parts} ${numbers.format(machine.parts)} · ${text.meshes} ${numbers.format(machine.triangles)}`;
    }
  }

  // Reserve the strip before the gallery restores its scroll position.
  section.setAttribute('aria-busy', 'true');
  localize();
  collection.before(section);
  try {
    const response = await catalog();

    const {machines} = response;
    for (const machine of machines) {
      if (typeof machine?.id !== 'string' || !/^[a-z0-9_-]+$/i.test(machine.id)) continue;
      if (typeof machine.label === 'string' && machine.label.trim()) cards.push(preview(machine));
    }
  } catch {
    // An unavailable reference index must leave the registered gallery usable.
    section.remove();
    return;
  }
  if (!cards.length) {
    section.remove();
    return;
  }
  localize();
  list.replaceChildren(...cards.map(card => card.item));
  section.removeAttribute('aria-busy');
  setupCarousel(list, controls);
  window.addEventListener('rig-language-change', event => localize(event.detail?.language));
  // The gallery can apply its initial stored language without emitting an event.
  if (!document.getElementById('viewerLanguage')) {
    const initial = new MutationObserver(() => {
      initial.disconnect();
      localize(document.documentElement.lang);
    });
    initial.observe(document.documentElement, {attributes: true, attributeFilter: ['lang']});
  }
}

const collection = document.querySelector('#machines > .collection');
if (collection && !document.getElementById('reference-machines')) mount(collection);
