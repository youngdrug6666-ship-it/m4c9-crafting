import {creatureReferences} from './creatureReferences';
import {spellReferences} from './spellReferences';
import publicRuntime from '../publicData/runtime.json';
const linkedRecipes=publicRuntime.tables['src/data/dndsu2014LinkedRecipes.json'] as Record<string,string>;
const officialItems=publicRuntime.tables['src/data/dndsu2014Items.json'] as Record<string,{englishName:string}>;
import data from './itemDescriptions.json';
import type {ItemDescription,FieldState,SourceReference} from './types';
interface DescriptionSourceRow {
 itemId:string;russianName:string;englishName?:string;itemType:string;rarity:string;
 attunement:boolean;attunementUnconfirmed?:boolean;attunementRestrictions?:string;translationAliases?:string[];summary:string;effects:string[];
 breathProfiles?:ItemDescription['breathProfiles'];artifactCounts?:ItemDescription['artifactCounts'];creatureIds?:string[];spellIds?:string[];ruleLinks?:ItemDescription['ruleLinks'];source:string;page?:number;sourceUrl?:string;additionalPages:number[];aliases:string[];
 verificationStatus:ItemDescription['verificationStatus'];
 publicationStatus:ItemDescription['publicationStatus'];variantIds?:string[];baseArmorProfileIds?:string[];baseWeaponProfileIds?:string[];originalSource?:SourceReference;additionalReferences?:SourceReference[];
}
const sourceReferences:Record<string,{bookId:string;edition:string}>={
 "Dungeon Master's Guide (2014)":{bookId:"dmg-2014",edition:"2014"},
 'D&D Basic Rules (2014)':{bookId:'basic-rules-2014',edition:'2014'},
 'Xanathar’s Guide to Everything':{bookId:'xanathar-2017',edition:'2017'},
 'SRD 5.1':{bookId:'srd-5.1',edition:'2014'},
 'Heliana, English v2.01':{bookId:'heliana-en-v2',edition:'v2.01'},
 'Kibbles, Russian translation':{bookId:'kibbles-ru',edition:'ru'},
 'Hamund I, Russian translation':{bookId:'hamund-v1-ru',edition:'v1-ru-1.9'},
 'Hamund II, Russian translation':{bookId:'hamund-v2-ru',edition:'volume-ii-ru-1.1'},
 'Hamund III, Russian translation':{bookId:'hamund-v3-ru',edition:'volume-iii'},
 'Hamund III, English original':{bookId:'hamund-v3-en',edition:'1.0'},
};
export const descriptionSourceName=(bookId:string)=>({
 'heliana-en-v2':'Heliana, English v2.01',
 'kibbles-ru':'Kibbles, Russian translation',
 'srd-5.1':'SRD 5.1','hamund-v1-ru':'Hamund I, Russian translation','hamund-v2-ru':'Hamund II, Russian translation','hamund-v3-ru':'Hamund III, Russian translation','hamund-v3-en':'Hamund III, English original',
}[bookId]??bookId);
/** Preserve review/publication decisions rather than promoting every imported row. */
import {omissionPage} from './itemLimitations';
export function toItemDescription(row:DescriptionSourceRow):ItemDescription {
 const source=sourceReferences[row.source];if(!source)throw Error('Unknown reference source: '+row.source);
 const references:SourceReference[]=[{...source,pdfPage:row.page,url:row.sourceUrl}];
 for(const page of row.additionalPages)references.push({...references[0],pdfPage:page});
 if(row.originalSource?.bookId)references.push({bookId:row.originalSource.bookId,edition:row.originalSource.edition,pdfPage:row.originalSource.pdfPage,printedPage:row.originalSource.printedPage});
 references.push(...row.additionalReferences??[]);
 const page=omissionPage(row.itemId);
 if(page&&row.itemId.startsWith('hamund-v3-')&&!references.some(ref=>ref.bookId==='hamund-v3-en'&&ref.pdfPage===page))
   references.push({bookId:'hamund-v3-en',edition:'1.0',pdfPage:page});
 const itemReferences=references.slice();
 const creatures=row.creatureIds?.map(key=>{
   if(!Object.hasOwn(creatureReferences,key))throw Error('Missing creature reference: '+key);
   return creatureReferences[key];
 });
 const spells=row.spellIds?.map(key=>{
   const spell=spellReferences[key];
   if(!spell)throw Error('Missing spell reference: '+key);
   return spell;
 });
 for(const c of creatures??[])if(c.source){
   const source=c.source;
   if(!c.pages.length&&!references.some(ref=>ref.bookId===source.bookId&&ref.edition===source.edition&&ref.printedPage===source.printedPage))
     references.push({...source});
   for(const pdfPage of c.pages)if(!references.some(ref=>ref.bookId===source.bookId&&ref.edition===source.edition&&ref.pdfPage===pdfPage))
     references.push({...source,pdfPage});
 }
 for(const spell of spells??[])if(spell.correction){
   references.push({bookId:'phb-2014-errata',edition:'2021',pdfPage:spell.correction.pdfPage,
    url:'https://media.wizards.com/2021/dnd/downloads/PH-Errata.pdf#page='+spell.correction.pdfPage});
 }
 for(const spell of spells??[])if(spell.source){
   const {bookId,edition,printedStart}=spell.source;
   spell.pages.forEach((pdfPage,i)=>references.push({bookId,edition,pdfPage,printedPage:printedStart+i}));
 }
 for(const pdfPage of new Set([...(spells??[]).filter(s=>!s.source),...(creatures??[]).filter(c=>!c.source)].flatMap(rule=>rule.pages))){
   if(!references.some(r=>r.bookId==='srd-5.1'&&r.pdfPage===pdfPage))references.push({bookId:'srd-5.1',edition:'2014',pdfPage});
 }
 const field=<T,>(value:T):FieldState<T>=>({status:'confirmed',value,references:itemReferences});
 return {itemId:row.itemId,russianName:row.russianName,englishName:row.englishName,alternativeNames:row.translationAliases,
 itemType:field(row.itemType),rarity:row.rarity==='unknown'?{status:'missing',reason:'Редкость не указана в проверенном описании.'}:field(row.rarity),attunement:row.attunementUnconfirmed?{status:'missing',reason:'Требование настройки не уточнено.'}:field({required:row.attunement,
 ...(row.attunementRestrictions?{restrictions:row.attunementRestrictions}:{})}),
 summary:row.summary,effects:row.effects,breathProfiles:row.breathProfiles,artifactCounts:row.artifactCounts,creatures,spells,ruleLinks:row.ruleLinks,references,verificationStatus:row.verificationStatus,publicationStatus:row.publicationStatus,variantIds:row.variantIds,baseArmorProfileIds:row.baseArmorProfileIds,baseWeaponProfileIds:row.baseWeaponProfileIds};
}
// The SRD describes the whole necklace. Heliana p. 136 has six separate
// bead formulas. The rarity and linked spells must follow the chosen bead.
const necklace=data.find(row=>row.itemId==='necklace-of-prayer-beads') as DescriptionSourceRow;
const beadTypes=[
 ['bless','благословение','uncommon',['bless']],
 ['curing','исцеление','uncommon',['cureWounds','lesserRestoration']],
 ['favor','благоволение','rare',['greaterRestoration']],
 ['smiting','кара','uncommon',['brandingSmite']],
 ['summons','призыв','very rare',['planarAlly']],
 ['wind-walk','хождение по ветру','very rare',['windWalk']],
] as const;
const beadDescriptions:DescriptionSourceRow[]=beadTypes.map(([kind,label,rarity,keys])=>{
 const spells=keys.map(key=>'«'+spellReferences[key].name+'»').join(' или ');
 const summary='На ожерелье эта бусина позволяет бонусным действием наложить '+spells+'.';
 return {...necklace,itemId:'prayer-bead-'+kind,russianName:necklace.russianName+' — '+label,
  englishName:'Prayer Bead, '+kind.split('-').map(word=>word[0].toUpperCase()+word.slice(1)).join(' '),
  rarity,aliases:[],spellIds:[...keys],summary,
  effects:[summary,...(kind==='curing'?['«Лечение ран» действует на 2-м уровне и восстанавливает 2к8 хитов плюс модификатор базовой характеристики заклинаний.']:[]),
   'Бусина восстанавливает применение на рассвете. Если требуется спасбросок, используйте свою СЛ заклинаний. Снятая с ожерелья бусина теряет магию.'],
  additionalReferences:[{bookId:'heliana-en-v2',edition:'v2.01',pdfPage:136}]};
});
const descriptions=[...data as DescriptionSourceRow[],...beadDescriptions];
export const itemDescriptions:ItemDescription[]=descriptions.map(toItemDescription);
const byId=new Map(descriptions.flatMap((row,index)=>[...new Set([row.itemId,...row.aliases])].map(alias=>[alias,itemDescriptions[index]] as const)));
const byEnglish=new Map(itemDescriptions.filter(row=>row.englishName?.trim()).map(row=>[row.englishName!.trim().toLowerCase(),row]));
export function findItemDescription(id:string,englishName='',related:readonly string[]=[]):ItemDescription|undefined {
 const identities=[id,...related];
 // Source IDs and verified recipe identities outrank a generic family title.
 for(const identity of identities){const exact=byId.get(identity);if(exact)return exact;}
 for(const recipeId of identities){const exact=byId.get(linkedRecipes[recipeId]);if(exact)return exact;}
 const english=byEnglish.get(englishName.trim().toLowerCase());if(english)return english;
 for(const recipeId of identities){
  const reference=officialItems[linkedRecipes[recipeId]];
  const match=reference&&byEnglish.get(reference.englishName.trim().toLowerCase());if(match)return match;
 }
}
