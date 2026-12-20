import {ensureWorkspaceEntry} from './workspace-entry.mjs';
ensureWorkspaceEntry(import.meta.url);
import {setupMachineNavigation} from './machines.js?v=eb44b698abc0df13c612';
import {machineAssetsAvailable,showMissingAssets} from './asset-availability.js?v=a7871d92615a13cf8a2e';
export async function mount(scope){
 if(await machineAssetsAvailable('siboor_v24_350'))await (await import('./v24-app.js?v=31000d75421615e2e595')).mount(scope);
 else{setupMachineNavigation('siboor_v24_350');await showMissingAssets()}
}
