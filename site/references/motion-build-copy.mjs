const words = {
  en: [
    'Motion','Parts & color','Assembly','Assembly group','Part','Whole group','Original color',
    'Remove','Restore','Mark checked','Uncheck','Dim previous groups','Undo','Redo','Reset edits',
    'At least one part must remain.','Check groups in their CAD positions. This sequence is for review only.',
    'Previous group','Next group','Checked','Included','Color','Save build','Load build',
    'Changes affect the preview only. Motion follows the original model.','Removed','Search by name or number',
  ],
  ja: [
    '動作','構成と色','組み立て','ユニット','部品','ユニット全体','元の色',
    '取り外す','取り付ける','確認済みにする','確認を取り消す','前のユニットをグレー表示','元に戻す','やり直す','編集をリセット',
    '部品を1点以上残してください。','元のCAD位置で順に確認できます。実機の組立手順は示していません。',
    '前のユニット','次のユニット','確認済み','装着済み','色','構成を保存','構成を読込',
    '取り外しは表示に反映されます。動作は元の機構に従います。','取り外し済み','部品名や番号で検索',
  ],
  de: [
    'Bewegung','Teile & Farbe','Aufbau','Baugruppe','Bauteil','Ganze Gruppe','Originalfarbe',
    'Entfernen','Einbauen','Geprüft','Markierung löschen','Vorige Gruppen grau','Rückgängig','Wiederholen','Zurücksetzen',
    'Mindestens ein Teil muss bleiben.','Gruppen in CAD-Position prüfen. Die Reihenfolge dient nur zur Ansicht.',
    'Vorige Gruppe','Nächste Gruppe','Geprüft','Eingebaut','Farbe','Speichern','Laden',
    'Nur die Ansicht ändert sich. Die Bewegung folgt dem Originalmodell.','Entfernt','Name oder Nummer suchen',
  ],
  es: [
    'Movimiento','Piezas y color','Montaje','Conjunto','Pieza','Todo el conjunto','Color original',
    'Quitar','Colocar','Marcar revisado','Desmarcar','Atenuar grupos anteriores','Deshacer','Rehacer','Restablecer',
    'Debe quedar al menos una pieza.','Revisa los grupos en su posición CAD. El orden solo sirve para la revisión.',
    'Grupo anterior','Grupo siguiente','Revisadas','Incluidas','Color','Guardar','Cargar',
    'Los cambios solo afectan a la vista. Se mantiene el movimiento original.','Retirada','Buscar nombre o número',
  ],
  ko: [
    '동작','부품과 색상','조립','조립 그룹','부품','그룹 전체','원래 색상',
    '분리','장착','확인 완료','확인 취소','이전 그룹 회색 표시','실행 취소','다시 실행','초기화',
    '부품을 하나 이상 남기세요.','CAD 위치에서 그룹을 확인하세요. 검토용 순서입니다.',
    '이전 그룹','다음 그룹','확인됨','장착됨','색상','구성 저장','구성 열기',
    '변경 사항은 보기에만 적용됩니다. 동작은 원래 모델을 따릅니다.','분리됨','부품 이름 또는 번호 검색',
  ],
  ru: [
    'Ход','Детали и цвет','Сборка','Узел','Деталь','Весь узел','Исходный цвет',
    'Снять','Добавить','Проверено','Снять отметку','Предыдущие узлы серым','Отмена','Повтор','Сбросить',
    'Оставьте хотя бы одну деталь.','Проверяйте узлы на местах в CAD. Это порядок просмотра модели.',
    'Назад','Далее','Проверено','В сборке','Цвет','Сохранить','Загрузить',
    'Изменяется только вид. Движение задано исходной моделью.','Снято','Поиск по имени или номеру',
  ],
  'zh-Hans': [
    '运动','零件与颜色','组装','组件','零件','整个组件','原色',
    '拆下','装上','标记已检查','取消标记','之前的组件显示为灰色','撤销','重做','重置编辑',
    '请至少保留一个零件。','按原始 CAD 位置检查各组件。此顺序仅供查看。',
    '上一组','下一组','已检查','已安装','颜色','保存配置','加载配置',
    '更改仅影响预览。运动仍按原始模型执行。','已拆下','搜索零件名称或编号',
  ],
  'zh-Hant': [
    '運動','零件與顏色','組裝','組件','零件','整個組件','原色',
    '拆下','裝上','標記已檢查','取消標記','之前的組件顯示為灰色','復原','重做','重設編輯',
    '請至少保留一個零件。','依原始 CAD 位置檢查各組件。此順序僅供查看。',
    '上一組','下一組','已檢查','已安裝','顏色','儲存設定','載入設定',
    '變更僅影響預覽。運動仍按照原始模型執行。','已拆下','搜尋零件名稱或編號',
  ],
}

const keys = 'motion parts assembly group part all original remove restore check uncheck dim undo redo reset keep note prev next checked included color save load warn removed search'.split(' ')
export const buildCopy = Object.fromEntries(Object.entries(words).map(([lang, row]) =>
  [lang, Object.fromEntries(keys.map((key,i) => [key,row[i]]))]))
