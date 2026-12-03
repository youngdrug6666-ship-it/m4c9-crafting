import './style.css';
import {installPrivateRuntime,readPrivateRuntime,savePrivateRuntime,validatePrivateRuntime} from './privateRuntime/tables';
const root=document.getElementById('root')!;
function onboarding(error?:unknown){
 root.replaceChildren();const main=document.createElement('main');main.className='page';
 const title=document.createElement('h1');title.textContent='M4C9 Crafting · 204';
 const p=document.createElement('p');p.textContent='Подключите единую личную библиотеку. Она останется в этом браузере и будет открываться автоматически. Файл не отправляется на сервер.';
 const field=document.createElement('input');field.type='file';field.accept='.json';field.setAttribute('aria-label','Полная личная библиотека');
 const status=document.createElement('p');status.setAttribute('role','status');status.textContent=error?String(error):'Выберите полный приватный пакет библиотеки версии 204 или полную резервную копию опубликованной версии.';
 const section=document.createElement('section');section.className='panel';section.append(p,field,status);main.append(title,section);root.append(main);
 field.onchange=async()=>{const file=field.files?.[0];if(!file)return;field.disabled=true;status.textContent='Проверяем и сохраняем личную библиотеку…';
  try{const raw=JSON.parse(await file.text());const runtime=await validatePrivateRuntime(raw.privateRuntime);installPrivateRuntime(runtime);
   const {parseSession,restoreSession}=await import('./private/sessionBackup');
   await restoreSession(parseSession(JSON.stringify(raw)));await savePrivateRuntime(runtime);location.reload();
  }catch(e){status.textContent=String(e);field.disabled=false;}
 };
}
async function boot(){try{const stored=await readPrivateRuntime();if(stored){installPrivateRuntime(await validatePrivateRuntime(stored));await import('./appMain');}else onboarding();}catch(e){onboarding(e);}}
void boot();
