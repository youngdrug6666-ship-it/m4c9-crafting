import {useSyncExternalStore} from 'react';
import {tools,balance,type Tool} from './trades';
export const abilities=['Сила','Ловкость','Телосложение','Интеллект','Мудрость','Харизма'] as const;
export type Ability=typeof abilities[number];
export const skills=['Акробатика','Атлетика','Восприятие','Выживание','Выступление','Запугивание','История','Ловкость рук','Магия','Медицина','Обман','Природа','Проницательность','Расследование','Религия','Скрытность','Убеждение','Уход за животными'];
export const levels=['Базовые знания','Известен','Не изучен','Нужен наставник','Выдаёт мастер'];
export type Settings={enabled:boolean;known:Tool[];starters?:string[]};
export type Artisan=Settings&{id:string;name:string;level?:number;pb?:number;mods:Partial<Record<Ability,number>>;skills:string[];expert:string[];held:Tool[];magic:boolean;background:string;notes:string;knowledge:boolean;recipes:Record<string,string>;wishes:string[];planned?:Record<string,string>;xge:boolean};
export type Directory={version:1;active:string;profiles:Artisan[]};
const storageKey='m4c9:artisans:1';
const legacy='m4c9:craft-preferences:1';
export const blank=(id='',name='Быстрый выбор'):Artisan=>({id,name,mods:{},skills:[],expert:[],held:[],magic:false,notes:'',background:'',knowledge:false,recipes:{},wishes:[],known:[],enabled:false,xge:false});
function list(value:unknown){
 if(!Array.isArray(value)||!value.every(s=>typeof s==='string'&&s.length<=512))throw Error('Неверный список в профиле');
 return [...new Set<string>(value)];
}
const isTool=(k:string):k is Tool=>Object.hasOwn(tools,k);
function integer(v:unknown,lo:number,hi:number){
 if(v===undefined)return;
 if(typeof v!=='number'||!Number.isInteger(v)||v<lo||v>hi)throw Error('Число в профиле вне допустимого диапазона');
 return v
}
function validate(p:Artisan):Artisan{
 if(!p||typeof p.id!=='string'||typeof p.name!=='string'||!p.id||p.id.length>120||p.name.length>100||typeof p.notes!=='string'||typeof p.background!=='string'||!p.mods||!p.recipes||Array.isArray(p.recipes))throw Error('Повреждён профиль');
 const known=list(p.known).filter(isTool), trained=list(p.skills).filter(x=>skills.includes(x));
 const planned=Object.fromEntries(Object.entries(p.planned??{}).filter(([id,v])=>id.length<=512&&typeof v==='string'&&v.length<=2048));
 const recipes=Object.fromEntries(Object.entries(p.recipes).filter(([id,v])=>id.length<=512&&levels.includes(v)));
 return {id:p.id,name:p.name,level:integer(p.level,1,20),pb:integer(p.pb,1,12),mods:Object.fromEntries(abilities.flatMap(k=>p.mods[k]===undefined?[]:[[k,integer(p.mods[k],-5,10)]])),skills:trained,known,held:list(p.held).filter(isTool),expert:list(p.expert).filter(k=>trained.includes(k)||isTool(k)&&known.includes(k)),magic:p.magic===true,background:p.background,notes:p.notes,enabled:p.enabled===true,xge:p.xge===true,knowledge:p.knowledge===true,recipes,planned,wishes:list(p.wishes),starters:list(p.starters??[]).slice(0,balance.starters)}
}
export function parseDirectory(text:string):Directory{
 const d=JSON.parse(text);
 if(d?.version!==1||!Array.isArray(d.profiles)||!d.profiles.length)throw Error('Ожидается экспорт ремесленников 3.2');
 const profiles:Artisan[]=d.profiles.map(validate);
 if(new Set(profiles.map(p=>p.id)).size!==profiles.length||!profiles.some(p=>p.id===d.active))throw Error('Повтор или отсутствие профиля');
 return {version:1,profiles,active:d.active}
}
function load():Directory{
 const first=blank('quick')
 if(typeof localStorage!=='undefined'){
  const raw=localStorage.getItem(storageKey);
  if(raw)return parseDirectory(raw);
  const old=JSON.parse(localStorage.getItem(legacy)??'null');
  if(Array.isArray(old?.known)){first.known=list(old.known).filter(isTool);first.starters=list(old.starters??[]).slice(0,balance.starters);first.enabled=old.enabled===true}
 }
 return {version:1,active:first.id,profiles:[first]}
}
let directory:Directory,warning=false,locked=false;
try{directory=load()}catch{directory={version:1,active:'quick',profiles:[blank('quick')]};warning=locked=true}
const listeners=new Set<()=>void>();
const subscribe=(fn:()=>void)=>{listeners.add(fn);return ()=>{listeners.delete(fn)}};
const snapshot=()=>directory;
export const readSettings=()=>directory.profiles.find(p=>p.id===directory.active)!;
function save(d:Directory){
 directory=d;
 try{if(!locked)localStorage.setItem(storageKey,JSON.stringify(d));warning=locked}catch{warning=true}
 listeners.forEach(fn=>fn());
}
export function change(next:Settings){
 const p=readSettings();
 if('id' in next&&next.id!==p.id)return;
 const merged={...p,...next};
 merged.expert=merged.expert.filter(x=>merged.skills.includes(x)||isTool(x)&&merged.known.includes(x));
 save({...directory,profiles:directory.profiles.map(item=>item.id===p.id?merged:item)})
}
export function useTrades(){
 const book=useSyncExternalStore(subscribe,snapshot,snapshot);
 const patch=(part:Partial<Artisan>)=>change({...readSettings(),...part});
 function select(id:string){if(book.profiles.some(p=>p.id===id))save({...book,active:id})}
 function add(profiles:Artisan[]=[blank('','Новый ремесленник')]){
  const copies=profiles.map(p=>({...p,id:crypto.randomUUID()}));
  if(copies.length)save({...book,active:copies[0].id,profiles:[...book.profiles,...copies]})
 }
 return {book,prefs:readSettings(),patch,warning,change,select,add}
}
export const proficiency=(p:Artisan)=>p.pb??(p.level?2+Math.floor((p.level-1)/4):undefined);
export type Advantage='normal'|'advantage'|'disadvantage';
export function chance(dc:number,bonus:number,mode:Advantage='normal'){
 const p=Math.min(1,Math.max(0,(21-Math.ceil(dc-bonus))/20));
 return Math.round(10000*(mode==='advantage'?1-(1-p)**2:mode==='disadvantage'?p**2:p))/100;
}
export function checkBonus(p:Artisan,ability:Ability,skill?:string,tool?:Tool){
 const choices=[...(skill&&p.skills.includes(skill)?[skill]:[]),...(tool&&p.known.includes(tool)&&p.held.includes(tool)?[tool]:[])];
 const multiplier=choices.some(k=>p.expert.includes(k))?2:choices.length?1:0;
 const mod=p.mods[ability],pb=proficiency(p);
 return {multiplier,dual:choices.length===2,bonus:mod===undefined||multiplier&&!pb?undefined:mod+multiplier*(pb??0)}
}
export function rollD20(bonus:number,mode:Advantage='normal',random=Math.random){
 const die=()=>1+Math.floor(random()*20);
 const a=die(),b=mode==='normal'?a:die();
 return {dice:mode==='normal'?[a]:[a,b],total:(mode==='advantage'?Math.max(a,b):Math.min(a,b))+bonus}
}

// Empty preferences keep the free reference view. Unconfirmed access is never a hard game restriction.
export function craftReadiness(p:Artisan,stock:string,knownLevel:string,tool:Tool|undefined,magic:boolean,blocked:boolean,missing:number|undefined){
 if(blocked)return 'Рецепт временно заблокирован';
 if(stock==='Возможна замена')return stock;
 if(stock==='Особые условия'||p.knowledge&&knownLevel==='Выдаёт мастер')return 'Требуется решение мастера';
 if(stock!=='Можно создать')return missing===1?'Не хватает одного компонента':stock;
 if(tool&&p.known.length&&!p.known.includes(tool))return 'Не хватает владения';
 if(p.knowledge&&!['Базовые знания','Известен'].includes(knownLevel))return 'Проверить знание';
 if(tool&&p.known.includes(tool)&&!p.held.includes(tool))return 'Проверить наличие набора';
 if(magic&&!p.magic)return 'Проверить доступ к магии';
 return stock;
}
export function checkMode(advantage:boolean,disadvantage:boolean):Advantage{
 return advantage===disadvantage?'normal':advantage?'advantage':'disadvantage';
}
