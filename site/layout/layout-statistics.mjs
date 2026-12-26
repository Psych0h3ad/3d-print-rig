import {startHomeAnalytics} from '../home/usage.mjs?v=4a22e02d39a61d599a53';
import {setupHomeConsent} from '../home/consent.mjs?v=588137acfda3572a9d87';
import {homeMessages} from '../home/locale-data.mjs?v=a524e1d1dbefa56f0cb1';

// Layout uses its own language picker and places preferences in Output.
export function setupLayoutStatistics({window,document}){
  const container=document.querySelector('#layout-nav-output');
  if(!container)return null;
  const analytics=startHomeAnalytics({window,document});
  return setupHomeConsent({window,document,container,analytics,copy:()=>homeMessages[document.documentElement.lang]??homeMessages.en});
}
