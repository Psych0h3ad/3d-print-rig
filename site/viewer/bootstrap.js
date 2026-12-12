import {ensureWorkspaceEntry} from './workspace-entry.mjs';
ensureWorkspaceEntry(import.meta.url);
import {setupMachineNavigation} from './machines.js?v=def15e6e5867393ab8db';
import {machineAssetsAvailable,showMissingAssets} from './asset-availability.js?v=cb43e10b92b59eca4c35';
import {siboorMachine} from './siboor-catalog.mjs?v=b8a57bd15ebe9fbd8cdc';
export async function mount(scope){
 const {id:machine,size}=siboorMachine();
 document.querySelector('h1').textContent='Trident / '+size;
 setupMachineNavigation(machine);
 if(await machineAssetsAvailable(machine))await (await import('./app.js?v=72e60c0d50ca4b6071e6')).mount(scope);
 else await showMissingAssets();
}
