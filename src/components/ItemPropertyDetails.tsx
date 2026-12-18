import {itemLimitation,sourceFinding,translatedEffect} from '../encyclopedia/itemLimitations';
import ArtifactProperties from './ArtifactProperties';
import BaseWeaponReference from './BaseWeaponReference';
import {resolveBaseWeaponIds} from '../encyclopedia/baseWeapon';
import {resolveBaseArmorIds} from '../encyclopedia/baseArmor';
import BaseArmorReference from './BaseArmorReference';
import {sourceName} from '../data/catalog';
import {useState} from 'react';
import {findItemDescription} from '../encyclopedia/descriptions';
import {referenceRarity} from '../encyclopedia/format';
export default function ItemPropertyDetails({id,englishName='',related=[],compact=false,shownSource}:{shownSource?:string;id:string;englishName?:string;related?:readonly string[];compact?:boolean}){
 const [selection,setSelection]=useState('');
 const root=findItemDescription(id,englishName,related);if(!root)return null;
 const variants=(root.variantIds??[]).flatMap(id=>{const row=findItemDescription(id);return row?[row]:[];});
 const active=variants.find(row=>row.itemId===selection)??root;
 const attunement=active.attunement;
 const effects=[...new Set([active.summary,...active.effects])];
 const originalGap=sourceFinding(active.itemId);
 const translationNotes=effects.map(effect=>translatedEffect(active.itemId,effect));
 const sources=[...new Set(active.references.filter(ref=>ref.bookId!==shownSource).map(reference=>({'kibbles-en-free':'Кибблз (сокращённое издание)','phb-2014':'Книга игрока (2014)','phb-2014-errata':'Исправления Книги игрока (2014)','mm-2014':'Бестиарий (2014)','vgm-2016':'Руководство Воло по монстрам (2016)','mtof-2018':'Том врагов Морденкайнена','dmg-2014':'Руководство Мастера (2014)','basic-rules-2014':'Базовые правила D&D 2014','xanathar-2017':'Руководство Занатара обо всём'} as Record<string,string>)[reference.bookId]??sourceName(reference.bookId==='srd-5.1'?'srd51':reference.bookId)))].join(' · ');
 return <section className={compact?'recipe-item-effect':'panel item-properties'}>
  {!compact&&<h2>Свойства предмета</h2>}
  {sources&&<small className="recipe-source">{sources}</small>}
  {!!variants.length&&<label className="reference-variant">Справочная разновидность<select value={active.itemId} onChange={event=>setSelection(event.target.value)}><option value={root.itemId}>Общие свойства</option>{variants.map(row=><option key={row.itemId} value={row.itemId}>{row.russianName}</option>)}</select></label>}
  {active!==root&&root.rarity.status==='confirmed'&&active.rarity.status==='confirmed'&&root.rarity.value!==active.rarity.value&&<p className="reference-hold">Изготовление этой особой разновидности рецептом базового предмета не подтверждено.</p>}
  {active.verificationStatus!=='confirmed'&&!originalGap&&!translationNotes.some(Boolean)&&<p className="reference-hold"><strong>Требует уточнения.</strong> {itemLimitation(active.itemId) ?? 'Согласуйте условия с мастером.'}</p>}
  {!!variants.length&&active.rarity.status==='confirmed'&&<span className="rarity">{referenceRarity(active.rarity.value)}</span>}
  <p>{attunement.status==='confirmed'?attunement.value.required?'Требуется настройка':'Настройка не требуется':'Требование настройки не уточнено'}{attunement.status==='confirmed'&&attunement.value.restrictions?' · '+attunement.value.restrictions:''}</p>
  {effects.map((effect,index)=>translationNotes[index]
    ? <p className="reference-hold" key={effect}><strong>{translationNotes[index].label}</strong> {translationNotes[index].text}</p>
    : originalGap&&/Совместное применение бонусов не уточнено|Эффект ношения|не уточнена|не указан способ|не закреплён порядок|Единый срок требует|согласуйте с мастером/.test(effect)
    ? <p className="reference-hold" key={effect}><strong>{originalGap==='table-only'?'Только рецепт.':originalGap==='original-conflict'?'Противоречие в книге.':originalGap==='target-interpretation'?'Решение мастера.':'В английском оригинале.'}</strong> {effect}</p>
    : <p key={effect}>{effect}</p>)}
  {!!active.breathProfiles?.length&&<div className="stack">
   <strong>Дыхание и сопротивление по виду дракона</strong>
   {active.breathProfiles.map(profile=><details key={profile.name}>
    <summary>{profile.name}</summary>
    {profile.traits.map(trait=><p key={trait}>{trait}</p>)}
   </details>)}
  </div>}
  {active.artifactCounts&&<ArtifactProperties counts={active.artifactCounts}/>}
  {!!active.creatures?.length&&<div className="stack">
   <strong>Характеристики существ · 2014</strong>
   {(active.itemId==='snow-wolf-cowl'||active.itemId==='cloak-of-the-bat')&&<small>Ниже приведены обычные характеристики формы. Изменения из описания предмета имеют приоритет.</small>}
   {active.creatures.map(creature=><details key={creature.name}>
    <summary>{creature.name}</summary>
    {creature.traits.map(trait=><p key={trait}>{trait}</p>)}
    {creature.monsterId&&<a className="text-link" href={'#/monsters?entry='+encodeURIComponent(creature.monsterId)}>Открыть в бестиарии</a>}
   </details>)}
  </div>}
  {!!active.spells?.length&&<div className="stack">
   <strong>Связанные заклинания · 2014</strong>
   <small>Здесь приведены обычные параметры. Для этого предмета действуют исключения из описания выше.</small>
   {active.spells.map(spell=><details key={active.itemId+spell.name}>
    <summary>{spell.name} · {spell.level?spell.level+'-й уровень':'заговор'}</summary>
    <p>{spell.casting} · {spell.range} · {spell.duration} · {spell.components}</p>
    <p style={{whiteSpace:'pre-line'}}>{spell.effect}</p>
   </details>)}
  </div>}
  {!!active.ruleLinks?.length&&<ul>{active.ruleLinks.map(link=><li key={link.url}><a className="text-link" href={link.url}>{link.label} · D&D 2014</a></li>)}</ul>}
  {!!active.baseArmorProfileIds?.length&&<BaseArmorReference key={active.itemId+':'+id} ids={resolveBaseArmorIds(active.baseArmorProfileIds,active===root?[id,...related]:[active.itemId])}/>}
  {!!active.baseWeaponProfileIds?.length&&<BaseWeaponReference key={active.itemId+':'+id} ids={resolveBaseWeaponIds(active.baseWeaponProfileIds,active===root?[id,...related]:[active.itemId])}/>}
 </section>;
}
