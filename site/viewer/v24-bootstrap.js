import {ensureWorkspaceEntry} from './workspace-entry.mjs';
ensureWorkspaceEntry(import.meta.url);
import {setupMachineNavigation} from './machines.js?v=eb44b698abc0df13c612';
import {machineAssetsAvailable,showMissingAssets} from './asset-availability.js?v=32edfcd60182ec006c72';
export async function mount(scope){
 if(await machineAssetsAvailable('siboor_v24_350'))await (await import('./v24-app.js?v=8d5fc91c870240c45a85')).mount(scope);
 else{setupMachineNavigation('siboor_v24_350');await showMissingAssets()}
}
