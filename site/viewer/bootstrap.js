import {ensureWorkspaceEntry} from './workspace-entry.mjs';
ensureWorkspaceEntry(import.meta.url);
import {setupMachineNavigation} from './machines.js?v=eb44b698abc0df13c612';
import {machineAssetsAvailable,showMissingAssets} from './asset-availability.js?v=6d64d674ac3707a0c258';
import {siboorMachine} from './siboor-catalog.mjs?v=b28ceb3899c1dd3d9c02';
export async function mount(scope){
 const {id:machine,size}=siboorMachine();
 document.querySelector('h1').textContent='Trident / '+size;
 setupMachineNavigation(machine);
 if(await machineAssetsAvailable(machine))await (await import('./app.js?v=adf4f40fc3d8d01ef0f3')).mount(scope);
 else await showMissingAssets();
}
