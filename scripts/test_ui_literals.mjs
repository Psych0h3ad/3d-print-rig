import assert from 'node:assert/strict';
import {javascriptLiterals,localizedJavascriptLiterals} from './js-ui-literals.mjs';
assert.deepEqual(javascriptLiterals("const x=/[\"']/gu; const title='入力の出典'; // 'comment'\nconst y=a / b; status.textContent='再生';"),['入力の出典','再生']);
assert.deepEqual(javascriptLiterals('const s=`先頭 ${items.map(x=>`${x ? "有効" : "無効"}`).join(" · ")}末尾`;const t="後続";'),['有効','無効','{0}',' · ','先頭 {0}末尾','後続']);
assert.deepEqual(javascriptLiterals('function f(){return /[\"\\/]/.test(x) ? "値" : "なし"}'),['値','なし']);
assert.deepEqual(javascriptLiterals('const s=`${({x:"設定"}).x}終端`; /* "comment" */'),['設定','{0}終端']);
console.log('PASS UI literal extraction with regex quotes, division, comments and nested templates');

const rows=localizedJavascriptLiterals(`// 'zh-Hant':'說明'
 const a={'zh-Hans':'模型',ja:'模型'},b={"zh-Hant":{"id":"說明","id-2":"儲存"}};
 const c={'zh-Hans':['说明','模型']},d={'zh-Hant':fn('設定')},e='說明';`);
assert.deepEqual(rows.filter(r=>/[\p{Script=Han}]/u.test(r.value)).map(r=>[r.value,r.language]),[
 ['模型','zh-Hans'],['模型',undefined],['說明','zh-Hant'],['儲存','zh-Hant'],
 ['说明','zh-Hans'],['模型','zh-Hans'],['設定',undefined],['說明',undefined]
]);
