import {normalizeLanguage} from '../viewer/languages.mjs?v=cc941088315db1bd6d22';
import {embedTarget} from '../viewer/embed-contract.mjs?v=efefdd1fb25011506d9b';
import {machineChoices} from '../viewer/machines.js?v=eb44b698abc0df13c612';
const $=id=>document.getElementById(id);
const language=normalizeLanguage(new URL(location.href).searchParams.get('lang')||navigator.language);
const ja=language==='ja';
// This small shell loads no CAD until the visitor activates the viewer.
const words=ja?{load:'3Dモデルを表示',intro:'マシンを回転して、構造を見てみよう。',detail:'ドラッグで回転 · ピンチ・ホイールで拡大縮小',open:'3D Print Rigで開く',live:'Live · 更新を自動反映',error:'指定された機種・埋め込み形式は現在利用できません。元のサイトで確認してください。',unavailable:'接続できませんでした。元のサイトで開いてください。'}:{load:'Load 3D model',intro:'Explore the machine in 3D.',detail:'Drag to orbit · Pinch or scroll to zoom',open:'Open in 3D Print Rig',live:'Live · Updates automatically',error:'This machine or embed format is unavailable. Check the original site.',unavailable:'Could not connect. Open the viewer on the original site.'};
words.error=ja?'指定された機種・構成・埋め込み形式は現在利用できません。元のサイトで確認してください。':'This machine, configuration or embed format is unavailable. Check the original site.';
const chinese={
 'zh-Hans':{load:'加载 3D 模型',intro:'旋转模型，查看打印机结构。',detail:'拖动旋转 · 捏合或滚动缩放',open:'在 3D Print Rig 中打开',live:'自动更新',
  unavailable:'连接失败。请在原网站中打开查看器。',error:'此机型、配置或嵌入格式当前不可用。请在原网站上查看。',experimental:'此功能处于 Alpha 测试阶段，外观和操作方式可能会有变化。'},
 'zh-Hant':{load:'載入 3D 模型',intro:'旋轉模型，查看印表機結構。',detail:'拖曳旋轉 · 雙指或滾輪縮放',open:'在 3D Print Rig 中開啟',live:'自動更新',
  unavailable:'無法連線。請在原網站開啟檢視器。',error:'此機型、設定或嵌入格式目前無法使用。請至原網站查看。',experimental:'此功能尚在 Alpha 測試階段，外觀和操作方式可能會變更。'}
}[language];
if(chinese)Object.assign(words,chinese);
document.documentElement.lang=chinese?language:ja?'ja':'en';
for(const[id,text]of Object.entries({load:words.load,intro:words.intro,detail:words.detail,openViewer:words.open,policy:(chinese?'Alpha · ':ja?'アルファテスト · ':'Alpha test · ')+words.live}))$(id).textContent=text;
$('experimental').textContent=chinese?words.experimental:ja?'アルファテスト段階の機能です。開発中のため、表示や操作が変わる場合があります。':'Alpha test: appearance and controls may change during development.';
$('openViewer').href=new URL('../viewer/',location.href);
try {
  const {url,theme}=embedTarget(location.href),machine=url.searchParams.get('machine');
  if(machine){
    const selected=machineChoices.find(row=>row.id===machine && row.available!==false);
    if(!selected)throw Error('Unknown machine');
    const expected=new URL(selected.page,new URL('../viewer/',location.href));
    if(expected.pathname.endsWith('/'))expected.pathname+='index.html';
    if(url.pathname!==expected.pathname)throw Error('Machine and controller do not match');
    $('modelName').textContent=selected.label.split(' · ')[0];
  }
  const dark=theme==='dark'||theme==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.dataset.theme=dark?'dark':'light';
  $('openViewer').href=url.href;$('load').disabled=false;
  $('load').onclick=()=>{
    const child=new URL(url);child.searchParams.set('embed','1');child.searchParams.set('embed_theme',dark?'dark':'light');
    const frame=document.createElement('iframe');frame.title=$('modelName').textContent;frame.allow='fullscreen';frame.referrerPolicy='strict-origin-when-cross-origin';
    const showError=message=>{const error=document.createElement('p');error.id='error';error.setAttribute('role','alert');error.textContent=message;$('embedStage').replaceChildren(error);};
    frame.src=child.href;frame.onerror=()=>showError(words.unavailable);
    frame.onload=()=>{
      const doc=frame.contentDocument;
      if(!doc?.querySelector('.workspace')){showError(words.unavailable);return;}
      const check=()=>{if(doc.documentElement.dataset.embedError){observer.disconnect();showError(words.error);}};
      const observer=new MutationObserver(check);observer.observe(doc.documentElement,{attributes:true,attributeFilter:['data-embed-error']});check();
    };
    $('embedStage').replaceChildren(frame);
  };
} catch {
  $('error').textContent=words.error;$('error').hidden=false;$('load').hidden=true;
}
