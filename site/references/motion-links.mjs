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

const variants = {
  en: ['Chassis', 'Axes only', 'Delta', 'Belt'],
  ja: ['フレームと軸', '軸ユニットのみ', 'デルタ式', 'ベルト式'],
  es: ['Chasis', 'Solo ejes', 'Delta', 'Cinta'],
  ko: ['프레임과 축', '축만', '델타', '벨트'],
  ru: ['Рама и оси', 'Только оси', 'Дельта', 'Ленточный'],
  de: ['Rahmen und Achsen', 'Nur Achsen', 'Delta', 'Band'],
  'zh-Hans': ['框架和轴', '仅运动轴', '三角洲式', '传送带式'],
  'zh-Hant': ['機架與軸', '僅運動軸', '三角洲式', '輸送帶式'],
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
  const [frame, axes, delta, baby] = variants[lang];
  const subtitles = {m9: 'MGN9H · ' + frame, m12: 'MGN12H · ' + axes, delta, baby};
  for (const link of links) {
    link.search = query.toString();
    link.querySelector('small').textContent = subtitles[link.dataset.rig];
  }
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
