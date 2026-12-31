import {inExample} from './player/exampleMode';

import {installPublicRuntime,installPrivateRuntime,readPrivateRuntime,validatePrivateRuntime,pendingPrivateImport,finishPrivateImport} from './privateRuntime/tables';
export async function initialize(){
 installPublicRuntime();let warning='';
 if(inExample)return warning;
 try{const stored=await readPrivateRuntime();if(stored)installPrivateRuntime(await validatePrivateRuntime(stored));}
 catch{warning='Личную библиотеку не удалось прочитать. Общедоступный каталог работает; сохранённые данные не удалены. Проверьте резервную копию в личной библиотеке.';}
 try{const pending=await pendingPrivateImport();if(pending){const {parseSession,restoreSession}=await import('./private/sessionBackup');await restoreSession(parseSession(pending));await finishPrivateImport();}}
 catch(error){warning='Личная копия не восстановлена: '+String(error)+'. Существующие данные не удалены; повторите импорт в личной библиотеке.';}
 if(location.hostname==='127.0.0.1'&&location.port==='4173'){
   const {prepareLocalSession}=await import('./private/sessionBackup');
   await prepareLocalSession();
 }
 return warning;
}
