import {kMeals} from '../player/kibblesMeals';
import {helianaDishes,helianaDishKey} from '../rulesets/helianaCooking';
import {dishLabels,ingredientLabels} from '../data/helianaCookingLabels';
import rules from './harvestRules.json';
import {searchTextMatches,normalizeSearch,rankText} from './search';
import {sourceName} from '../data/catalog';
export function searchReferenceEntries(query:string){
 if(!normalizeSearch(query))return [];
 const dishes=helianaDishes.flatMap(dish=>searchTextMatches([dish.name,dishLabels[dish.name],...dish.slots.map(slot=>ingredientLabels[slot])].join(' '),query)?[
  {id:helianaDishKey(dish),alias:dish.name,group:'dishes' as const,name:dishLabels[dish.name]??dish.name,url:'/cooking?dish='+encodeURIComponent(helianaDishKey(dish))},
 ]:[]);
 const matches=rules.flatMap(rule=>searchTextMatches([sourceName(rule.bookId),rule.summary,...rule.checks,...rule.tools,...rule.restrictions,rule.durationSummary,...(rule.tableValues??[])].join(' '),query)?[
  {id:rule.id,group:'rules' as const,name:'Разделка · '+sourceName(rule.bookId),url:'/rules?source='+encodeURIComponent(rule.bookId)},
 ]:[]);
 const helianaSource='heliana-en-v2';
 const helianaName=sourceName(helianaSource);
 if(searchTextMatches(helianaName+' Heliana разделка добыча оценка помощники накопительная сложность',query)){
  matches.push({id:'heliana-harvest',group:'rules',name:'Разделка · '+helianaName,url:'/rules?source='+helianaSource});
 }
 const kibblesName=sourceName('kibbles-ru');
 if(searchTextMatches(kibblesName+' Kibbles разделка добыча сбор реагентов охота шкура панцирь чешуя',query)){
  matches.push({id:'kibbles-harvest',group:'rules',name:'Добыча · '+kibblesName,url:'/rules?source=kibbles-ru'});
 }
 const k=kMeals.filter(d=>searchTextMatches(d.name+' '+d.en,query)).map(d=>({id:d.id,name:d.name,alias:d.en,group:'dishes' as const,url:'/cooking?kmeal='+d.id}));
 return [...[...k,...dishes].sort((a,b)=>rankText(query,a.name,a.alias)-rankText(query,b.name,b.alias)),...matches];
}
