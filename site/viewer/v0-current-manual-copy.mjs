import {translateV0ReferenceCopy} from './v0-reference-copy.mjs?v=49b08bf2cc4a440bf474';
import {v0ManualDataReady} from './v0-manual-data.mjs?v=093a23ee2a3f4d9871d2';
import {translateV0FanCopy} from './v0-fan-copy.mjs?v=968b8345d62f4764f09f';
import {translateV0EnclosureCopy} from './v0-enclosure-copy.mjs?v=cd3b285745484174a328';
import {translateV0PanelClosureCopy} from './v0-panel-closure-copy.mjs?v=36d482fcad2c1db2acab';
import {translateV0PanelDoorCopy} from './v0-panel-door-copy.mjs?v=72f6698bc51ae9874f8c';
import {translateV0TophatCopy} from './v0-tophat-copy.mjs?v=f36d3ed5298a8108e7a3';
import {translateV0SpoolCopy} from './v0-spool-copy.mjs?v=3acac603a8aba249ccd4';
export function translateV0ManualCopy(text,language,fallback=(value)=>value){
 if(!v0ManualDataReady())return fallback(text,language);
 const copies=[translateV0ReferenceCopy,translateV0FanCopy,translateV0EnclosureCopy,translateV0PanelClosureCopy,translateV0PanelDoorCopy,translateV0TophatCopy,translateV0SpoolCopy];
 for(const copy of copies){const value=copy(text,language,(value)=>value);if(value&&value!==text)return value}
 return fallback(text,language);
}
