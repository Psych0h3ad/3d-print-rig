import {normalizeLanguage} from './languages.mjs?v=cc941088315db1bd6d22';
import {checkedV0ManualData} from './v0-manual-data.mjs?v=093a23ee2a3f4d9871d2';

export function translateV0ReferenceCopy(text,language,fallback){
 const copy=checkedV0ManualData('v0-reference-copy');const lang=normalizeLanguage(language);return lang==='en'?text:copy[text]?.[lang]??fallback(text,language)}
