import {startHomeAnalytics} from '../home/usage.mjs?v=47feb21aff53742a57f2';
import {setupHomeConsent} from '../home/consent.mjs?v=588137acfda3572a9d87';
import {homeMessages} from '../home/locale-data.mjs?v=be9a47d77a55318f433d';

// Apply exclusions and check existing consent before the first catalog request.
// The Output panel and its consent dialog are mounted when the editor is ready.
export function beginLayoutStatistics({window,document}){
  try{return startHomeAnalytics({window,document});}
  catch{return null;}
}
export function setupLayoutStatistics({window,document,analytics=beginLayoutStatistics({window,document})}){
  const container=document.querySelector('#layout-nav-output');
  if(!container||!analytics)return null;
  return setupHomeConsent({window,document,container,analytics,copy:()=>homeMessages[document.documentElement.lang]??homeMessages.en});
}
