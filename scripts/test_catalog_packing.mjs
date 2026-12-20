import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {compileCatalog,compileLocale,sourceRevision} from './build_locales.mjs';
import {definitions} from '../site/viewer/locales/catalog.mjs';
import {createTranslator} from '../site/viewer/translation-engine.mjs';
const source=JSON.parse(await fs.readFile(new URL('../localization/source.json',import.meta.url),'utf8'));
const expected=Object.fromEntries(Object.entries(source.entries).map(([id,e])=>[id,JSON.parse(JSON.stringify({...e,revision:sourceRevision(e)}))]));
assert.equal(JSON.stringify(definitions),JSON.stringify(expected),'Every value, alias, revision, ID and own-field order must match the original JSON module');
const fixture={entries:{first:{kind:'message',ja:'一',en:'One',aliases:['旧一'],extra:{v:[1,null,'x']}},second:{en:'Second',ja:'二',kind:'template',aliases:[]},third:{kind:'message',en:'Third',ja:'三',omitted:undefined}}};
for(const id of ['text.0000','text.0427','text.9999','text.005','text.00001','1','text.12ab'])
 fixture.entries[id]={revision:'previous',kind:'message',ja:id,en:id};
const fixtureCode=compileCatalog(fixture),fixtureModule=await import('data:text/javascript;base64,'+Buffer.from(fixtureCode).toString('base64'));
const fixtureExpected=Object.fromEntries(Object.entries(fixture.entries).map(([id,e])=>[id,JSON.parse(JSON.stringify({...e,revision:sourceRevision(e)}))]));
assert.equal(JSON.stringify(fixtureModule.definitions),JSON.stringify(fixtureExpected));assert(!Object.hasOwn(fixtureModule.definitions.third,'omitted'));
assert(!/^(?:const|let|var)\s+(?:layouts|rows)=/m.test(compileCatalog(source)),'Do not retain a redundant packed input alongside the exported catalog');
const dictionaries=new Map();for(const lang of ['es','ko','ru','de','zh-Hans','zh-Hant'])dictionaries.set(lang,(await import(new URL('../site/viewer/locales/'+lang+'.mjs',import.meta.url))).default);
for(const [lang,decoded] of dictionaries){
 const locale=JSON.parse(await fs.readFile(new URL('../localization/'+lang+'.json',import.meta.url),'utf8'));
 const plain=Object.fromEntries(Object.entries(locale.messages).map(([id,m])=>[id,[m.source_revision,m.text]]));
 assert.equal(JSON.stringify(decoded),JSON.stringify(plain),lang+' dictionary, revision bits and key order');
}
const sample={language:'es',messages:{
 'text.0012':{source_revision:'00000000000000000001',text:'a'},
 'format.zero':{source_revision:'00000000000000000000',text:'b'},
 '1a':{source_revision:'ffffffffffffffffffff',text:'c'},
}};
const compiled=compileLocale(sample);
const readModule=code=>import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
assert.deepEqual((await readModule(compiled)).default,{'text.0012':['00000000000000000001','a'],'format.zero':['00000000000000000000','b'],'1a':['ffffffffffffffffffff','c']});
await assert.rejects(readModule(compiled.replace(/atob\("[^"]*"\)/,'atob("")')),/revision table/);
for(const bad of [null,0,'a'.repeat(19),'0'.repeat(21),'x'.repeat(20)]){
 assert.throws(()=>compileLocale({...sample,messages:{bad:{source_revision:bad,text:'!'}}}),/Invalid source revision/);
}
const before=createTranslator(expected,{dictionaries}),after=createTranslator(definitions,{dictionaries});let formats=0,lookups=0;
for(const[id,e]of Object.entries(expected)){
 for(const text of [e.ja,e.en,...e.aliases||[]]){assert.equal(after.messageIdFor(text),before.messageIdFor(text));lookups++}
 for(const lang of ['en','ja','es','ko','ru','de','zh-Hans','zh-Hant']){assert.equal(after.formatMessage(id,['A','B','C','D'],lang),before.formatMessage(id,['A','B','C','D'],lang));formats++}
}
assert.equal(compileCatalog(source),await fs.readFile(new URL('../site/viewer/locales/catalog.mjs',import.meta.url),'utf8'));
console.log(JSON.stringify({sourceEntries:Object.keys(expected).length,formattedLanguageCases:formats,sourceAliasLookups:lookups,fixtureCases:3,fullRuntimeObjectAndFieldOrderExact:true,scope:'Lossless generated message catalog representation; no UI text, model or physical-fit change'}));
