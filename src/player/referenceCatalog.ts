import {loadUnifiedCatalog} from './catalog';
export {playerSourceName, type PlayerRecord} from './catalog';
// Only UI readers share a snapshot. Mutations and exports always read their own stores.
let snapshot:ReturnType<typeof loadUnifiedCatalog>|undefined;
export function invalidateReference(){snapshot=undefined}
export function loadUnifiedCatalogForView(){
 if(!snapshot){
  const next=loadUnifiedCatalog();
  snapshot=next;
  const clear=()=>{if(snapshot===next)invalidateReference()};
  void next.then(result=>{if(result.errors.length)clear()},clear);
 }
 return snapshot;
}
if(typeof window!=='undefined'){
 window.addEventListener('pageshow',e=>{if(e.persisted)invalidateReference()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)invalidateReference()});
}
