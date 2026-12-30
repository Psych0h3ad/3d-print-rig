import {ensureWorkspaceEntry} from './workspace-entry.mjs';
ensureWorkspaceEntry(import.meta.url);
import {setupMachineNavigation} from './machines.js?v=52194532becddcb79e8a';
import {machineAssetsAvailable,showMissingAssets} from './asset-availability.js?v=f2883a19264bd47b4c1e';
import {siboorMachine} from './siboor-catalog.mjs?v=a856353023dd785e6de5';
export async function mount(scope){
 const {id:machine,size}=siboorMachine();
 document.querySelector('h1').textContent='Trident / '+size;
 setupMachineNavigation(machine);
 if(await machineAssetsAvailable(machine))await (await import('./app.js?v=0db4e98c4e3b78d2146c')).mount(scope);
 else await showMissingAssets();
}
