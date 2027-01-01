import {catalog} from './catalog.mjs?v=2747062e429a92050a5d';
import {copy} from './reference-copy.mjs?v=00b0f3103e926c2d3837';
import {chooseLanguage, languageNames, supportedLanguages} from '../viewer/languages.mjs?v=cc941088315db1bd6d22';
import {toolCopy} from './tools-copy.mjs?v=d7f2a3022bb3f6538fb7';
import {createExplosion} from './explode.mjs?v=945289bc685560b179e0';
import {createTridexMotion} from './tridex-motion.mjs?v=892187c4fe8e005e29f2';
import {createSection} from './section.mjs?v=b1f68bbc3eed41c9f1c4';
import {encodeView, decodeView} from './view-link.mjs?v=d9fbe8a8c47dd7eeb9f4';

// Labels specific to inspection, in addition to the shared gallery copy.
const inspector = {
  en: {
    language: 'Language', printer: 'Printer', views: 'Camera views',
    perspective: 'Perspective', parallel: 'Orthographic', up: 'Z up',
    zoomIn: 'Zoom in', zoomOut: 'Zoom out', pan: 'Right-drag to pan.', touchPan: 'Pan with two fingers.',
    keys: 'Arrows move the view. Shift + arrows rotate. + and − zoom. Home resets the view.',
    queryHelp: 'Use # followed by a CAD number for an exact match. Down and Up step through parts. Escape clears the selection.',
    matches: '{at} of {total}', meshName: 'Mesh', partCount: 'Parts', credits: 'Credits',
    world: 'World coordinates in millimetres', axis: 'Axis', minimum: 'Min', maximum: 'Max', size: 'Size',
    catalog: 'Could not load the printer list.', unknown: 'Printer not found. Choose a printer from the list.',
    check: 'The assembly does not match its reference data.',
    graphics: 'The 3D view is unavailable. Check that WebGL 2 is enabled and try again.',
  },
  ja: {
    language: '言語', printer: '機種', views: '視点',
    perspective: '透視投影', parallel: '平行投影', up: 'Z 軸上向き',
    zoomIn: '拡大', zoomOut: '縮小', pan: '右ドラッグで移動。', touchPan: '2本指でドラッグすると移動。',
    keys: '矢印キーで移動、Shift＋矢印キーで回転、＋と−で拡大・縮小、Homeで視点をリセット。',
    queryHelp: 'CAD番号の前に # を付けると完全一致で検索できます。上下キーで部品を切り替え、Escで選択を解除します。',
    matches: '{total} 件中 {at} 件目', meshName: 'メッシュ名', partCount: '部品数', credits: 'クレジット',
    world: 'ワールド座標（mm）', axis: '軸', minimum: '最小', maximum: '最大', size: '寸法',
    catalog: '機種一覧を読み込めませんでした。', unknown: '指定された機種がありません。一覧から機種を選んでください。',
    check: 'アセンブリが登録データと一致しません。',
    graphics: '3D表示ができません。WebGL 2 が有効か確認して再試行してください。',
  },
  es: {
    language: 'Idioma', printer: 'Impresora', views: 'Vistas de cámara',
    perspective: 'Perspectiva', parallel: 'Ortográfica', up: 'Z hacia arriba',
    zoomIn: 'Acercar', zoomOut: 'Alejar', pan: 'Arrastra con el botón derecho para desplazar.', touchPan: 'Desplaza la vista con dos dedos.',
    keys: 'Flechas para desplazar, Mayús + flechas para girar, + y − para ampliar o reducir e Inicio para restablecer la vista.',
    queryHelp: 'Escribe # y el número CAD para buscar una coincidencia exacta. Usa las flechas arriba y abajo para recorrer las piezas y Esc para borrar la selección.',
    matches: '{at} de {total}', meshName: 'Malla', partCount: 'Piezas', credits: 'Créditos',
    world: 'Coordenadas globales en milímetros', axis: 'Eje', minimum: 'Mín.', maximum: 'Máx.', size: 'Tamaño',
    catalog: 'No se pudo cargar la lista de impresoras.', unknown: 'Impresora no encontrada. Elige una impresora de la lista.',
    check: 'El ensamblaje no coincide con los datos de referencia.',
    graphics: 'La vista 3D no está disponible. Comprueba que WebGL 2 esté activado y vuelve a intentarlo.',
  },
  ko: {
    language: '언어', printer: '프린터', views: '시점',
    perspective: '원근 투영', parallel: '직교 투영', up: 'Z축 위쪽',
    zoomIn: '확대', zoomOut: '축소', pan: '마우스 오른쪽 버튼을 누르고 드래그하면 이동합니다.', touchPan: '두 손가락으로 드래그하면 이동합니다.',
    keys: '화살표 키로 이동, Shift + 화살표 키로 회전, + 및 − 키로 확대 및 축소, Home 키로 보기 초기화.',
    queryHelp: 'CAD 번호 앞에 #을 입력하면 정확히 일치하는 부품을 찾습니다. 위아래 화살표 키로 부품을 전환하고 Esc 키로 선택을 해제합니다.',
    matches: '총 {total}개 중 {at}번째', meshName: '메시 이름', partCount: '부품 수', credits: '제작자 정보',
    world: '월드 좌표(mm)', axis: '축', minimum: '최소', maximum: '최대', size: '크기',
    catalog: '프린터 목록을 불러오지 못했습니다.', unknown: '프린터를 찾을 수 없습니다. 목록에서 프린터를 선택하세요.',
    check: '조립품이 참조 데이터와 일치하지 않습니다.',
    graphics: '3D 보기를 사용할 수 없습니다. WebGL 2가 활성화되어 있는지 확인하고 다시 시도하세요.',
  },
  ru: {
    language: 'Язык', printer: 'Принтер', views: 'Ракурсы',
    perspective: 'Перспектива', parallel: 'Ортогональная проекция', up: 'Z вверх',
    zoomIn: 'Приблизить', zoomOut: 'Отдалить', pan: 'Для сдвига удерживайте правую кнопку мыши и перетаскивайте.', touchPan: 'Для сдвига проведите двумя пальцами.',
    keys: 'Стрелки сдвигают вид, Shift и стрелки вращают модель, + и − меняют масштаб, Home сбрасывает вид.',
    queryHelp: 'Для точного поиска введите # перед номером в CAD. Стрелки вверх и вниз переключают детали, Esc снимает выделение.',
    matches: '{at} из {total}', meshName: 'Имя сетки', partCount: 'Детали', credits: 'Авторы',
    world: 'Мировые координаты в миллиметрах', axis: 'Ось', minimum: 'Мин.', maximum: 'Макс.', size: 'Размер',
    catalog: 'Не удалось загрузить список принтеров.', unknown: 'Принтер не найден. Выберите принтер из списка.',
    check: 'Сборка не соответствует исходным данным.',
    graphics: 'Трёхмерный вид недоступен. Проверьте, включён ли WebGL 2, и повторите попытку.',
  },
  de: {
    language: 'Sprache', printer: 'Drucker', views: 'Kameraansichten',
    perspective: 'Perspektive', parallel: 'Orthogonalprojektion', up: 'Z nach oben',
    zoomIn: 'Vergrößern', zoomOut: 'Verkleinern', pan: 'Zum Verschieben mit der rechten Maustaste ziehen.', touchPan: 'Zum Verschieben mit zwei Fingern ziehen.',
    keys: 'Pfeiltasten verschieben die Ansicht, Umschalt + Pfeiltasten drehen sie. + und − zoomen. Pos1 setzt die Ansicht zurück.',
    queryHelp: 'Für eine genaue Suche # vor die CAD-Nummer setzen. Mit den Pfeiltasten nach oben und unten durch die Teile blättern. Esc hebt die Auswahl auf.',
    matches: '{at} von {total}', meshName: 'Netzname', partCount: 'Teile', credits: 'Urheber',
    world: 'Weltkoordinaten in Millimetern', axis: 'Achse', minimum: 'Min.', maximum: 'Max.', size: 'Maß',
    catalog: 'Die Druckerliste konnte nicht geladen werden.', unknown: 'Drucker nicht gefunden. Wähle einen Drucker aus der Liste.',
    check: 'Die Baugruppe stimmt nicht mit den Referenzdaten überein.',
    graphics: 'Die 3D-Ansicht ist nicht verfügbar. Prüfe, ob WebGL 2 aktiviert ist, und versuche es erneut.',
  },
  'zh-Hans': {
    language: '语言', printer: '打印机', views: '视角',
    perspective: '透视投影', parallel: '正交投影', up: 'Z 轴向上',
    zoomIn: '放大', zoomOut: '缩小', pan: '按住右键拖动可平移。', touchPan: '双指拖动可平移。',
    keys: '方向键平移，Shift 加方向键旋转，+ 和 − 缩放，Home 重置视角。',
    queryHelp: '在 CAD 编号前加 # 可精确搜索。用上下方向键切换零件，按 Esc 取消选择。',
    matches: '第 {at} 项，共 {total} 项', meshName: '网格名称', partCount: '零件数量', credits: '作者信息',
    world: '世界坐标（毫米）', axis: '轴', minimum: '最小值', maximum: '最大值', size: '尺寸',
    catalog: '无法加载打印机列表。', unknown: '找不到指定的打印机。请从列表中选择。',
    check: '装配体与参考数据不一致。',
    graphics: '无法显示 3D 视图。请确认已启用 WebGL 2，然后重试。',
  },
  'zh-Hant': {
    language: '語言', printer: '印表機', views: '視角',
    perspective: '透視投影', parallel: '正交投影', up: 'Z 軸朝上',
    zoomIn: '放大', zoomOut: '縮小', pan: '按住滑鼠右鍵拖曳可平移。', touchPan: '用雙指拖曳可平移。',
    keys: '方向鍵平移，Shift 加方向鍵旋轉，+ 和 − 縮放，Home 重設視角。',
    queryHelp: '在 CAD 編號前加 # 可精確搜尋。用上下方向鍵切換零件，按 Esc 取消選取。',
    matches: '第 {at} 筆，共 {total} 筆', meshName: '網格名稱', partCount: '零件數量', credits: '作者資訊',
    world: '世界座標（毫米）', axis: '軸', minimum: '最小值', maximum: '最大值', size: '尺寸',
    catalog: '無法載入印表機清單。', unknown: '找不到指定的印表機。請從清單中選取。',
    check: '裝配體與參考資料不符。',
    graphics: '無法顯示 3D 視圖。請確認已啟用 WebGL 2，再試一次。',
  },
};

const $ = id => document.getElementById(id);
const body = document.body;
const stage = $('stage');
const canvas = $('canvas');
const selector = $('machine');
const query = $('query');
const languages = $('viewerLanguage');
const views = [...document.querySelectorAll('[data-view]')];
const controls = [...views, $('reset'), $('zoomIn'), $('zoomOut'), query, $('share'), ...$('modes').querySelectorAll('button')];
let updateLabels;
const directionLabels = {front: '−Y', right: '+X', back: '+Y', top: '+Z'};
let language = chooseLanguage({query: new URL(location.href).searchParams.get('lang')});
let t, numbers, lengths;
let item, model, message = 'loading', view = 'studio';
let found = [], result = 0;

function changeParam(name, value) {
  const url = new URL(location.href);
  url.searchParams.set(name, value);
  history.replaceState(history.state, '', url);
}

function homeLink() {
  const home = new URL('../viewer/machines.html#reference-machines', location.href);
  const params = new URL(location.href).searchParams;
  home.searchParams.set('lang', language);
  if (params.has('analytics')) home.searchParams.set('analytics', params.get('analytics'));
  $('home').href = home.href;
  $('home').title = t.title;
}

function themeLabel() {
  const dark = document.documentElement.dataset.theme === 'dark';
  $('themeLabel').textContent = $('theme').title = dark ? t.light : t.dark;
}

function describe(value) {
  if (Array.isArray(value)) return value.map(describe).join('\n');
  if (value && typeof value === 'object') {
    if (supportedLanguages.some(key => Object.hasOwn(value, key))) {
      return describe(value[language] ?? value.en);
    }
    return Object.values(value).map(describe).join(' · ');
  }
  return String(value ?? '');
}

function link(id, href, text) {
  const anchor = $(id);
  anchor.removeAttribute('href');
  if (typeof href === 'string' && href.trim()) {
    try {
      const url = new URL(href, location.href);
      if (url.protocol === 'https:' || (url.protocol === 'http:' && url.origin === location.origin)) {
        anchor.href = url.href;
      }
    } catch { /* Leave an invalid link inactive. */ }
  }
  anchor.textContent = text || '—';
  if (id === 'credit' || id === 'cad') anchor.hidden = !anchor.hasAttribute('href');
}

function metadata() {
  const label = item?.label || item?.id;
  $('title').textContent = label ? label + ' · ' + t.preview : t.preview;
  document.title = $('title').textContent + ' · 3D Print Rig';
  $('place').hidden = !item;
  if (!item) return;
  const layout = new URL('../layout/index.html', location.href);
  layout.searchParams.set('catalog', item.rig);
  layout.searchParams.set('lang', language);
  if (new URLSearchParams(location.search).getAll('analytics').includes('off')) layout.searchParams.set('analytics','off');
  $('place').href = layout.href;
  $('place').title = t.layoutOpen;
  $('parts').textContent = numbers.format(item.parts);
  $('triangles').textContent = numbers.format(item.triangles);
  link('source', item.url, describe(item.source) || t.source);
  link('license', item.licenseUrl, describe(item.license) || t.license);
  link('credit', item.creditUrl, t.credits);
  link('cad', item.cadUrl, t.download);
  const notes = describe(item.notes);
  $('notes').hidden = !notes || notes === t.viewOnly;
  $('notes').textContent = notes;
}

function showBounds(box) {
  const rows = $('bounds');
  rows.replaceChildren();
  for (const axis of ['x', 'y', 'z']) {
    const tr = rows.insertRow();
    const th = document.createElement('th');
    th.scope = 'row';
    th.className = axis;
    th.textContent = axis.toUpperCase();
    tr.append(th);
    const min = box?.min[axis], max = box?.max[axis];
    for (const n of [min, max, max - min]) {
      tr.insertCell().textContent = box ? lengths.format(Math.abs(n) < .005 ? 0 : n) : '—';
    }
  }
}

function projectionLabel() {
  $('projection').textContent = model ? (view === 'studio' ? t.perspective : t.parallel) + ' · ' + t.up : '';
}

function resultLabel() {
  $('results').textContent = $('searchControls').hidden ? '' : found.length
    ? t.matches.replace('{at}', numbers.format(result + 1)).replace('{total}', numbers.format(found.length))
    : t.unavailable;
  $('prev').disabled = $('next').disabled = found.length < 2;
}

function localize() {
  document.documentElement.lang = languages.value = language;
  const occlusion = {
    en: 'Blue stripes mark the part behind other objects.',
    ja: 'ほかの部品の奥にある部分は青い斜線で表示します。',
    es: 'Las líneas azules marcan las zonas ocultas por otras piezas.',
    ko: '다른 부품에 가려진 부분은 파란색 사선으로 표시됩니다.',
    ru: 'Синяя штриховка отмечает участки за другими деталями.',
    de: 'Blaue Schraffuren markieren verdeckte Bereiche des Bauteils.',
    'zh-Hans': '蓝色斜线表示被其他零件遮挡的部分。',
    'zh-Hant': '藍色斜線表示被其他零件遮住的部分。'
  };
  const {left: leftHead, right: rightHead, ...tools} = toolCopy[language];
  const dock = {en:'Park', ja:'退避', es:'Aparcar', ko:'대기 위치', ru:'Парковка', de:'Parken', 'zh-Hans':'停靠', 'zh-Hant':'停靠'};
  t = {...copy[language], ...inspector[language], ...tools, leftHead, rightHead, dock: dock[language], occlusion: occlusion[language]};
  numbers = new Intl.NumberFormat(language);
  lengths = new Intl.NumberFormat(language, {minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false});
  for (const node of document.querySelectorAll('[data-text]')) node.textContent = t[node.dataset.text];
  for (const node of document.querySelectorAll('[data-label]')) {
    const label = t[node.dataset.label];
    node.setAttribute('aria-label', label);
    if (node.tagName === 'BUTTON') node.title = label;
  }
  for (const button of views) {
    const name = button.dataset.view;
    button.setAttribute('aria-label', t[name]);
    const detail = name === 'studio' ? t.perspective : directionLabels[name] + ' · ' + t.parallel;
    button.title = t[name] + ' · ' + detail;
  }
  query.setAttribute('aria-label', t.search);
  query.placeholder = t.search;
  query.title = t.queryHelp;
  if (message) $('message').textContent = t[message];
  homeLink();
  themeLabel();
  metadata();
  showBounds(model?.box);
  projectionLabel();
  resultLabel();
  updateLabels?.();
}

for (const value of supportedLanguages) {
  const option = new Option(languageNames[value], value);
  option.lang = value;
  languages.add(option);
}
languages.addEventListener('change', () => {
  language = languages.value;
  changeParam('lang', language);
  localize();
});
$('theme').addEventListener('click', () => {
  const root = document.documentElement;
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  themeLabel();
});
$('retry').addEventListener('click', () => location.reload());

function status(key) {
  message = key;
  delete body.dataset.ready;
  delete body.dataset.checked;
  $('status').hidden = false;
  $('status').classList.toggle('error', key !== 'loading');
  $('message').textContent = t[key];
  $('retry').hidden = key === 'loading' || key === 'unknown';
  canvas.tabIndex = -1;
  $('axes').setAttribute('hidden', '');
  for (const control of controls) control.disabled = true;
}

function ready() {
  message = null;
  $('status').hidden = true;
  $('axes').removeAttribute('hidden');
  for (const control of controls) control.disabled = false;
  canvas.tabIndex = 0;
  body.dataset.checked = model.sha256;
  body.dataset.ready = model.id;
  $('rebuild').disabled = !$('modes').querySelector('[aria-expanded="true"]');
}

async function createViewer(rigIndex) {
  const [T, {loadReference}, {OrbitControls}, {RoomEnvironment}] = await Promise.all([
    import('../viewer/vendor-r180/three.module.js'),
    import('./fixed-loader.mjs?v=bc3785939418e320c630'),
    import('../viewer/vendor-r180/OrbitControls.js'),
    import('../viewer/vendor-r180/RoomEnvironment.js'),
  ]);

  const renderer = new T.WebGLRenderer({canvas, antialias: true, alpha: true});
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .92;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new T.Scene();
  const studio = new T.PerspectiveCamera(34, 1);
  const ortho = new T.OrthographicCamera(-1, 1, 1, -1);
  for (const camera of [studio, ortho]) {
    camera.up.set(0, 0, 1);
    camera.position.set(0, -1, 0);
  }
  let camera = studio;
  const orbit = new OrbitControls(camera, canvas);
  orbit.enabled = false;
  orbit.zoomToCursor = true;
  orbit.minZoom = .04;
  orbit.maxZoom = 2000;
  orbit.keyRotateSpeed = 10;
  orbit.keyPanSpeed = 14;
  orbit.listenToKeyEvents(canvas);

  const room = new RoomEnvironment();
  const pmrem = new T.PMREMGenerator(renderer);
  const compact = matchMedia('(max-width: 800px)').matches;
  const environment = pmrem.fromScene(room, 0, .1, 100, {size: compact ? 64 : 128});
  scene.environment = environment.texture;
  scene.environmentIntensity = .42;
  room.dispose();
  pmrem.dispose();
  scene.add(new T.AmbientLight(0xf1f5ff, .27));
  function directional(color, intensity, x, y, z) {
    const light = new T.DirectionalLight(color, intensity);
    light.position.set(x, y, z);
    scene.add(light);
    return light;
  }
  const key = directional(0xfff6eb, 2.65, -4, -6, 8);
  key.castShadow = true;
  const shadowSize = compact ? 1024 : 2048;
  key.shadow.mapSize.set(shadowSize, shadowSize);
  key.shadow.bias = -.00012;
  key.shadow.normalBias = .28;
  key.shadow.radius = 4;
  scene.add(key.target);
  const platform = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShadowMaterial({color: 0x08152e, opacity: .13, transparent: true, depthWrite: false})
  );
  platform.receiveShadow = true;
  scene.add(platform);
  directional(0xdfedff, .67, 6, -1, 3);
  directional(0xeaf6ff, 1.55, 1, 5, 4);

  let request, selected, gesture, explosion, motion, envelope;
  const section = createSection(T, renderer, scene);
  const paints = new Map();
  const overlays = [];
  let mode = '', plane = 'x', flipped = false, pair = 'independent', all = false;
  let pose, playFrame = 0;
  let width = 0, height = 0, frame = 0;
  let fitting = false, fitted = false, halfHeight = 1;
  const offset = new T.Vector3(), forward = new T.Vector3();
  const presetRotation = new T.Quaternion();
  const directions = {
    studio: [.87, -1.32, .72], front: [0, -1, 0], right: [1, 0, 0], back: [0, 1, 0],
    // Keep +Y at the top of the image at OrbitControls' polar limit.
    top: [0, -.000001, 1],
  };

  const axes = [...$('axes').querySelectorAll('g')];
  function drawAxes() {
    const m = camera.matrixWorldInverse.elements;
    axes.forEach((group, i) => {
      const x = m[4 * i], y = -m[4 * i + 1];
      const [line, label] = group.children;
      group.setAttribute('visibility', Math.hypot(x, y) < .22 ? 'hidden' : 'visible');
      line.setAttribute('x2', x * 28);
      line.setAttribute('y2', y * 28);
      label.setAttribute('x', x * 38);
      label.setAttribute('y', y * 38);
    });
  }

  function redraw() {
    if (!frame && model) frame = requestAnimationFrame(draw);
  }

  function draw() {
    frame = 0;
    if (!model || !width || !height || renderer.getContext().isContextLost()) return;
    try {
      const {center, radius} = envelope || model;
      const {id} = model;
      const depth = offset.subVectors(center, camera.position).dot(camera.getWorldDirection(forward));
      camera.near = Math.max(radius * .00005, depth - radius * 1.02);
      camera.far = Math.max(camera.near + radius, depth + radius * 1.02);
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
      drawAxes();
      if (body.dataset.ready !== id && !renderer.getContext().isContextLost()) {
        orbit.enabled = true;
        ready();
      }
    } catch {
      unload();
      status('graphics');
    }
  }

  function projection() {
    const aspect = width / height;
    studio.aspect = aspect;
    ortho.top = halfHeight;
    ortho.bottom = -halfHeight;
    ortho.right = halfHeight * aspect;
    ortho.left = -ortho.right;
    camera.updateProjectionMatrix();
  }

  function markView(active) {
    for (const button of views) button.setAttribute('aria-pressed', String(button.dataset.view === active));
  }

  function fit(name) {
    if (!model) return;
    view = name;
    fitted = true;
    if (!width || !height) return;
    fitting = true;
    camera = name === 'studio' ? studio : ortho;
    orbit.object = camera;
    camera.zoom = 1;
    const {center, radius, half} = envelope || model;
    const back = new T.Vector3(...directions[name]).normalize();
    const right = new T.Vector3().crossVectors(camera.up, back).normalize();
    const up = new T.Vector3().crossVectors(back, right);
    const slope = Math.tan(T.MathUtils.degToRad(studio.fov / 2));
    let distance = radius * 1.05;
    halfHeight = 0;
    // Offsets from the world AABB center. Only the camera and its target move.
    for (const x of [-half.x, half.x]) for (const y of [-half.y, half.y]) for (const z of [-half.z, half.z]) {
      const point = new T.Vector3(x,y,z);
      const extent = 1.10 * Math.max(Math.abs(point.dot(up)), Math.abs(point.dot(right)) * height / width);
      halfHeight = Math.max(halfHeight, extent);
      distance = Math.max(distance, point.dot(back) + extent / slope);
    }
    halfHeight = Math.max(halfHeight, radius * .001);
    if (camera === ortho) distance = radius * 3;
    orbit.minDistance = radius * .0005;
    orbit.maxDistance = Math.max(radius * 60, distance * 3);
    orbit.target.copy(center);
    camera.position.copy(center).addScaledVector(back, distance);
    projection();
    orbit.update();
    presetRotation.copy(camera.quaternion);
    fitting = false;
    markView(name);
    projectionLabel();
    redraw();
  }

  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    width = w;
    height = h;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75, Math.sqrt(4000000 / (w * h))));
    renderer.setSize(w, h, false);
    if (!model) return;
    if (fitted) fit(view);
    else {
      projection();
      redraw();
    }
  }
  new ResizeObserver(resize).observe(stage);
  resize();
  orbit.addEventListener('change', () => {
    if (fitting || !model) return;
    fitted = false;
    markView(camera.quaternion.angleTo(presetRotation) < .00001 ? view : '');
    redraw();
  });
  for (const button of views) button.onclick = () => fit(button.dataset.view);
  $('reset').onclick = () => fit('studio');

  function zoom(factor) {
    if (!orbit.enabled) return;
    fitted = false;
    if (camera === studio) {
      offset.subVectors(camera.position, orbit.target).multiplyScalar(1 / factor);
      camera.position.copy(orbit.target).add(offset);
    } else {
      camera.zoom = T.MathUtils.clamp(camera.zoom * factor, orbit.minZoom, orbit.maxZoom);
      camera.updateProjectionMatrix();
    }
    orbit.update();
    redraw();
  }

  $('zoomIn').onclick = () => zoom(1.25);
  $('zoomOut').onclick = () => zoom(.8);
  canvas.addEventListener('keydown', event => {
    if (!orbit.enabled || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === '+' || event.key === '=') zoom(1.25);
    else if (event.key === '-') zoom(.8);
    else if (event.key === 'Home') fit('studio');
    else return;
    event.preventDefault();
  });
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    request?.abort();
    unload();
    status('graphics');
  });
  canvas.addEventListener('webglcontextrestored', () => location.reload());

  const materials = value => Array.isArray(value) ? value : [value];
  function highlight(original, tint) {
    const copy = original.clone();
    copy.color?.set(tint ?? 0x188fff);
    copy.emissive?.set(tint ?? 0x0067cc);
    if (copy.emissive) copy.emissiveIntensity = tint == null ? 1 : .24;
    if (copy.transparent) copy.opacity = Math.max(.65, copy.opacity);
    return copy;
  }

  function mark(mesh) {
      const original = mesh.material;
      // Depth-test the original triangles against the assembly. Only the hidden
      // portions get the locator pattern. Do not raycast or cast shadows with it.
      const overlay = new T.Mesh(mesh.geometry, new T.ShaderMaterial({
        transparent: true,
        clipping: true,
        depthFunc: T.GreaterDepth,
        depthWrite: false,
        polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
        uniforms: {ratio: {value: renderer.getPixelRatio()}},
        vertexShader: `
          #include <clipping_planes_pars_vertex>
          void main() {
            vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
            gl_Position = projectionMatrix * mvPosition;
            #include <clipping_planes_vertex>
          }`,
        fragmentShader: `
          #include <clipping_planes_pars_fragment>
          uniform float ratio;
          void main() {
            #include <clipping_planes_fragment>
            float stripe = mod((gl_FragCoord.x + gl_FragCoord.y) / ratio, 8.0);
            gl_FragColor = vec4(0.05, 0.64, 1.0, stripe < 2.5 ? 0.9 : 0.19);
          }`
      }));
      overlay.renderOrder = 2;
      mesh.add(overlay);
      overlays.push({mesh, original, overlay});
      const tint = paints.get(mesh)?.tint;
      const lit = m => highlight(m, tint);
      mesh.material = Array.isArray(original) ? original.map(lit) : lit(original);
  }

  function unmark() {
    for (const {mesh, original, overlay} of overlays) {
      overlay.removeFromParent();
      overlay.material.dispose();
      materials(mesh.material).forEach(m => m.dispose());
      mesh.material = original;
    }
    overlays.length = 0;
  }

  function selectionLabels() {
    if (!selected) return;
    const n = numbers.format(selected.peers.length);
    $('instanceCount').textContent = t.instances.replace('{n}', n);
    $('highlightAll').textContent = all ? t.single : t.allInstances.replace('{n}', n);
    $('highlightAll').setAttribute('aria-pressed', String(all));
    for (const id of ['highlightAll','prevPart','nextPart']) $(id).hidden = selected.peers.length < 2;
    $('unpaint').disabled = !targets().some(mesh => paints.has(mesh));
  }

  function targets() {
    return all ? selected.peers : [selected.mesh];
  }

  function select(mesh, group = false) {
    unmark();
    selected = null;
    all = false;
    if (mesh) {
      const {row, index} = model.records.get(mesh);
      const peers = model.byStep.get(row.source.step_id);
      selected = {mesh, peers};
      all = group && peers.length > 1;
      $('tint').value = '#' + materials(mesh.material)[0].color.getHexString();
      targets().forEach(mark);
      selectionLabels();
      $('nodeName').textContent = row.name || mesh.name || '—';
      $('meshName').textContent = row.mesh_name || mesh.name || '—';
      $('path').textContent = mesh.userData.sourceLabel || row.source_label || '—';
      $('sourceIndex').textContent = row.source.step_id;
      $('indices').textContent = 'glTF · node ' + index + ' · mesh ' + row.mesh + ' · primitive 0';
    } else {
      for (const field of ['nodeName', 'meshName', 'path', 'sourceIndex', 'indices']) $(field).textContent = '';
    }
    $('selection').hidden = !selected;
    $('clear').hidden = !selected && $('searchControls').hidden;
    $('empty').hidden = !!selected || !$('searchControls').hidden;
    redraw();
  }

  function paint(mesh, tint) {
    if (paints.has(mesh)) {
      materials(mesh.material).forEach(m => m.dispose());
      mesh.material = paints.get(mesh).original;
      paints.delete(mesh);
    }
    if (tint == null) return;
    paints.set(mesh, {original: mesh.material, tint});
    const color = m => {
      const copy = m.clone();
      copy.color.setHex(tint);
      return copy;
    };
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(color) : color(mesh.material);
  }

  function paintSelection(tint) {
    if (!selected) return;
    unmark();
    for (const mesh of targets()) paint(mesh, tint);
    select(selected.mesh, all);
  }

  $('tint').onchange = () => paintSelection(parseInt($('tint').value.slice(1),16));
  $('unpaint').onclick = () => paintSelection(null);
  function revealStage() {
    if (stage.getBoundingClientRect().top < 0) stage.parentElement.scrollIntoView({block: 'start'});
  }
  $('highlightAll').onclick = () => {
    select(selected.mesh, !all);
    revealStage();
  };
  function advance(delta) {
    const {mesh, peers} = selected;
    clearQuery();
    select(peers[(peers.indexOf(mesh) + delta + peers.length) % peers.length]);
  }
  $('prevPart').onclick = () => advance(-1);
  $('nextPart').onclick = () => advance(1);

  function clearQuery() {
    found = [];
    result = 0;
    query.value = '';
    $('searchControls').hidden = true;
    resultLabel();
  }

  function clearSelection() {
    const returnFocus = $('selection').contains(document.activeElement) ||
      $('searchControls').contains(document.activeElement) || document.activeElement === $('clear');
    clearQuery();
    select(null);
    if (returnFocus) query.focus({preventScroll: true});
  }

  function search(delta = 0) {
    if (!model || !orbit.enabled) return;
    const terms = query.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length && !delta) {
      clearSelection();
      return;
    }
    if (!delta || $('searchControls').hidden) {
      // The empty search field also lets keyboard users browse every part.
      found = terms.length ? model.meshes.filter(mesh => {
        const {text, row} = model.records.get(mesh);
        return terms.every(term => term.startsWith('#')
          ? term === '#' + row.source.step_id
          : text.includes(term));
      }) : model.meshes;
      result = delta < 0 ? found.length - 1 : 0;
    } else if (found.length) {
      result = (result + delta + found.length) % found.length;
    }
    $('searchControls').hidden = false;
    resultLabel();
    select(found[result]);
  }

  query.addEventListener('input', () => search());
  query.addEventListener('keydown', event => {
    if (event.isComposing || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === 'ArrowDown') search(1);
    else if (event.key === 'ArrowUp') search(-1);
    else if (event.key === 'Enter') search(event.shiftKey ? -1 : 1);
    else return;
    event.preventDefault();
  });
  $('prev').onclick = () => search(-1);
  $('next').onclick = () => search(1);
  $('clear').onclick = clearSelection;
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !event.isComposing && orbit.enabled && !$('viewLink').open && event.target.tagName !== 'SELECT') {
      clearSelection();
    }
  });

  $('focus').onclick = () => {
    if (!selected || !orbit.enabled) return;
    const box = new T.Box3();
    for (const mesh of targets()) box.expandByObject(mesh, true);
    const r = Math.max(box.getSize(new T.Vector3()).length() * .5, model.radius * .005);
    const dir = camera.position.clone().sub(orbit.target).normalize();
    box.getCenter(orbit.target);
    fitted = false;
    if (camera === studio) {
      camera.position.copy(orbit.target).addScaledVector(dir, Math.max(1, height / width) * r * 4.5);
    } else {
      camera.position.copy(orbit.target).addScaledVector(dir, model.radius * 3);
      camera.zoom = halfHeight * Math.min(1, width / height) / (r * 1.35);
    }
    orbit.update();
    redraw();
    canvas.focus({preventScroll: true});
    const rect = stage.getBoundingClientRect();
    if (rect.top < 0 || rect.bottom > window.innerHeight) stage.scrollIntoView({block: 'center'});
  };

  const ray = new T.Raycaster();
  const pointer = new T.Vector2();
  canvas.addEventListener('pointerdown', event => {
    gesture = event.isPrimary && event.button === 0 && orbit.enabled
      ? {id: event.pointerId, x: event.clientX, y: event.clientY} : null;
  });
  function moved(event) {
    return Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) > 5;
  }
  canvas.addEventListener('pointermove', event => {
    if (gesture && moved(event)) gesture = null;
  });
  canvas.addEventListener('pointercancel', () => { gesture = null; });
  canvas.addEventListener('lostpointercapture', () => { gesture = null; });
  canvas.addEventListener('pointerup', event => {
    if (!gesture || gesture.id !== event.pointerId || !model) return;
    const drag = moved(event);
    gesture = null;
    if (drag) return;
    const rect = canvas.getBoundingClientRect();
    pointer.set(2 * (event.clientX - rect.left) / rect.width - 1, 1 - 2 * (event.clientY - rect.top) / rect.height);
    camera.updateMatrixWorld();
    ray.setFromCamera(pointer, camera);
    clearQuery();
    select(ray.intersectObjects(model.meshes, false).find(hit => section.accept(hit.point))?.object);
  });

  function dispose(root) {
    const resources = new Set();
    root.traverse(object => {
      if (object.geometry) resources.add(object.geometry);
      if (object.isInstancedMesh) resources.add(object);
      if (object.skeleton) resources.add(object.skeleton);
      for (const material of materials(object.material)) {
        if (!material || resources.has(material)) continue;
        resources.add(material);
        for (const value of Object.values(material)) if (value?.isTexture) resources.add(value);
      }
    });
    for (const resource of resources) {
      if (resource.isTexture) resource.image?.close?.();
      resource.dispose();
    }
  }

  const panels = {explode: 'explosionPane', cut: 'cutPane', idex: 'motionPane'};
  function updatePanels() {
    for (const [key, id] of Object.entries(panels)) {
      $(key).setAttribute('aria-expanded', String(mode === key));
      $(id).hidden = key !== mode;
    }
    $('rebuild').disabled = !mode;
  }

  function slider(id, value, suffix, precision = 0) {
    $(id).value = value;
    $(id).nextElementSibling.value = value.toFixed(precision) + suffix;
  }

  function spread(fraction) {
    slider('spread', fraction, '%');
    explosion.apply(fraction / 100);
    const box = new T.Box3().setFromObject(model.root);
    const center = box.getCenter(new T.Vector3());
    const half = box.getSize(new T.Vector3()).multiplyScalar(.5);
    envelope = fraction ? {center, half, radius: half.length(), box} : null;
    light(envelope || model);
    if (fitted) fit(view);
    redraw();
  }

  function cut(axis, amount, azimuth, elevation, flip) {
    plane = axis;
    flipped = flip;
    for (const btn of $('cutAxes').children) btn.setAttribute('aria-pressed', String(btn.dataset.plane === axis));
    $('angles').hidden = axis !== 'free';
    $('flip').setAttribute('aria-pressed', String(flip));
    slider('offset', amount, '%');
    slider('azimuth', azimuth, '°');
    slider('elevation', elevation, '°');
    section.apply({axis, azimuth, elevation, fraction: amount / 100, flip}, model.box);
    redraw();
  }

  function editPlane(axis, flip) {
    cut(axis, $('offset').valueAsNumber, $('azimuth').valueAsNumber, $('elevation').valueAsNumber, flip);
  }
  for (const btn of $('cutAxes').children) btn.onclick = () => editPlane(btn.dataset.plane, flipped);
  $('flip').onclick = () => editPlane(plane, !flipped);
  for (const id of ['azimuth','elevation','offset']) $(id).oninput = () => editPlane(plane, flipped);
  $('spread').oninput = () => spread($('spread').valueAsNumber);

  function updatePlayLabel() {
    $('play').textContent = playFrame ? t.pause : t.play;
    $('play').setAttribute('aria-pressed', String(!!playFrame));
  }
  updateLabels = () => { selectionLabels(); updatePlayLabel(); };

  function stopPlayback() {
    if (playFrame) cancelAnimationFrame(playFrame);
    playFrame = 0;
    updatePlayLabel();
  }
  function position(patch) {
    pose = motion.apply(patch);
    pair = pose.mode;
    const limits = motion.describe(pair);
    for (const key of ['t0','t1','y']) {
      const {min, max, home} = limits[key];
      const lo = key === 't1' && pair === 'independent' ? pose.t0 + limits.minGap : min;
      const hi = key === 't0' && pair === 'independent' ? pose.t1 - limits.minGap : max;
      const element = $(key);
      element.min = (lo - home).toFixed(2);
      element.max = (hi - home).toFixed(2);
      element.step = '.01';
      element.disabled = key === 't1' && pair !== 'independent';
      slider(key, +(pose[key] - home).toFixed(2), '', 2);
    }
    for (const btn of $('pairModes').children) btn.setAttribute('aria-pressed', String(btn.dataset.pair === pair));
    renderer.shadowMap.needsUpdate = true;
    redraw();
  }
  for (const key of ['t0','t1','y']) $(key).oninput = () => {
    stopPlayback();
    position({[key]: $(key).valueAsNumber + motion.describe(pair)[key].home});
  };
  for (const btn of $('pairModes').children) btn.onclick = () => {
    stopPlayback();
    position({mode: btn.dataset.pair});
  };
  $('origin').onclick = () => { stopPlayback(); position(motion.restore()); };
  $('dock').onclick = () => {
    stopPlayback();
    const {t0, t1} = motion.describe();
    position({mode: 'independent', t0: t0.min, t1: t1.max});
  };
  $('play').onclick = () => {
    if (playFrame) return stopPlayback();
    const {t0, t1, y, minGap} = motion.describe(pair);
    const initial = pose, startTime = performance.now();
    // Restrict independent sweeps to disjoint lanes. The same bounds also
    // apply to their interpolation from the current, possibly offset pose.
    const half = (t0.min + t1.max) / 2;
    function tick(now) {
      if (!motion || mode !== 'idex' || document.hidden) return stopPlayback();
      const time = Math.max(0, now - startTime) * .001;
      const blend = Math.min(1, time / 1.4);
      const sample = (a, b, c, phase) => a + blend * (b + (c - b) * (.5 + .44 * Math.sin(phase)) - a);
      const independent = pair === 'independent';
      const next = {
        t0: sample(initial.t0, t0.min, independent ? half - minGap / 2 : t0.max, time * 1.48),
        y: sample(initial.y, y.min, y.max, time * .85),
      };
      if (independent) next.t1 = sample(initial.t1, half + minGap / 2, t1.max, time * 1.12 + 1);
      position(next);
      playFrame = requestAnimationFrame(tick);
    }
    playFrame = requestAnimationFrame(tick);
    updatePlayLabel();
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopPlayback(); });

  function switchTool(key, values) {
    stopPlayback();
    if (mode === 'cut') section.clear();
    if (mode === 'idex') motion.restore();
    if (mode === 'explode') {
      explosion.restore();
      envelope = null;
      light(model);
      if (fitted) fit(view);
    }
    mode = key;
    updatePanels();
    resize();
    if (key === 'explode') spread(values?.[1] ?? 55);
    if (key === 'cut') cut(...(values?.slice(1) ?? ['x', 50, 45, 20, false]));
    if (key === 'idex') {
      const stock = motion.restore();
      position(values ? {mode: values[1], t0: values[2], t1: values[3], y: values[4]} : stock);
    }
    renderer.shadowMap.needsUpdate = true;
    redraw();
  }
  for (const key of Object.keys(panels)) $(key).onclick = () => {
    switchTool(key === mode ? '' : key);
    revealStage();
  };
  $('rebuild').onclick = () => { switchTool(''); fit('studio'); };

  function panelState() {
    if (mode === 'explode') return [mode, $('spread').valueAsNumber];
    if (mode === 'cut') return [mode, plane, $('offset').valueAsNumber, $('azimuth').valueAsNumber, $('elevation').valueAsNumber, flipped];
    if (mode === 'idex') return [mode, pair, pose.t0, pose.t1, pose.y];
    return [''];
  }

  function viewLink() {
    const record = selected && model.records.get(selected.mesh);
    const pick = record ? [record.index, record.row.source.step_id, all] : null;
    const colors = Array.from(paints, ([mesh, {tint}]) => [model.records.get(mesh).index, tint]);
    const link = new URL(location.pathname, location.origin);
    link.searchParams.set('id', model.id);
    link.searchParams.set('lang', language);
    if (new URLSearchParams(location.search).getAll('analytics').includes('off')) link.searchParams.set('analytics','off');
    link.hash = encodeView([model.id, model.sha256, view, camera.position.toArray(), orbit.target.toArray(),
      camera.zoom, pick, panelState(), colors, document.documentElement.dataset.theme]);
    return link.href;
  }
  $('share').onclick = () => {
    stopPlayback();
    $('linkText').value = viewLink();
    $('copyLink').textContent = t.copyView;
    $('viewLink').showModal();
    $('linkText').select();
  };
  $('dismiss').onclick = () => $('viewLink').close();
  $('copyLink').onclick = async () => {
    const link = $('linkText').value;
    try {
      await navigator.clipboard.writeText(link);
      if ($('linkText').value === link) $('copyLink').textContent = t.copied;
    } catch {
      $('linkText').focus();
      $('linkText').select();
    }
  };

  function restoreFragment() {
    if (!location.hash.startsWith('#cad')) return;
    const nodes = [...model.records.keys()];
    const steps = nodes.map(mesh => model.records.get(mesh).row.source.step_id);
    const state = decodeView(location.hash, model, steps);
    $('viewWarning').hidden = true;
    if (!state || (state.panel[0] === 'idex' && !motion)) {
      $('viewWarning').hidden = false;
      return;
    }
    const {panel, selected: pick} = state;
    switchTool(panel[0], panel);
    if (JSON.stringify(panelState()) !== JSON.stringify(panel)) {
      switchTool('');
      $('viewWarning').hidden = false;
      return;
    }
    document.documentElement.dataset.theme = state.theme;
    themeLabel();
    for (const [index, tint] of state.colors) paint(nodes[index], tint);
    if (pick) select(nodes[pick[0]], pick[2]);
    fit(state.view);
    fitted = false;
    camera.position.fromArray(state.position);
    orbit.target.fromArray(state.target);
    camera.zoom = state.zoom;
    projection();
    orbit.update();
    redraw();
  }
  window.addEventListener('hashchange', () => {
    if (!model || !orbit.enabled) return;
    clearSelection();
    for (const mesh of paints.keys()) paint(mesh, null);
    switchTool('');
    fit('studio');
    $('viewWarning').hidden = true;
    restoreFragment();
  });

  function unload() {
    stopPlayback();
    section.clear();
    explosion = motion = pose = envelope = null;
    mode = '';
    updatePanels();
    $('idex').hidden = true;
    $('viewLink').close();
    $('viewWarning').hidden = true;
    unmark();
    for (const mesh of paints.keys()) paint(mesh, null);
    orbit.enabled = false;
    gesture = null;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    const root = model?.root;
    model = null;
    clearQuery();
    select(null);
    if (root) {
      scene.remove(root);
      dispose(root);
      renderer.renderLists.dispose();
    }
    platform.visible = false;
    markView('');
    projectionLabel();
    showBounds(null);
  }

  function checkSpec(item) {
    const spec = rigIndex.machines[item.rig];
    // Match loadReference's base resolution and require an immutable public revision.
    const base = new URL(spec.base_url ?? rigIndex.base_url);
    if (base.origin !== 'https://raw.githubusercontent.com' || base.username || base.password ||
        base.search || base.hash ||
        !/^\/Psych0h3ad\/3d-print-rig-community-models\/[a-f0-9]{40}\/cad-references-v1\/$/i.test(base.pathname) ||
        spec.machine_id !== item.rig || spec.parts !== item.parts ||
        spec.files['model.glb'].decoded_sha256 !== item.sha256) {
      throw new Error('Invalid reference asset record');
    }
  }

  function inspectAssembly(item, loaded, root) {
    const {manifest, nodes, profile, identity} = loaded;
    const pins = rigIndex.machines[item.rig].files;
    // The model loader verifies the transfer and the decompressed payload. The catalog identifies the latter.
    for (const name of ['assembly_manifest.json', 'machine_profile.json', 'model.glb']) {
      const pin = pins[name];
      const checked = identity.files.find(entry => entry.name === name);
      if (!checked || checked.sha256 !== pin.sha256 || checked.bytes !== pin.bytes ||
          checked.decoded_sha256 !== pin.decoded_sha256 || checked.decoded_bytes !== pin.decoded_bytes) {
        throw new Error('Unexpected reference file identity');
      }
    }
    const file = identity.files.find(entry => entry.name === 'model.glb');
    if (nodes.size !== item.parts || manifest.parts.length !== item.parts ||
        profile.motion_preview !== false ||
        Object.keys(profile.axes).length || identity.files.length !== 3 ||
        identity.machine_id !== item.rig || file.decoded_sha256 !== item.sha256) {
      throw new Error('Unexpected assembly identity or configuration');
    }

    // Bind the unmodified STEP occurrence to its mesh before any display transforms.
    const records = new Map();
    for (const [index, row] of manifest.parts.entries()) {
      const mesh = nodes.get(row.key);
      const matrix = row.native_matrix_mm;
      if (!mesh?.isMesh || records.has(mesh) || row.source.step_id == null ||
          mesh.userData.stepId !== row.source.step_id || !Array.isArray(row.source.assembly_path) ||
          JSON.stringify(mesh.userData.occurrence) !== JSON.stringify(row.source.assembly_path) ||
          matrix.length !== 16 || !matrix.every(Number.isFinite) ||
          mesh.matrix.elements.some((x, i) => !Number.isFinite(x) || Math.abs(x - matrix[i]) > 1e-10)) {
        throw new Error('Unexpected CAD occurrence or placement');
      }
      const text = [row.name, row.mesh_name, row.source_label, mesh.userData.sourceLabel,
        mesh.name, row.source.step_id].join(' ').toLowerCase();
      records.set(mesh, {row, index, text});
    }

    // Use the inspector's Z-up millimetre frame without changing the loaded scene or part matrices.
    root.rotation.x = Math.PI * .5;
    root.scale.setScalar(1000);
    const meshes = [];
    let triangles = 0;
    root.traverseVisible(mesh => {
      if (!mesh.isMesh) return;
      if (!records.has(mesh)) throw new Error('Unknown visible mesh');
      for (const material of materials(mesh.material)) {
        if (material.transparent) {
          material.depthWrite = false;
        }
      }
      mesh.castShadow = mesh.receiveShadow = !materials(mesh.material).some(material => material.transparent);
      triangles += mesh.geometry.index.count / 3;
      meshes.push(mesh);
    });
    if (!meshes.length || meshes.length !== item.parts || triangles !== item.triangles) {
      throw new Error('Unexpected part or triangle count');
    }
    root.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(root, true);
    const center = box.getCenter(new T.Vector3());
    const half = box.getSize(new T.Vector3()).multiplyScalar(.5);
    const radius = half.length();
    const dimensions = item.dimensionsMM;
    if (box.isEmpty() || !Number.isFinite(radius) || radius <= 0 ||
        dimensions.length !== 3 || !dimensions.every(Number.isFinite) ||
        half.toArray().some((v, i) => Math.abs(2 * v - dimensions[i]) > 1e-7)) {
      throw new Error('Unexpected model bounds');
    }
    const byStep = new Map();
    for (const [mesh, {row}] of records) {
      const step = row.source.step_id;
      if (!byStep.has(step)) byStep.set(step, []);
      byStep.get(step).push(mesh);
    }
    return {id: item.id, sha256: file.decoded_sha256, root, records, meshes, box, center, half, radius, byStep};
  }

  function light({center, radius, box}) {
    key.target.position.copy(center);
    key.position.copy(center).addScaledVector(new T.Vector3(-3, -4, 12).normalize(), radius * 3);
    Object.assign(key.shadow.camera, {
      left: -radius, right: radius, top: radius, bottom: -radius, near: .1, far: radius * 6,
    });
    key.shadow.camera.updateProjectionMatrix();
    platform.visible = true;
    platform.scale.setScalar(radius * 5);
    platform.position.set(center.x, center.y, box.min.z - .2);
    renderer.shadowMap.needsUpdate = true;
  }

  function display() {
    scene.add(model.root);
    light(model);
    showBounds(model.box);
    explosion = createExplosion(T, model);
    motion = createTridexMotion(T, model);
    $('idex').hidden = !motion;
    resize();
    fit('studio');
    restoreFragment();
  }

  return async function load(item) {
    request?.abort();
    request = new AbortController();
    const {signal} = request;
    status('loading');
    unload();
    let root, failure = 'check';
    try {
      checkSpec(item);
      failure = 'error';
      const loaded = await loadReference(rigIndex, item.rig, {
        signal,
      });
      if (signal.aborted) {
        dispose(loaded.root);
        return;
      }
      failure = 'check';
      root = new T.Group();
      root.add(loaded.root);
      model = inspectAssembly(item, loaded, root);
      failure = 'graphics';
      display();
    } catch {
      if (signal.aborted) return;
      request.abort();
      if (model) unload();
      else if (root) dispose(root);
      status(failure);
    }
  };
}

async function start() {
  const {machines, rigIndex} = await catalog();
  if (!Array.isArray(machines) || !machines.length || !rigIndex?.machines) {
    throw new Error('Missing reference data');
  }
  const items = new Map();
  for (const machine of machines) {
    if (typeof machine?.id !== 'string' || !/^[a-z0-9_-]+$/i.test(machine.id) || items.has(machine.id)) {
      throw new Error('Invalid or duplicate printer ID');
    }
    items.set(machine.id, machine);
  }
  selector.replaceChildren(...machines.map(machine => new Option(machine.label || machine.id, machine.id)));
  const params = new URL(location.href).searchParams;
  const ids = params.getAll('id');
  const id = ids.length > 1 || params.has('machine') ? '' : (ids[0] ?? machines[0].id);
  item = items.get(id);
  if (!item) {
    const option = new Option('—', '');
    option.disabled = true;
    selector.prepend(option);
    status('unknown');
  }
  selector.value = item?.id ?? '';
  metadata();
  let load;
  selector.addEventListener('change', () => {
    item = items.get(selector.value);
    if (!item) return;
    if (location.hash.startsWith('#cad')) history.replaceState(history.state, '', location.pathname + location.search);
    changeParam('id', item.id);
    metadata();
    status('loading');
    if (load) load(item);
  });
  selector.disabled = false;
  try {
    load = await createViewer(rigIndex);
    if (item) await load(item);
  } catch {
    status('graphics');
  }
}

localize();
status('loading');
start().catch(() => status('catalog'));
