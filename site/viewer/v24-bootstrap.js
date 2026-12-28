import {ensureWorkspaceEntry} from './workspace-entry.mjs';
ensureWorkspaceEntry(import.meta.url);
import {setupMachineNavigation} from './machines.js?v=52194532becddcb79e8a';
import {machineAssetsAvailable,showMissingAssets} from './asset-availability.js?v=6d64d674ac3707a0c258';
export async function mount(scope){
 if(await machineAssetsAvailable('siboor_v24_350'))await (await import('./v24-app.js?v=ecbd9637868dc29cb46d')).mount(scope);
 else{setupMachineNavigation('siboor_v24_350');await showMissingAssets()}
}
