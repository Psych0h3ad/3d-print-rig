import {receiveManualSourceFixture} from './v0_manual_source_fixture.mjs';
import {translateV0ManualCopy} from '../site/viewer/v0-current-manual-copy.mjs';
import assert from 'node:assert/strict';
import {chooseLanguage,normalizeLanguage,languageURL,languageNames} from '../site/viewer/languages.mjs';
import {loadLanguage,formatMessage} from '../site/viewer/i18n.mjs';
import {sourceLanguages,sourceText} from '../site/viewer/source-assembly-messages.mjs';
import {e3ngSourceNotices,sourceColorLabel} from '../site/viewer/source-assembly-notices509.mjs';
import {sourceXYMessage} from '../site/viewer/source-assembly-runtime/source_XY309.mjs';
import {t,resolveLayoutLanguage} from '../site/layout/layout-i18n.mjs';
import {homeMessages} from '../site/home/locale-data.mjs';
import {hasJapaneseSourceText} from './build_locales.mjs';

const start='https://example.org/rig/viewer/?analytics=off&machine=voron_trident_350#head';
for(const [lang,aliases,label,printer,save,liner,moving,original] of [
 ['zh-Hans',['zh','zh-CN','ZH_SG','zh-MY','zh-Hans-TW'],'简体中文','打印机','保存配置','垫板尺寸','移动','原始颜色'],
 ['zh-Hant',['zh-TW','zh-HK','zh_MO','zh-Hant-CN'],'繁體中文','印表機','儲存配置','墊板尺寸','移動','原始顏色']
]){
 assert.equal(languageNames[lang],label);
 for(const query of [lang,...aliases]){
  assert.equal(normalizeLanguage(query),lang);
  const href=languageURL(start,query),url=new URL(href);
  assert.equal(url.searchParams.get('lang'),lang);
  assert.equal(url.searchParams.get('analytics'),'off');
  assert.equal(url.searchParams.get('machine'),'voron_trident_350');
  assert.equal(url.hash,'#head');
  assert.equal(resolveLayoutLanguage({href,stored:'ja'}),lang);
  assert.equal(chooseLanguage({stored:query}),lang);
  assert.equal(chooseLanguage({query,stored:'en'}),lang);
  assert.equal(t('layout.linerSize',{width:1200,depth:450},query),liner+'：1200 × 450 mm');
 }
 assert.equal(homeMessages[lang].navPrinters,printer);
 assert.ok(sourceLanguages.includes(lang));
 assert.equal(sourceText('save',lang),save);
 assert.equal(sourceColorLabel(lang),original);
 assert.ok(sourceXYMessage({code:'SOURCE_FIXED_XY_PATH'},lang).startsWith(moving));
 assert.ok(e3ngSourceNotices(lang).every(s=>/[\p{Script=Han}]/u.test(s)));
 assert.equal(hasJapaneseSourceText('模型',lang),false);
 assert.equal(hasJapaneseSourceText('モデル',lang),true);
 assert.equal(hasJapaneseSourceText('読み込む',lang),true);
 await loadLanguage(lang);
 assert.match(formatMessage('ui.afterburner_preview',{},lang),/M3.*相交/u);
 assert.equal(formatMessage('ui.language',{},lang),lang==='zh-Hant'?'語言':'语言');
}
assert.equal(hasJapaneseSourceText('模型','de'),true);
assert.equal(chooseLanguage({languages:['zh-HK']}),'en');
assert.equal(chooseLanguage({query:'en',stored:'zh-Hant'}),'en');
const {bundle}=await receiveManualSourceFixture();
const copies=Object.entries(bundle.data).filter(([name])=>name.endsWith('-copy'));
assert.equal(copies.length,7);
let checked=0;
for(const [,copy]of copies)for(const [en,row]of Object.entries(copy)){
 for(const [lang,regional] of [['zh-Hans','zh-CN'],['zh-Hant','zh-TW']]){
  const text=row[lang];
  assert.match(text,/\p{Script=Han}/u);
  assert.equal(hasJapaneseSourceText(text,lang),false);
  assert.equal(translateV0ManualCopy(en,lang),text);
  assert.equal(translateV0ManualCopy(en,regional),text);
  const identifiers=s=>(s.match(/M\d+x\d+|[A-Z]{2,}\d*|\d+(?:\.\d+)?/gu)||[]).sort();
  assert.deepEqual(identifiers(text),identifiers(en),en);
  checked++;
 }
}
assert.equal(checked,404);
console.log('Chinese language aliases, navigation, layout and assembly text passed.');
