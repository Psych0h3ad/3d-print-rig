import {normalizeLanguage} from '../viewer/languages.mjs?v=cc941088315db1bd6d22';
import {funMessages} from '../viewer/locales/fun.mjs?v=0832ded3385e5e0bb9e6';

const messageId=key=>'fun.'+key.replace(/[A-Z]/gu,letter=>'_'+letter.toLowerCase());
export function funWords(language='en'){
 const dictionary=funMessages[normalizeLanguage(language)||'en'];
 return Object.fromEntries(Object.entries(dictionary).map(([id,text])=>[id.slice(4).replace(/_([a-z])/gu,(_,letter)=>letter.toUpperCase()),text]));
}
export function formatFunMessage(key,values={},language='en'){
 const dictionary=funMessages[normalizeLanguage(language)||'en'],id=key.startsWith('fun.')?key:messageId(key);
 if(!Object.hasOwn(dictionary,id))throw new RangeError('Unknown wallpaper message: '+id);
 return dictionary[id].replace(/\{(\d+)\}/gu,(_,name)=>{
  if(!Object.hasOwn(values,name))throw new TypeError('Missing wallpaper message value: '+name);
  return String(values[name]);
 });
}
