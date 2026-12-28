import {ensureWorkspaceEntry} from './workspace-entry.mjs';
ensureWorkspaceEntry(import.meta.url);
import {setupMachineNavigation} from './machines.js?v=52194532becddcb79e8a';
import {machineAssetsAvailable,showMissingAssets} from './asset-availability.js?v=6d64d674ac3707a0c258';
import {siboorMachine} from './siboor-catalog.mjs?v=b28ceb3899c1dd3d9c02';
export async function mount(scope){
 const {id:machine,size}=siboorMachine();
 document.querySelector('h1').textContent='Trident / '+size;
 setupMachineNavigation(machine);
 if(await machineAssetsAvailable(machine))await (await import('./app.js?v=d789c6fdb29d1abaa7bf')).mount(scope);
 else await showMissingAssets();
}
