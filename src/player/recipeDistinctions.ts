import type {PlayerRecord} from './catalog';
import {referenceAmount} from '../encyclopedia/format';
import type {RecipeReferenceVariant} from '../encyclopedia/types';
import {playerText} from './text';

// Explicit source families (page and entry within that page), never titles.
// Only these families yield the same result at a fixed rarity. In particular,
// most dragon products inherit the donor's breath and must remain distinct.
const equivalent = new Set([
  '155-1','157-1','159-2','160-5','161-1','161-3','162-3','162-9','164-2','166-4',
  '168-4','169-2','169-7','172-6','174-3','174-4','174-5','175-4','175-7',
  '176-1','178-2','180-7',
].map(key=>'hamund-v1-craft-source-'+key));
equivalent.add('hamund-v2-family-superior-healing');
const healing = new Set([
  'hamund-v3-craft-greater-healing-vampiric-mist',
  'hamund-v3-craft-greater-healing-spirit-troll',
]);
const extraLabels = new Map([
  ['hamund-v1-craft-speak-plants','Вьющаяся зараза'],
  ['hamund-v3-craft-greater-healing-vampiric-mist','Кровавый туман'],
  ['hamund-v3-craft-greater-healing-spirit-troll','Троллеплазма'],
]);

export function recipeMethodLabel(row:PlayerRecord):string {
  const hint = extraLabels.get(row.id) ?? row.recipeVariant;
  if (!hint) return '';
  // In the book the age and colour can also be prefixed by the organ's name.
  const text = hint.trim().replace(/^.+ · (?=(?:Молодой|Взрослый|Древний|Вирмлинг) · )/u,'')
    .replace(/^Чешуя Полудракона · происхождение: /u,'Происхождение · ');
  const match = /^(Молодой|Взрослый|Древний|Вирмлинг) · (.+) дракон$/u.exec(text);
  if (!match) return text;
  return match[1]==='Вирмлинг' ? match[2]+' вирмлинг' : match[1]+' '+match[2].toLocaleLowerCase('ru')+' дракон';
}

function family(row:PlayerRecord) {
  return healing.has(row.id)?'hamund-v3-greater-healing':row.familyId;
}
// Hamund I pp. 158–160, 171 and 175. For these six products only the
// breath damage type matters at a given rarity. The Dragon Stone also
// changes area, DC and dice. Dragon's Favour uses the secondary breath.
const dragonResults = new Map([
  ['158-4','tooth'],['158-6','horn'],['159-1','tooth'],['160-7','blood'],
  ['171-6','bone'],['175-2','wing'],
].map(([key,part])=>['hamund-v1-craft-source-'+key,part]));
const breath = new Map([
  ['white','холод'],['silver','холод'],['red','огонь'],['gold','огонь'],['brass','огонь'],
  ['blue','электричество'],['bronze','электричество'],['black','кислота'],['copper','кислота'],['green','яд'],
]);
export function recipeResultLabel(row:PlayerRecord) {
  if(row.familyId==='hamund-v1-craft-source-164-3')
    return row.recipeVariant?.split(' · ')[1];
  const part=dragonResults.get(row.familyId??'');
  if(!part || row.ingredients?.length!==1)return;
  const match=/^hamund-v1-(young|adult|ancient)-([a-z]+)-dragon-([a-z]+)$/.exec(row.ingredients[0].id);
  if(match?.[3]===part)return breath.get(match[2]);
}
function methodKey(row:PlayerRecord) {
  const id=family(row);
  if(!id || row.blocked || row.section!=='recipes'|| !row.rarity || !row.ingredients?.length) return;
  const result=recipeResultLabel(row);
  if (!equivalent.has(id) && !healing.has(row.id) && !result) return;
  if (id==='hamund-v1-craft-source-164-3' && !row.recipeRequirement)return;
  return [row.source,id,row.name,row.rarity,result,row.recipeRequirement,JSON.stringify(row.facts)].join('\0');
}

const methodCounts = new WeakMap<PlayerRecord,number>();
export function recipeMethodCount(row:PlayerRecord) {return methodCounts.get(row)??1;}

export function recipeCardTitle(row:PlayerRecord) {
  if (row.section!=='recipes')return row.displayName??row.name;
  const result=recipeResultLabel(row);
  if (result)return row.name+' · '+result;
  return recipeMethodCount(row)>1 ? row.name : row.displayName??row.name;
}

export function distinguishRecipes(records:readonly PlayerRecord[]) {
  const methods=new Map<string,PlayerRecord[]>();
  const familyGroups=new Map<string,PlayerRecord[]>();
  for (const row of records) {
    if (row.section!=='recipes'|| !family(row)) continue;
    const key=methodKey(row);
    if(key) {
      const group=methods.get(key)??[];
      group.push(row);
      methods.set(key,group);
    }
    const groupKey=[row.source,family(row),row.rarity].join('\0');
    const group=familyGroups.get(groupKey)??[];
    group.push(row);
    familyGroups.set(groupKey,group);
  }
  for(const rows of methods.values())for(const row of rows)methodCounts.set(row,rows.length);
  for(const rows of familyGroups.values()) {
    if(rows.length<2)continue;
    for(const row of rows) {
      const hint=recipeMethodLabel(row);
      if(!hint) continue;
      const title=row.name;
      if(!title.toLocaleLowerCase('ru').includes(hint.toLocaleLowerCase('ru')))
        Object.defineProperty(row,'displayName',{value:title+' · '+hint,configurable:true});
    }
  }
}

// Run after ranking, stock and material filters. Keep the winning row and its
// action unchanged. Every method remains addressable in the full catalogue.
export function collapseRecipeMethods(rows:readonly PlayerRecord[]):PlayerRecord[] {
  const seen=new Set<string>();
  return rows.filter(row=>{
    const key=methodKey(row);
    if(!key)return true;
    if(seen.has(key))return false;
    seen.add(key);
    return true;
  });
}

export function relatedRecipeMethods(record:PlayerRecord,records:readonly PlayerRecord[]) {
  const id=family(record);
  if(!id||record.section!=='recipes')return [];
  const rows=records.filter(other=>other.section==='recipes' && other.source===record.source &&
    family(other)===id && other.rarity===record.rarity);
  const key=methodKey(record);
  // List alternative donors for the same effect before other results.
  return key ? rows.sort((a,b)=>Number(methodKey(b)===key)-Number(methodKey(a)===key)) : rows;
}
const distinguishingRules = new Map([
  ['157-1','Вид голема определяет материал фигурки. КД, хиты, скорость и Внимательность одинаковы.'],
  ['158-4','Тип дополнительного урона зависит от дыхания дракона.'],
  ['158-5','От вида дракона зависят сопротивление и параметры дыхания.'],
  ['158-6','Тип дыхания определяет, какие атаки заклинаниями получат усиление.'],
  ['159-1','Тип дополнительного урона зависит от дыхания дракона.'],
  ['160-7','Тип дыхания определяет сопротивление. Возраст влияет на лечение.'],
  ['164-3','Для простого и боевого оружия требуется разное количество материала.'],
  ['169-5','Вторичное дыхание зависит от вида и возраста дракона.'],
  ['171-6','Дыхание дракона определяет тип дополнительного урона при броске 20.'],
  ['173-1','Выбранный глазной стебель определяет эффект луча.'],
  ['173-2','Выбранный глазной стебель определяет эффект луча.'],
  ['175-2','Тип дыхания дракона определяет сопротивление плаща.'],
]);
export function recipeComparisonReason(row:PlayerRecord) {
  if(row.familyId==='hamund-v2-family-heavy-armor-plus-one')return 'Компонент одинаковый. Вид тяжёлого доспеха определяет свойства основы.';
  if(row.familyId?.startsWith('hamund-v1-craft-source-'))return distinguishingRules.get(row.familyId.slice('hamund-v1-craft-source-'.length));
}

const holds = new Map([
  ['hamund-v1-craft-guardian-armor-held','Доспех связан с родным амулетом щитостража. В запасах нет связи между конкретной кирасой и амулетом. Проверьте пару с мастером.'],
  ['hamund-v1-craft-demonic-bomb-held','Нужен пепел самоуничтожившегося балора. Мастер решает, как применить правило останков демонов в Бездне к этому пеплу.'],
  ['hamund-v1-craft-demilich-censer-held','Кадило отслеживает исходного демилича и его филактерию. Общий запас дыма не сохраняет эту связь. Укажите донора и филактерию мастеру.'],
  ['second-chance','Таблица изготовления считает часы обычными, а описание и находка — необычными. До расчёта мастер выбирает редкость. Готовые часы можно получить при возвращении из Пространства снов.'],
]);
const curse='В заголовке указан чудесный предмет, в описании — свиток. Мастер решает, применять ли правило свитков, которое вдвое сокращает срок и затраты.';
for (const name of ['weakness-curse','solar-wrath-curse'])holds.set('hamund-v2-craft-'+name,curse);

export function recipeBlockReason(record:PlayerRecord,variant?:RecipeReferenceVariant) {
  const held=variant??record.referenceVariants?.find(v=>v.status==='blocked');
  return holds.get(record.id)??held?.blockedReason??record.note??'Автоматическое изготовление этого способа пока недоступно.';
}

const qualifications:Record<string,string>={
  'Кузнец':'инструменты кузнеца',
  'Кожевник':'инструменты кожевника',
  'Алхимик':'инструменты алхимика',
  'Жестянщик':'инструменты жестянщика',
  'Артефактор':'владение Магией и ячейка заклинания',
  'Чудотворец':'владение Религией, ячейка заклинания и служение божеству или покровителю',
};

export function recipeComparisonTerms(row:PlayerRecord) {
  const fact=(label:string)=>row.facts?.find(f=>f.label===label)?.value;
  const profession=fact('Профессия');
  const qualification=profession && qualifications[profession];
  const alternative=profession==='Алхимик'&&row.source==='hamund-v3-ru'?' или класс алхимика':'';
  return [profession,qualification && qualification+alternative,fact('Базовое время изготовления'),fact('Базовые затраты изготовления'),
    row.recipeRequirement && playerText(row.recipeRequirement)].filter(Boolean).join(' · ');
}

export function recipeComparisonParts(row:PlayerRecord) {
  const parts=row.referenceVariants?.[0]?.ingredients??row.ingredients??[];
  return parts.map(part=>{
    const name=part.name===part.id?'Компонент не уточнён':part.name
      .replace(/ · (?:Молодой|Взрослый|Древний|Вирмлинг) · .+ дракон$/u,'')
      .replace(/ [А-ЯЁ][а-яё]+ Дракона$/u,' дракона')
      .replace(/ · происхождение: .+$/u,'');
    return name+' × '+referenceAmount(part.quantity,part.unit);
  }).join(', ');
}
