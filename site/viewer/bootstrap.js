import {ensureWorkspaceEntry} from './workspace-entry.mjs';
ensureWorkspaceEntry(import.meta.url);
import {setupMachineNavigation} from './machines.js?v=eb44b698abc0df13c612';
import {machineAssetsAvailable,showMissingAssets} from './asset-availability.js?v=a7871d92615a13cf8a2e';
import {siboorMachine} from './siboor-catalog.mjs?v=0732f834c93a31baaf6b';
export async function mount(scope){
 const {id:machine,size}=siboorMachine();
 document.querySelector('h1').textContent='Trident / '+size;
 setupMachineNavigation(machine);
 if(await machineAssetsAvailable(machine))await (await import('./app.js?v=272f7b98954914387d88')).mount(scope);
 else await showMissingAssets();
}
