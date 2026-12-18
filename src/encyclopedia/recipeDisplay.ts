import type {PlayerRecord} from '../player/catalog';

export function ingredientOrigin(row:Pick<PlayerRecord,'source'|'id'|'kind'|'creatureType'|'facts'>){
 if(row.source==='heliana-en-v2'){
  const fact=(label:string)=>row.facts?.find(f=>f.label===label)?.value;
  if(row.id.startsWith('heliana:essence:')){
   const range=fact('Показатель опасности'),dc=fact('Сложность компонента');
   if(range&&dc)return 'ПО '+range+' · '+dc;
  }else if(row.creatureType&&row.kind&&fact('Сложность добычи')){
   return row.kind+' · '+fact('Сложность добычи');
  }
 }
 return 'Условия получения';
}

export function distinctRecipeNote(note:string|undefined,parts:readonly {name?:string;quantity?:unknown;unit?:string}[]){
 if(!note||!parts.length||parts.some(part=>!part.name||!part.unit||typeof part.quantity!=='number'))return note;
 const listed=parts.map(part=>part.name+': '+part.quantity+' '+part.unit).join('; ');
 return note==='Нужные компоненты: '+listed?undefined:note;
}

// A common component prefix is safe to omit only when the remaining labels
// still distinguish every choice and the amounts and rarity are identical.
export function componentVariants(rows:readonly Pick<PlayerRecord,'ingredients'|'name'|'rarity'>[],names:ReadonlyMap<string,string>){
 const first=rows[0],base=first?.ingredients?.[0];
 if(rows.length<2||!base)return;
 const labels:string[]=[];
 let prefix:string|undefined;
 for(const row of rows){
  const part=row.ingredients?.[0];
  if(!part||row.ingredients?.length!==1||row.name!==first.name||row.rarity!==first.rarity||part.quantity!==base.quantity||part.unit!==base.unit)return;
  const name=names.get(part.id)??part.name;
  const index=name.lastIndexOf(' · ');
  if(index<=0||name===part.id)return;
  prefix??=name.slice(0,index);
  const label=name.slice(index+3).trim();
  if(!label||prefix!==name.slice(0,index)||labels.includes(label))return;
  labels.push(label);
 }
 return labels;
}
