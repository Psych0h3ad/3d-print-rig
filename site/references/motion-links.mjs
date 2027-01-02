import {normalizeLanguage} from '../viewer/languages.mjs?v=cc941088315db1bd6d22';

const titles = {
  en: 'Motion previews',
  ja: '動作プレビュー',
  es: 'Vista previa del movimiento',
  ko: '동작 미리보기',
  ru: 'Просмотр движения',
  de: 'Bewegungsvorschau',
  'zh-Hans': '运动预览',
  'zh-Hant': '動作預覽',
};

const title = document.getElementById('motion-links-title');
const links = document.querySelectorAll('.motion-links a');

function localize(language) {
  const params = new URLSearchParams(location.search);
  const lang = normalizeLanguage(language) || normalizeLanguage(params.get('lang'))
    || normalizeLanguage(document.documentElement.lang) || 'en';
  title.textContent = titles[lang];
  const query = new URLSearchParams({lang});
  if (params.getAll('analytics').includes('off')) query.set('analytics', 'off');
  for (const link of links) link.search = query.toString();
}

localize();
window.addEventListener('rig-language-change', event => localize(event.detail?.language));

// The gallery can apply a saved language before the picker emits its first event.
if (!document.getElementById('viewerLanguage')) {
  const initial = new MutationObserver(() => {
    initial.disconnect();
    localize(document.documentElement.lang);
  });
  initial.observe(document.documentElement, {attributes: true, attributeFilter: ['lang']});
}
