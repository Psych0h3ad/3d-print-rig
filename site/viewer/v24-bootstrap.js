import {ensureWorkspaceEntry} from './workspace-entry.mjs';
ensureWorkspaceEntry(import.meta.url);
import {setupMachineNavigation} from './machines.js?v=eb44b698abc0df13c612';
import {machineAssetsAvailable,showMissingAssets} from './asset-availability.js?v=6d64d674ac3707a0c258';
export async function mount(scope){
 if(await machineAssetsAvailable('siboor_v24_350'))await (await import('./v24-app.js?v=32e3e7f1d064d3f6bd93')).mount(scope);
 else{setupMachineNavigation('siboor_v24_350');await showMissingAssets()}
}
