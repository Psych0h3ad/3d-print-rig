import {ensureWorkspaceEntry} from './workspace-entry.mjs';
ensureWorkspaceEntry(import.meta.url);
import {setupMachineNavigation} from './machines.js?v=52194532becddcb79e8a';
import {machineAssetsAvailable,showMissingAssets} from './asset-availability.js?v=142d7aa23bbf796c0b28';
import {siboorMachine} from './siboor-catalog.mjs?v=1c84e7fd69a16c5dd4df';
export async function mount(scope){
 const {id:machine,size}=siboorMachine();
 document.querySelector('h1').textContent='Trident / '+size;
 setupMachineNavigation(machine);
 if(await machineAssetsAvailable(machine))await (await import('./app.js?v=bdac0387bdcbfb8f3d04')).mount(scope);
 else await showMissingAssets();
}
