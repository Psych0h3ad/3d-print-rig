export const favoriteKey = '3d-print-rig:favorite-machines:v1';
export const favoriteText = {
  en: {saved: 'Saved', save: 'Save printer', remove: 'Remove from saved printers', empty: 'No saved printers yet',
    hint: 'Select the bookmark on a printer to save it.', none: 'No saved printers match these filters', temporary: 'Changes to saved printers will be lost when you leave this page.'},
  ja: {saved: 'お気に入り', save: 'お気に入りに追加', remove: 'お気に入りから削除', empty: 'お気に入りはまだありません',
    hint: '機種のブックマークを押すと、お気に入りに追加できます。', none: '条件に合うお気に入りはありません', temporary: 'このページを離れると、お気に入りの変更は失われます。'},
  es: {saved: 'Guardadas', save: 'Guardar impresora', remove: 'Quitar de las impresoras guardadas', empty: 'Todavía no hay impresoras guardadas',
    hint: 'Selecciona el marcador de una impresora para guardarla.', none: 'Ninguna impresora guardada coincide con estos filtros', temporary: 'Al salir de esta página se perderán los cambios en las impresoras guardadas.'},
  ko: {saved: '즐겨찾기', save: '즐겨찾기에 추가', remove: '즐겨찾기에서 삭제', empty: '즐겨찾기에 추가한 프린터가 없습니다',
    hint: '프린터의 북마크를 누르면 즐겨찾기에 추가됩니다.', none: '조건에 맞는 즐겨찾기 프린터가 없습니다', temporary: '이 페이지를 벗어나면 즐겨찾기 변경 사항이 사라집니다.'},
  ru: {saved: 'Избранное', save: 'Добавить в избранное', remove: 'Удалить из избранного', empty: 'В избранном пока нет принтеров',
    hint: 'Нажмите на значок закладки на карточке принтера, чтобы добавить его в избранное.', none: 'В избранном нет принтеров с такими параметрами', temporary: 'При выходе со страницы изменения в избранном будут потеряны.'},
  de: {saved: 'Gespeichert', save: 'Drucker speichern', remove: 'Aus gespeicherten Druckern entfernen', empty: 'Noch keine Drucker gespeichert',
    hint: 'Wähle das Lesezeichen am Drucker aus, um ihn zu speichern.', none: 'Kein gespeicherter Drucker passt zu diesen Filtern', temporary: 'Änderungen an gespeicherten Druckern gehen beim Verlassen dieser Seite verloren.'},
  'zh-Hans': {saved: '已收藏', save: '收藏打印机', remove: '取消收藏', empty: '还没有收藏的打印机',
    hint: '点击打印机卡片上的书签即可收藏。', none: '收藏中没有符合筛选条件的打印机', temporary: '离开此页面后，对收藏的更改将丢失。'},
  'zh-Hant': {saved: '已收藏', save: '收藏印表機', remove: '取消收藏', empty: '尚未收藏任何印表機',
    hint: '點選印表機卡片上的書籤即可收藏。', none: '收藏中沒有符合篩選條件的印表機', temporary: '離開此頁面後，對收藏的變更將會遺失。'},
};

// Layout reads the same oldest-first array. Never write back on a read or filter change.
export function readFavorites(window, registered) {
  let raw;
  try { raw = window.localStorage.getItem(favoriteKey); } catch { return null; }
  if (!raw || raw.length > 32768) return new Set();
  try {
    const ids = JSON.parse(raw);
    if (Array.isArray(ids)) return new Set(ids.filter(id => registered.has(id)));
  } catch {}
  return new Set();
}

export function bookmark(document) {
  const svg = tag => document.createElementNS('http://www.w3.org/2000/svg', tag);
  const icon = svg('svg'), path = svg('path');
  icon.setAttribute('viewBox', '0 0 24 24'); icon.setAttribute('aria-hidden', 'true');
  path.setAttribute('d', 'M5 5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-4.5L5 21Z');
  icon.append(path);
  return icon;
}
