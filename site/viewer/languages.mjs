// One list for the picker, browser preferences, navigation and shared links.
export const supportedLanguages=Object.freeze(['en','ja','es','ko','ru','de','zh-Hans','zh-Hant']);
export const languageNames=Object.freeze({ja:'日本語',en:'English',es:'Español',ko:'한국어',ru:'Русский',de:'Deutsch','zh-Hans':'简体中文','zh-Hant':'繁體中文'});
export function normalizeLanguage(value){
 if(typeof value!=='string')return undefined;
 const [base,tag]=value.trim().replaceAll('_','-').toLowerCase().split('-');
 // Honor an explicit script over the region. Shared zh links default to Simplified.
 if(base==='zh'){
  if(['hant','tw','hk','mo'].includes(tag))return 'zh-Hant';
  if(!tag||['hans','cn','sg','my'].includes(tag))return 'zh-Hans';
  return undefined;
 }
 return supportedLanguages.includes(base)?base:undefined;
}
export function chooseLanguage({query,stored}={}){
 // Shared links and the user's explicit preference take precedence. New
 // visitors start in English, independent of the browser/OS locale.
 return normalizeLanguage(query)||normalizeLanguage(stored)||'en';
}
export function languageURL(href,language){const url=new URL(href),value=normalizeLanguage(language);if(value)url.searchParams.set('lang',value);return url.href}
