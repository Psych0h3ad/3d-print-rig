import {ensureWorkspaceEntry} from './workspace-entry.mjs';
ensureWorkspaceEntry(import.meta.url);
import {setupMachineNavigation} from './machines.js?v=52194532becddcb79e8a';
import {machineAssetsAvailable,showMissingAssets} from './asset-availability.js?v=794ff9dc0893705d8dce';
import {siboorMachine} from './siboor-catalog.mjs?v=1dcd3b3b8424b9192b41';
export async function mount(scope){
 const {id:machine,size}=siboorMachine();
 document.querySelector('h1').textContent='Trident / '+size;
 setupMachineNavigation(machine);
 if(await machineAssetsAvailable(machine))await (await import('./app.js?v=f03c428cb7e0745bd580')).mount(scope);
 else await showMissingAssets();
}
