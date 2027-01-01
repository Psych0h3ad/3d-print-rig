import {ensureWorkspaceEntry} from './workspace-entry.mjs';
ensureWorkspaceEntry(import.meta.url);
import {setupMachineNavigation} from './machines.js?v=52194532becddcb79e8a';
import {machineAssetsAvailable,showMissingAssets} from './asset-availability.js?v=ed4868d723458631f07d';
export async function mount(scope){
 if(await machineAssetsAvailable('siboor_v24_350'))await (await import('./v24-app.js?v=12081bedaaebf83be1d1')).mount(scope);
 else{setupMachineNavigation('siboor_v24_350');await showMissingAssets()}
}
