import {inExample} from './player/exampleMode';
import './style.css';
import {installPublicRuntime,installPrivateRuntime,readPrivateRuntime,validatePrivateRuntime,pendingPrivateImport,finishPrivateImport} from './privateRuntime/tables';
async function boot(){
 installPublicRuntime();let warning='';
 if(inExample){await import('./appMain');return}
 try{const stored=await readPrivateRuntime();if(stored)installPrivateRuntime(await validatePrivateRuntime(stored));}
 catch{warning='Личную библиотеку не удалось прочитать. Общедоступный каталог работает; сохранённые данные не удалены. Проверьте резервную копию в личной библиотеке.';}
 try{const pending=await pendingPrivateImport();if(pending){const {parseSession,restoreSession}=await import('./private/sessionBackup');await restoreSession(parseSession(pending));await finishPrivateImport();}}
 catch(error){warning='Личная копия не восстановлена: '+String(error)+'. Существующие данные не удалены; повторите импорт в личной библиотеке.';}
 await import('./appMain');
 if(warning){const notice=document.createElement('p');notice.className='error-banner';notice.setAttribute('role','alert');notice.textContent=warning;document.body.prepend(notice);}
}
void boot();
