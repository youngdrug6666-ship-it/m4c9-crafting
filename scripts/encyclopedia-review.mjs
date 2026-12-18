import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
const spellReviews=JSON.parse(readFileSync(new URL('./encyclopedia-spell-review.json',import.meta.url),'utf8'));
export function spellReviewHash(effects){
 return createHash('sha256').update(JSON.stringify(effects)).digest('hex');
}
// Audit only. A shared item description is a single review task, even across variants.
const register=new Map();
function group(prefix,category,rows){
 for(const [suffix,reason] of Object.entries(rows)){
  const id=prefix+suffix;
  if(register.has(id))throw Error('Repeated review key: '+id);
  register.set(id,{category,reason});
 }
}
const one='hamund-v1-item-',two='hamund-v2-item-',three='hamund-v3-item-';
group(one,'source',{
 'lycanthropy-cloud-held':'Согласовать момент смены мировоззрения и применение к негуманоидам.',
 'desert-tyrant-amulet':'Условие отмены восстановления тела неоднозначно в переводе.',
 'divine-justice-held':'Неясная формулировка СЛ ауры.',
 'polluted-breath-potion':'Нет длительности эффекта.',
 'detect-thoughts':'Не указана СЛ зелья.',
 rage:'Нет длительности зелья.',
 'celestial-crown-held':'Нет порядка восстановления зарядов.',
 'petrifying-dagger':'Неясно ограничение на допустимую цель.',
 'siege-potion':'Нет длительности зелья.',
 'defiled-soul-stone-held':'Не задано действие активации ловушки.',
 'distorted-time-cloak-androsphinx':'Проверить ограничение на семь целей по английскому оригиналу.',
 'sensory-potion':'Нет длительности зелья.',
 'basilisk-gaze-poison':'Не уточнён срок эффекта.'
});
group(one,'source',{
 'mystery-lenses':'Установить исходное название «Подглядывания».',
 'horror-skull-held':'В русской карточке нет СЛ заклинания. Сверить с английским описанием черепа.'
});
group(two,'source',{
 'forest-amulet':'Не заданы дальность чувств дерева и особые виды восприятия.',
 'soul-destroyer-dagger-barghest-fangs':'Не указан тип дополнительного урона. Единая неопределённость для всех разновидностей.',
 'swarm-charms':'Не уточнён перенос уже повышенного Интеллекта в цепочке.',
 'healer-bane-poison':'Не задан срок состояния отравления.'
});
group('reference-hamund-v2-','source',{
 'shadow-hunter-bow':'Отсутствуют редкость и сведения о настройке.',
 'endless-fear-curse':'Сверить с оригиналом условие непрерывной видимости в течение 24 часов.'
});
group(three,'source',{
 'crown-of-draconic-dominion':'Разные сроки иммунитета — 1 час и 24 часа.',
 'dragon-influence-quill':'Выбор целей массового внушения из руны.',
 'demonic-tongue-staff':'Оригинал не задаёт восстановление зарядов и СЛ демонического разложения.',
 'natures-wrath':'Нет СЛ дополнительных спасбросков.',
 'dark-reach-helm':'Нет СЛ дополнительных спасбросков.'
});
group(three+'artifact-','source',{
 'grazzt-heart':'Не указана характеристика спасброска развращающего очарования.'
});
group('','source',{
 'kibbles-enchanting-0ac0939fc5ed':'Сочетание бонусов +5 и +10.',
 'kibbles-psionics-4c373be98b4d':'В таблице английского сокращённого издания приведён рецепт без эффекта и настройки. Полное издание не проверено.',
 broodslinger:'Не задан порядок соответствия болезней граням к6. Правила отравления уточнены исправлениями PHB 2014.'
});
export function descriptionReviewQueue(rows,descriptions){
 const groups=new Map();
 const details=new Map(descriptions.map(d=>[d.itemId,d]));
 for(const row of rows){
  if(row.section!=='items'||row.descriptionReview!=='partial')continue;
  const id=row.descriptionId;
  const source=details.get(id)?.references?.[0];
  const task=groups.get(id)??{id,source,...(register.get(id)??{category:'unclassified',reason:'Требуется разбор'}),cards:[]};
  task.cards.push({source:row.source,id:row.id,name:row.name});
  groups.set(id,task);
 }
 return [...groups.values()].sort((a,b)=>b.cards.length-a.cards.length);
}

/** Quoted names are evidence for inspection only. An effect may be inline,
 * a counterspell, a similarly named ability, or an explicit exception. */
export function spellMentionReview(rows,descriptions,spells,reviews=spellReviews){
 const normalize=value=>value.trim().toLowerCase().replaceAll('ё','е').replace(/\s+/gu,' ');
 const names=new Map();
 for(const [id,spell] of Object.entries(spells)){
  const name=normalize(spell.name);
  if(!names.has(name))names.set(name,[]);
  names.get(name).push(id);
 }
 const byDescription=new Map();
 for(const row of rows){
  if(row.section!=='items'||!row.descriptionId)continue;
  if(!byDescription.has(row.descriptionId))byDescription.set(row.descriptionId,[]);
  byDescription.get(row.descriptionId).push({source:row.source,id:row.id});
 }
 const candidates=[],reviewed=[];
 for(const d of descriptions){
  const cards=byDescription.get(d.itemId);
  if(!cards)continue;
  const linked=new Set((d.spells??[]).map(s=>normalize(s.name)));
  const mentions=new Map();
  for(const [index,line] of d.effects.entries()){
   for(const hit of line.matchAll(/«([^«»]+)»/gu)){
    const name=normalize(hit[1]);
    if(linked.has(name)||!names.has(name))continue;
    if(!mentions.has(name))mentions.set(name,{name:hit[1],spellIds:names.get(name),effectIndexes:[]});
    const indexes=mentions.get(name).effectIndexes;
    if(!indexes.includes(index))indexes.push(index);
   }
  }
  if(!mentions.size)continue;
  const decision=reviews[d.itemId];
  const rules=decision?.hash===spellReviewHash(d.effects)?decision.rules:{};
  const pending=[],resolved=[];
  for(const mention of mentions.values()){
   const disposition=mention.spellIds.length===1?rules[mention.spellIds[0]]:undefined;
   if(['inline','immunity','interaction','remedy'].includes(disposition))resolved.push({...mention,disposition});
   else pending.push(mention);
  }
  if(pending.length)candidates.push({id:d.itemId,cards,mentions:pending});
  if(resolved.length)reviewed.push({id:d.itemId,cards,mentions:resolved});
 }
 return {status:'candidates-only',scope:'Exact quoted spell names without linked rules. Verify inline explanations and item exceptions manually.',candidates,reviewed};
}
