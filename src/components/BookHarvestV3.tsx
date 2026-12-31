import {HarvestDie} from './CheckRoll';
import {availableV3HarvestRows as loadV3HarvestRows,availableV3Recipes as loadV3Recipes,availableV3Quests as loadV3Quests} from '../publicData/library';
import { privateTable } from "../privateRuntime/tables";
import V3AdvantageRoll from './V3AdvantageRoll';
import HamundV3UnlistedPart from './HamundV3UnlistedPart';
import HamundV3Trinkets from './HamundV3Trinkets';
import HamundV3Quests from './HamundV3Quests';
import HamundV3Trophies from './HamundV3Trophies';
import HamundV3Druid from './HamundV3Druid';
import { v3StatblockKind } from '../data/hamundV3StatblockMetadata';
import { v3HarvestSize, type V3HarvestSize } from '../data/hamundV3HarvestSizes';
import { v3ChallengeNumber } from '../rulesets/hamundV3SpellHarvest';
import { useEffect,useState } from 'react';
import { Link,useSearchParams } from 'react-router-dom';
import {importV3HarvestRows,parseV3HarvestRows,type VerifiedV3Row} from '../private/hamundV3Catalog';
import type { VerifiedV3Recipe } from '../private/hamundV3Recipes';
import type { Quest } from '../private/hamundV3Quests';
import { resolveV3Challenges } from '../private/hamundV3Challenges';
import { saveDiskBackup } from '../private/sessionBackup';
import { useWorkspace } from '../storage/WorkspaceProvider';
import { updateLine } from '../features/engine';
import { confirmV3Harvest,confirmV3WeaponLoot,isV3Vial,setV3VialStock,summonV3Supplies,v3DemonLordWeapons,v3PaperId,v3WeaponOperationId } from '../rulesets/hamundV3Inventory';
import { divineSupplyStock, type DivineSupplyKind, type RecordedDivineSupplyBatch } from '../rulesets/hamundV3DivineSupplies';

const supplyNames = { dagger: 'Кинжалы ×2', vial: 'Зачарованные флаконы ×6', paper: 'Духовная бумага ×3' };
import { corpseFlowerMuskId,ironCobraVenomId,ironCobraVenomVariants,v3CorpseDecomposition,v3HarvestDifficulty,v3HarvestMinutes,type V3HarvestAttempt } from '../rulesets/hamundVol3';
import CampaignPicker from './CampaignPicker';
import HamundV2Appraisal from './HamundV2Appraisal';
import { recordV3ClockworkLifecycle,recordV3ClockworkSalvage,v3Clockworks } from '../rulesets/hamundV3Clockwork';
import { v3CorpseKeys } from '../rulesets/hamundV3Corpse';

export default function BookHarvestV3({ fixedMonsterId, manageSources = false }: { fixedMonsterId?: string; manageSources?: boolean } = {}){
 const {selected,commit,saving}=useWorkspace();
 const [params]=useSearchParams();
 const requestedMonster=fixedMonsterId ?? params.get('hamundV3Monster') ?? params.get('personalMonster');
 const [rows,setRows]=useState<VerifiedV3Row[]>([]);
 const [recipes,setRecipes]=useState<VerifiedV3Recipe[]>([]);
 const [quests,setQuests]=useState<Quest[]>([]);
 const [monster,setMonster]=useState('');
 const [error,setError]=useState('');
 const [fileBusy,setFileBusy]=useState(false);
 useEffect(()=>{let active=true;Promise.all([loadV3HarvestRows(),loadV3Recipes(),loadV3Quests()]).then(([data,craft,orders])=>{
  if(active){
   setRows(data);setRecipes(craft);setQuests(orders);
   setMonster(requestedMonster ?? data[0]?.monsterId ?? '');
  }
 }).catch(e=>{if(active)setError(String(e));});return()=>{active=false;};},[requestedMonster]);
 const monsters=new Map(rows.map(row=>[row.monsterId,row.monsterName]));
 const monsterRows=rows.filter(row=>row.monsterId===monster);
 const extraWeapon = v3DemonLordWeapons.get(monster);
 const craftingRows=monsterRows.map(row=>({
  row, matches:recipes.filter(recipe=>recipe.ingredients.some(ingredient=>ingredient.materialId===row.id)),
 })).filter(entry=>entry.matches.length);
 if (manageSources) return <><section className="panel stack">
    <h2>Импорт таблиц</h2>
<details className="panel"><summary>Свои данные · необязательно</summary><label className="roll-field">Проверенный пакет разделки тома III
   <input type="file" accept=".json,application/json" disabled={fileBusy} onChange={async e=>{
    const file=e.target.files?.[0];e.target.value='';if(!file)return;
    setFileBusy(true);setError('');
    try{
     const merged=await importV3HarvestRows(parseV3HarvestRows(await file.text()));
     setRows(merged);setMonster(monster||merged[0].monsterId);await saveDiskBackup();
    }catch(error){setError(String(error));}finally{setFileBusy(false);}
   }}/>
  </label></details>
    <p>После импорта откройте бестиарий или мастерскую.</p>
  </section><HamundV3Trinkets manageSources/><HamundV3Quests manageSources rows={rows} onMonster={setMonster} onImport={setQuests}/>{error && <p role="alert">{error}</p>}</>;
  return <><section className="panel">
  <h2>Разделка по Хамунду · том III</h2>
  <HamundV3UnlistedPart key={selected?.id}/>
  {manageSources && <details className="panel"><summary>Свои данные · необязательно</summary><label className="roll-field">Проверенный пакет разделки тома III
   <input type="file" accept=".json,application/json" disabled={fileBusy} onChange={async e=>{
    const file=e.target.files?.[0];e.target.value='';if(!file)return;
    setFileBusy(true);setError('');
    try{
     const merged=await importV3HarvestRows(parseV3HarvestRows(await file.text()));
     setRows(merged);setMonster(monster||merged[0].monsterId);await saveDiskBackup();
    }catch(error){setError(String(error));}finally{setFileBusy(false);}
   }}/>
  </label></details>}
  {error&&<p role="alert">{error}</p>}
  {rows.length>0&&<>
   {!fixedMonsterId && <label className="roll-field">Монстр тома III<select value={monster} onChange={e=>setMonster(e.target.value)}>
   {!monsters.has(monster) && <option value={monster}>Существо не найдено. Выберите другое.</option>}
    {[...monsters].map(([id,name])=><option key={id} value={id}>{name}</option>)}
   </select></label>}
   {extraWeapon && <p className="condition">Дополнительная добыча по решению мастера: {extraWeapon.name}.
    Готовое оружие владыки демонов · английский оригинал, PDF {extraWeapon.englishPdfPage}.</p>}
   {craftingRows.length>0&&<details>
    <summary>Рецепты из компонентов этого существа</summary>
    {craftingRows.map(({row,matches})=><div key={row.id}>
     <strong>{row.name}</strong>
     <ul>{matches.map(recipe=><li key={recipe.id}>
      <Link to={'/workshop?craftSystem=hamund3&hamundV3Recipe='+encodeURIComponent(recipe.id)}>{recipe.name}</Link>
     </li>)}</ul>
    </div>)}
   </details>}
   <CampaignPicker/>
   {selected&&<HamundV3Trophies key={selected.id} rows={rows}/>}
   {selected&&<HamundV3Druid key={selected.id} rows={rows}/>}
   {selected&&v3Clockworks.has(monster)&&<ClockworkForm key={selected.id+':'+monster} campaignId={selected.id} monster={monster}/>}
   {selected&&extraWeapon&&<DemonLordWeaponForm key={selected.id+':'+monster} campaignId={selected.id} monster={monster}/>}
   {selected&&<V3Attempt key={selected.id+':'+monster} campaignId={selected.id} monster={monster}
    rows={monsterRows} saving={saving} commit={commit} knownChallenge={resolveV3Challenges(rows,quests).get(monster)}
    divineSupplies={selected.divineSupplies??[]} vialStock={selected.entries.find(isV3Vial)?.quantity}
    paperStock={selected.entries.find(e=>e.materialId===v3PaperId&&e.ruleSetId==='hamund-v3'&&e.sourceBookId==='hamund-v3-ru'&&e.unit==='лист'&&!e.instance)?.quantity??0}/>}
  </>}
 </section>{!fixedMonsterId && <section className="panel"><HamundV3Trinkets manageSources={manageSources}/><HamundV3Quests manageSources={manageSources} rows={rows} onMonster={setMonster} onImport={setQuests}/></section>}</>;
}

function ClockworkForm({campaignId,monster}:{campaignId:string;monster:string}){
 const {commit,saving,selected}=useWorkspace();
 const [marker,setMarker]=useState('');
 const [roll,setRoll]=useState('');
 const [hitDice,setHitDice]=useState('');
 const [confirmed,setConfirmed]=useState(false);
 const clockwork=marker.trim()?v3CorpseKeys(campaignId,marker).clockwork:undefined;
 const recorded=selected?.history.find(record=>record.id===clockwork);
 const repaired=selected?.history.some(record=>record.id===clockwork+':repaired');
 const destroyed=selected?.history.some(record=>record.id===clockwork+':destroyed');
 return <details>
  <summary>Сохранить механизм для ремонта · EN PDF 14</summary>
  <p>{privateTable<string>("src/components/BookHarvestV3.tsx#text@5c1151b348b04137")}</p>
  <label className="roll-field">Отметка механизма<input value={marker} maxLength={100} onChange={e=>{setMarker(e.target.value);setConfirmed(false);}}/></label>
  <label className="roll-field">Бросок к20<input type="number" min="1" max="20" value={roll} disabled={!!recorded} onChange={e=>setRoll(e.target.value)}/></label>
  <label className="roll-field">Число Костей Хитов<input type="number" min="1" value={hitDice} disabled={!!recorded} onChange={e=>setHitDice(e.target.value)}/></label>
  <label className="checkbox-label"><input type="checkbox" checked={confirmed} disabled={!!recorded} onChange={e=>setConfirmed(e.target.checked)}/>Мастер подтвердил, что этот механизм можно попытаться сохранить</label>
  <button type="button" disabled={saving||!!recorded||!confirmed||!marker.trim()||!roll||!hitDice} onClick={()=>{
   void commit(current=>recordV3ClockworkSalvage(current,campaignId,monster,marker,Number(roll),Number(hitDice),new Date().toISOString()));
  }}>Записать результат попытки</button>
  {recorded&&<p role="status">Результат попытки записан в историю.</p>}
  {recorded?.subjectId===monster&&recorded.outcome==='success'&&<div>
   <p>{destroyed?'Механизм уничтожен.':repaired?'Ремонт завершён.':'Механизм ожидает ремонта.'} {recorded.duration}</p>
   {!destroyed&&<button type="button" disabled={saving} onClick={()=>void commit(current=>
    recordV3ClockworkLifecycle(current,campaignId,monster,marker,repaired?'destroyed':'repaired',new Date().toISOString()))}>
    {repaired?'Отметить гибель механизма':'Подтвердить срок и оплату ремонта'}
   </button>}
  </div>}
 </details>;
}

function DemonLordWeaponForm({campaignId,monster}:{campaignId:string;monster:string}){
 const {commit,saving,selected}=useWorkspace();
 const [marker,setMarker]=useState('');
 const operationId=marker.trim()?v3WeaponOperationId(campaignId,marker):undefined;
 const saved=selected?.history.some(record=>record.id===operationId);
 return <details>
  <summary>Записать дополнительную добычу</summary>
  <label className="roll-field">Отметка туши
   <input value={marker} maxLength={100} onChange={e=>setMarker(e.target.value)}/>
  </label>
  <button type="button" disabled={saving||saved||!operationId} onClick={()=>{
   void commit(current=>confirmV3WeaponLoot(current,campaignId,monster,marker,new Date().toISOString()));
  }}>Подтвердить получение оружия</button>
  {saved&&<p role="status">Оружие учтено в инвентаре и истории.</p>}
 </details>;
}

function V3Attempt({campaignId,monster,rows,saving,commit,paperStock,vialStock,knownChallenge,divineSupplies}:{
 campaignId:string;monster:string;rows:VerifiedV3Row[];saving:boolean;
 commit:ReturnType<typeof useWorkspace>['commit'];paperStock:number;vialStock?:number;knownChallenge?:string;divineSupplies:RecordedDivineSupplyBatch[];
}){
 const [corpseAgeHours,setCorpseAgeHours]=useState('');
 const age=Number(corpseAgeHours);
 const decay=corpseAgeHours.trim()&&Number.isFinite(age)&&age>=0?v3CorpseDecomposition(age):undefined;
 const [supplyKind,setSupplyKind]=useState<DivineSupplyKind>('vial');
 const [supplyMarker,setSupplyMarker]=useState('');
 const [summonMinute,setSummonMinute]=useState('');
 const [supplyId,setSupplyId]=useState('');
 const [fillMinute,setFillMinute]=useState('');
 const [spellEnabled,setSpellEnabled]=useState(false);
 const [spellCharacter,setSpellCharacter]=useState('');
 const [spellName,setSpellName]=useState('');
 const [spellPage,setSpellPage]=useState('');
 const [spellFeature,setSpellFeature]=useState(false);
 const [spellInnate,setSpellInnate]=useState(false);
 const [dangerousRows,setDangerousRows]=useState<string[]>([]);
 const supplyBatch=divineSupplies.find(b=>b.id===supplyId);
 const fillAt=fillMinute.trim()?Number(fillMinute):NaN;
 const temporaryStock=supplyBatch&&Number.isFinite(fillAt)&&fillAt>=(supplyBatch.lastFilledAt??supplyBatch.summonedAt)
   ?divineSupplyStock(supplyBatch,fillAt).available:0;
 const [chosen,setChosen]=useState<string[]>([]);
 const [corpseId,setCorpseId]=useState('');
 const [scavengerRow,setScavengerRow]=useState('');
 const [scavengerTotal,setScavengerTotal]=useState('');
 const [bloodletter,setBloodletter]=useState(false);
 const [feyCatcherWeaponKill,setFeyCatcherWeaponKill]=useState(false);
 const [harvestGiftsSize,setHarvestGiftsSize]=useState<V3HarvestAttempt['harvestGiftsSize']>();
 const [sizeOverride,setSizeOverride]=useState<V3HarvestSize|''>();
 const harvestSize=sizeOverride??v3HarvestSize(monster)??'';
 const timingSize=harvestGiftsSize??harvestSize;
 const [guidedHands,setGuidedHands]=useState(false);
 const [corpseCondition,setCorpseCondition]=useState<V3HarvestAttempt['corpseCondition']>();
 const [spoorIntact,setSpoorIntact]=useState(false);
 const [spoorDescription,setSpoorDescription]=useState('');
 const spoorSelected=chosen.includes('hamund-v3-steel-predator-target-spoor');
 const venomSelected=chosen.includes(ironCobraVenomId);
 const [venomRoll,setVenomRoll]=useState('');
 const muskSelected=chosen.includes(corpseFlowerMuskId);
 const [muskShelfLife,setMuskShelfLife]=useState('');
 const [muskAge,setMuskAge]=useState('');
 const [wisdomModifier,setWisdomModifier]=useState('');
 const [skinWalker,setSkinWalker]=useState(false);
 const [skinRows,setSkinRows]=useState<string[]>([]);
 const [bloodRows,setBloodRows]=useState<string[]>([]);
 const [total,setTotal]=useState('');
 const [appraisalAdvantage,setAppraisalAdvantage]=useState(false);
 const [butcher,setButcher]=useState(false);
 const [darkDeconstruction,setDarkDeconstruction]=useState(false);
 const [investigation,setInvestigation]=useState('');
 const [discharge,setDischarge]=useState(false);
 const [swarmDestroyed,setSwarmDestroyed]=useState(false);
 const [statueConfirmed,setStatueConfirmed]=useState(false);
 const [religion,setReligion]=useState<Record<string,string>>({});
 const [vial,setVial]=useState(false);
 const [abyss,setAbyss]=useState(false);
 const [nineHells,setNineHells]=useState(false);
 const [gehenna,setGehenna]=useState(false);
 const [gmApproved,setGmApproved]=useState(false);
 const [paper,setPaper]=useState(false);
 const [ten,setTen]=useState(false);
 const [ready,setReady]=useState(false);
 const [devourPrey,setDevourPrey]=useState(false);
 const [stock,setStock]=useState(String(paperStock));
 const [vials,setVials]=useState(vialStock===undefined?'':String(vialStock));
 const [operation,setOperation]=useState(()=>crypto.randomUUID());
 const [saved,setSaved]=useState(false);
 const selected=rows.filter(r=>chosen.includes(r.id));
 const paperRows=selected.filter(r=>r.container==='spirit-paper');
 const larvaMage=monster==='hamund-v3-star-spawn-larva-mage';
 const eidolonRubble=chosen.includes('hamund-v3-eidolon-enchanted-rubble');
 const voltaicCore=selected.some(r=>r.requiresLightningDischarge);
 const phoenixShard=selected.some(row=>row.requiresPhoenixInvestigation);
 const ordinary=selected.some(r=>r.dc!==null&&r.container!=='spirit-paper');
 const creatureType=v3StatblockKind(monster);
 const spellChallenge=v3ChallengeNumber(knownChallenge);
 const canEnterSpell=ordinary&&!devourPrey&&!!creatureType&&creatureType!=='Гуманоид'&&spellChallenge!==undefined;
 const spellTotal=total.trim()?Number(total)+(guidedHands?Number(wisdomModifier):0):NaN;
 const spellReady=spellFeature&&spellInnate&&spellCharacter.trim()&&spellName.trim()&&
  Number.isSafeInteger(Number(spellPage))&&Number(spellPage)>0&&Number.isFinite(spellTotal)&&spellTotal>=(spellChallenge??Infinity);
 const failedOrdinary=total.trim()?selected.filter(row=>row.container!=='spirit-paper'&&row.dc!==null&&
  Number(total)+(guidedHands?Number(wisdomModifier):0)<v3HarvestDifficulty(row,feyCatcherWeaponKill,skinWalker&&skinRows.includes(row.id),!!harvestGiftsSize,corpseCondition)!):[];
 const retryRow=failedOrdinary.find(row=>row.id===scavengerRow);
 const discretionary=selected.filter(r=>r.dc===null);
 const abyssRequired=selected.some(row=>row.collectionPlane==='abyss');
 const nineHellsRequired=selected.some(row=>row.collectionPlane==='nine-hells');
 const gehennaRequired=selected.some(row=>row.collectionPlane==='gehenna');
 const vialNeeded=selected.some(r=>r.container==='enchanted-vial');
 return <fieldset>
  <legend>Компоненты для разделки</legend>
  <label className="roll-field">Отметка туши для таблицы {v3Clockworks.has(monster)?'(обязательно для механизма)':'(необязательно)'}
   <input value={corpseId} maxLength={100} disabled={saved} onChange={e=>setCorpseId(e.target.value)}/>
  </label>
  <label className="roll-field">Состояние туши · PDF6
   <select value={corpseCondition??''} disabled={saved} onChange={e=>{setCorpseCondition((e.target.value||undefined) as V3HarvestAttempt['corpseCondition']);setTotal('');}}>
    <option value="">Обычное состояние</option>
    <option value="damaged">Повреждена · СЛ +5</option>
    <option value="pristine">Идеальное состояние · СЛ −5</option>
   </select>
  </label>
  {corpseCondition==='damaged'&&<p>По решению мастера исключите непригодные части, в том числе при разложении туши.</p>}
  <details>
   <summary>Разложение туши · необязательное правило · EN PDF 6</summary>
   <label className="roll-field">Игровых часов после гибели<input type="number" min="0" step="any" value={corpseAgeHours} disabled={saved} onChange={e=>setCorpseAgeHours(e.target.value)}/></label>
   {decay&&<p role="status">{decay.length?`По книжному ориентиру непригодны: ${decay.join(', ')}.`:'Первый порог разложения по книге ещё не наступил.'}</p>}
   <p>{privateTable<string>("src/components/BookHarvestV3.tsx#text@8bd73063bd9b90b7")}</p>
  </details>
  {muskSelected&&<div>
   <label className="roll-field">Срок годности мускуса · бросок 2к4
    <input type="number" min="2" max="8" value={muskShelfLife} disabled={saved} onChange={e=>setMuskShelfLife(e.target.value)}/>
   </label>
   <label className="roll-field">Игровых дней после гибели Трупного Цветка
    <input type="number" min="0" step="any" value={muskAge} disabled={saved} onChange={e=>setMuskAge(e.target.value)}/>
   </label>
   {muskShelfLife&&muskAge&&<p>Осталось дней: {Math.max(0,Number(muskShelfLife)-Number(muskAge))} · EN PDF 16</p>}
  </div>}
  {venomSelected&&<label className="roll-field">Искусственный яд · результат случайного выбора (MToF 2018, с. 199)
   <select value={venomRoll} disabled={saved} onChange={e=>setVenomRoll(e.target.value)}>
    <option value="">Выберите выпавшее число</option>
    {ironCobraVenomVariants.map((name,index)=><option key={name} value={index+1}>{index+1} · {name}</option>)}
   </select>
  </label>}
  {spoorSelected&&<div>
   <label className="checkbox-label"><input type="checkbox" checked={spoorIntact} disabled={saved} onChange={e=>setSpoorIntact(e.target.checked)}/>Корпус Стального Хищника не повреждён · EN PDF 68</label>
   <label className="roll-field">Найденный предмет<input value={spoorDescription} maxLength={160} disabled={saved} onChange={e=>setSpoorDescription(e.target.value)}/></label>
   <p>Укажите отметку туши. Цена зависит от находки, вес в книге не указан.</p>
  </div>}
  {!harvestGiftsSize&&rows.some(row=>row.dc!==null&&row.container!=='spirit-paper')&&<label className="roll-field">
   Размер существа для расчёта времени
   <select value={harvestSize} onChange={e=>setSizeOverride(e.target.value as V3HarvestSize|'')}>
    <option value="">Укажите размер</option>
    <option value="standard">От крошечного до большого</option>
    <option value="huge">Огромное</option>
    <option value="gargantuan">Громадное</option>
   </select>
  </label>}
  {rows.map(row=>{
   const dc=v3HarvestDifficulty(row,feyCatcherWeaponKill,skinWalker&&skinRows.includes(row.id)&&chosen.includes(row.id),!!harvestGiftsSize,corpseCondition);
   return <div key={row.id} className="workshop-need"><label className="checkbox-label">
   <input type="checkbox" checked={chosen.includes(row.id)} disabled={saved}
    onChange={e=>{setGmApproved(false);setChosen(e.target.checked?[...chosen,row.id]:chosen.filter(id=>id!==row.id));}}/>
   {row.name} · {dc===null?'решение мастера':'СЛ '+dc} · {row.quantity} {row.unit} · PDF {row.source.pdfPage}
   {dc!==null&&(row.container==='spirit-paper'?' · 10 мин':timingSize&&' · '+v3HarvestMinutes(dc,timingSize)+' мин')}
  </label>
   {['hamund-v3-deathlock-claw', 'hamund-v3-deathlock-mastermind-claw'].includes(row.id) &&
     <p className="condition">При сборе режьте по магическим линиям запястья, чтобы сохранить связь когтя с покровителем.</p>}
   <Link className="text-link" to={`/materials/${encodeURIComponent(row.id)}`}>Карточка материала · {row.name}</Link>
  </div>})}
  <label className="checkbox-label">
   <input type="checkbox" checked={feyCatcherWeaponKill} disabled={saved}
    onChange={e=>setFeyCatcherWeaponKill(e.target.checked)}/>
   Ловец фей 3-го уровня или выше убил существо атакой оружием · PDF144
  </label>
  {selected.some(row=>row.dc!==null&&!row.container)&&<label className="checkbox-label">
   <input type="checkbox" checked={skinWalker} disabled={saved}
    onChange={e=>{setSkinWalker(e.target.checked);setSkinRows([]);}}/>
   Сборщик — Носитель Кожи 1-го уровня или выше · PDF145
  </label>}
  {skinWalker&&selected.filter(row=>row.dc!==null&&!row.container).map(row=>
   <label key={row.id} className="checkbox-label">
    <input type="checkbox" checked={skinRows.includes(row.id)} disabled={saved}
     onChange={e=>setSkinRows(ids=>e.target.checked?[...ids,row.id]:ids.filter(id=>id!==row.id))}/>
    Компонент является кожей, шкурой или мехом: {row.name}
   </label>
  )}
  {ordinary&&<label className="checkbox-label">
   <input type="checkbox" checked={bloodletter} disabled={saved}
    onChange={e=>{setBloodletter(e.target.checked);setBloodRows([]);}}/>
   Сборщик — Искатель Крови 3-го уровня или выше · PDF136
  </label>}
  {bloodletter&&selected.filter(row=>row.dc!==null&&row.container!=='spirit-paper'&&row.uses===undefined).map(row=>
   <label key={row.id} className="checkbox-label">
    <input type="checkbox" checked={bloodRows.includes(row.id)} disabled={saved}
     onChange={e=>setBloodRows(ids=>e.target.checked?[...ids,row.id]:ids.filter(id=>id!==row.id))}/>
    Компонент является кровью: {row.name}
   </label>
  )}
  {eidolonRubble&&<label className="checkbox-label"><input type="checkbox" checked={statueConfirmed} disabled={saved} onChange={e=>setStatueConfirmed(e.target.checked)}/>Священная статуя разрушена, эйдолон вселялся в неё в течение последнего часа · PDF89</label>}
  {larvaMage&&<label className="checkbox-label"><input type="checkbox" checked={swarmDestroyed} disabled={saved} onChange={e=>setSwarmDestroyed(e.target.checked)}/>Рой после превращения мага уничтожен · PDF70</label>}
  {voltaicCore&&<label className="checkbox-label"><input type="checkbox" checked={discharge} disabled={saved} onChange={e=>setDischarge(e.target.checked)}/>Электрический Разряд был доступен в момент гибели · PDF52</label>}
  {phoenixShard&&<label className="roll-field">Анализ: поиск осколка Феникса · СЛ 15 · PDF31<input type="number" value={investigation} disabled={saved} onChange={e=>setInvestigation(e.target.value)}/></label>}
  {ordinary&&<>
   {!saved&&<HamundV2Appraisal key={operation+':'+(knownChallenge??'')} volume={3} knownChallenge={knownChallenge} knownType={creatureType} onHarvestAdvantage={setAppraisalAdvantage}/>}
   <label className="roll-field">Дары разделки · PDF139
    <select value={harvestGiftsSize??''} disabled={saved} onChange={e=>{setHarvestGiftsSize((e.target.value||undefined) as V3HarvestAttempt['harvestGiftsSize']);setTotal('');}}>
     <option value="">Не применяются</option>
     <option value="standard">Объявлены до броска, размер до Большого включительно</option>
     <option value="huge">Объявлены до броска, Огромное существо</option>
     <option value="gargantuan">Объявлены до броска, Гигантское существо</option>
    </select>
   </label>
   {harvestGiftsSize&&<p>{privateTable<string>("src/components/BookHarvestV3.tsx#text@ceddaa24ad111f2e")}</p>}
   <label className="checkbox-label"><input type="checkbox" checked={guidedHands} disabled={saved}
    onChange={e=>setGuidedHands(e.target.checked)}/>
    Ведомые руки: жрец 6-го уровня или выше добавляет Мудрость к броску с Ловкостью · PDF139
   </label>
   {guidedHands&&<>
    <label className="roll-field">Модификатор Мудрости для Ведомых рук
     <input type="number" step={1} value={wisdomModifier} disabled={saved} onChange={e=>setWisdomModifier(e.target.value)}/>
    </label>
    <p>{privateTable<string>("src/components/BookHarvestV3.tsx#text@babb2cbc0d92dc3a")}</p>
   </>}
   <label className="checkbox-label"><input type="checkbox" checked={butcher} disabled={saved}
    onChange={e=>{setButcher(e.target.checked);setTotal('');}}/>
    Мясник 3-го уровня или выше разделывает зверя, дракона, великана, гуманоида или монстра · PDF137
   </label>
   <label className="checkbox-label"><input type="checkbox" checked={darkDeconstruction} disabled={saved}
    onChange={e=>{setDarkDeconstruction(e.target.checked);setTotal('');}}/>
    Сборщик владеет воззванием «Тёмная деконструкция» · PDF141
   </label>
   {butcher&&<p>Мясник получает преимущество. Урон его оружием не портит тушу по правилу особо жестокого убийства.</p>}
   {darkDeconstruction&&<p>{privateTable<string>("src/components/BookHarvestV3.tsx#text@e7cba4404b871aa5")}</p>}
   {(butcher||darkDeconstruction||appraisalAdvantage)&&<V3AdvantageRoll key={String(butcher)+String(darkDeconstruction)+String(appraisalAdvantage)} disabled={saved}
    onTotal={value=>setTotal(String(value))} />}
   {!saved&&!butcher&&!darkDeconstruction&&!appraisalAdvantage&&!guidedHands&&<HarvestDie monster={monster} book="hamund-v3-ru"
    dcs={selected.filter(r=>r.container!=='spirit-paper').map(r=>v3HarvestDifficulty(r,feyCatcherWeaponKill,skinWalker&&skinRows.includes(r.id),!!harvestGiftsSize,corpseCondition))} apply={n=>setTotal(String(n))}/>}
   <label className="roll-field">Итог разделки<input ref={onHarvestTotalMount} data-harvest-total="" type="number" value={total} disabled={saved} onChange={e=>setTotal(e.target.value)}/></label>
   {corpseId.trim()&&failedOrdinary.length>0&&<details>
    <summary>Падальщик 3-го уровня: немедленный повтор · PDF143</summary>
    <label className="roll-field">Проваленная часть для повтора
     <select value={retryRow?.id??''} disabled={saved} onChange={e=>{setScavengerRow(e.target.value);setScavengerTotal('');}}>
      <option value="">Без повтора</option>
      {failedOrdinary.map(row=><option key={row.id} value={row.id}>{row.name}</option>)}
     </select>
    </label>
    {retryRow&&<label className="roll-field">Итог повтора с помехой
     <input type="number" value={scavengerTotal} disabled={saved} onChange={e=>setScavengerTotal(e.target.value)}/>
    </label>}
   </details>}
  </>}
  {discretionary.length>0&&<label className="checkbox-label"><input type="checkbox" checked={gmApproved} disabled={saved} onChange={e=>setGmApproved(e.target.checked)}/>Мастер разрешил добычу всех выбранных частей · PDF{nineHellsRequired?48:24}</label>}
  {gehennaRequired&&<label className="checkbox-label"><input type="checkbox" checked={gehenna} disabled={saved} onChange={e=>setGehenna(e.target.checked)}/>Юголот убит в Геенне · PDF94</label>}
  {nineHellsRequired&&<label className="checkbox-label"><input type="checkbox" checked={nineHells} disabled={saved} onChange={e=>setNineHells(e.target.checked)}/>Дьявол убит в Девяти Кругах Преисподней · PDF40</label>}
  {abyssRequired&&<label className="checkbox-label"><input type="checkbox" checked={abyss} disabled={saved} onChange={e=>setAbyss(e.target.checked)}/>Демон убит в Бездне · PDF16</label>}
  <details>
   <summary>Призванные припасы жреца · EN PDF 111</summary>
   <p>{privateTable<string>("src/components/BookHarvestV3.tsx#text@8b9e43f00aff6a69")}</p>
   <label>Партия <select value={supplyKind} onChange={e=>setSupplyKind(e.target.value as DivineSupplyKind)}>
    {Object.entries(supplyNames).map(([kind,name])=><option key={kind} value={kind}>{name}</option>)}
   </select></label>
   <label>Отметка призыва <input value={supplyMarker} onChange={e=>setSupplyMarker(e.target.value)}/></label>
   <label>Минута призыва <input type="number" min="0" value={summonMinute} onChange={e=>setSummonMinute(e.target.value)}/></label>
   <button type="button" disabled={saving||!supplyMarker.trim()||!summonMinute.trim()||!Number.isFinite(Number(summonMinute))||Number(summonMinute)<0}
    onClick={()=>void commit(current=>summonV3Supplies(current,campaignId,supplyMarker.trim(),supplyKind,Number(summonMinute)))}>Записать призыв</button>
   <ul>{divineSupplies.map(b=><li key={b.id}>{b.id} · {supplyNames[b.kind]} · призыв на минуте {b.summonedAt} · пустые исчезают на минуте {b.summonedAt+60} · заполнено {b.filled}</li>)}</ul>
   <label>Призванная тара для этой разделки <select value={supplyId} disabled={saved} onChange={e=>setSupplyId(e.target.value)}>
    <option value="">Обычная тара</option>
    {divineSupplies.filter(b=>b.kind==='paper'&&paperRows.length||b.kind==='vial'&&vialNeeded).map(b=><option key={b.id} value={b.id}>{b.id} · {supplyNames[b.kind]}</option>)}
   </select></label>
   {supplyId&&<><label>Минута заполнения <input type="number" min="0" disabled={saved} value={fillMinute} onChange={e=>setFillMinute(e.target.value)}/></label><p>Доступно в партии: {temporaryStock}</p></>}
  </details>
  {vialNeeded&&<>
   <label className="checkbox-label"><input type="checkbox" checked={vial} disabled={saved} onChange={e=>setVial(e.target.checked)}/>Зачарованный флакон и сбор в первую минуту · PDF133</label>
   <label className="roll-field">Свободные зачарованные флаконы
    <input type="number" min="0" step="1" value={vials} disabled={saved} onChange={e=>setVials(e.target.value)}/>
   </label>
   <button type="button" disabled={saved||saving||!vials.trim()||!Number.isSafeInteger(Number(vials))||Number(vials)<0}
    onClick={()=>void commit(current=>setV3VialStock(current,campaignId,Number(vials)))}>Сохранить запас флаконов</button>
   <p>{vialStock===undefined?privateTable<string>("src/components/BookHarvestV3.tsx#text@a55d7b571702e599"):'Свободная тара в кампании: '+vialStock}</p>
   <p>{privateTable<string>("src/components/BookHarvestV3.tsx#text@709c242d5a923f3b")}</p>
  </>}
  {paperRows.length>0&&<>
   <label className="roll-field">Чистые листы · том III<input type="number" min="0" step="1" value={stock} onChange={e=>setStock(e.target.value)}/></label>
   <button disabled={saving||!stock.trim()||!Number.isSafeInteger(Number(stock))||Number(stock)<0}
    onClick={()=>void commit(current=>updateLine(current,campaignId,{materialId:v3PaperId,materialName:'Духовная бумага · том III',ruleSetId:'hamund-v3',sourceBookId:'hamund-v3-ru',unit:'лист',quantity:Number(stock)}))}>Сохранить запас листов</button>
   <p>Доступно: {paperStock}</p>
   <label className="checkbox-label"><input type="checkbox" checked={paper} disabled={saved} onChange={e=>setPaper(e.target.checked)}/>Сбор бумагой начат в первую минуту</label>
   <label className="checkbox-label"><input type="checkbox" checked={ten} disabled={saved} onChange={e=>setTen(e.target.checked)}/>Завершены 10 минут сбора</label>
   {paperRows.map(row=><label className="roll-field" key={row.id}>Религия: {row.name}{row.repeatSpiritCollection?' · итоги через запятую, СЛ растёт на 2 после успеха':''}
    <input type={row.repeatSpiritCollection?'text':'number'} value={religion[row.id]??''} disabled={saved} onChange={e=>setReligion({...religion,[row.id]:e.target.value})}/>
   </label>)}
  </>}
  <label className="checkbox-label"><input type="checkbox" checked={devourPrey} disabled={saved} onChange={e=>{setDevourPrey(e.target.checked);setTotal('');setGuidedHands(false);}}/>{privateTable<string>("src/components/BookHarvestV3.tsx#text@3013b3fd1bd045fb")}</label>
  {devourPrey&&<p>{privateTable<string>("src/components/BookHarvestV3.tsx#text@64e7db40a5da30bd")}</p>}
  {!devourPrey&&selected.some(row=>row.dc!==null)&&<details>
   <summary>Опасные материалы · необязательное правило · EN PDF 7</summary>
   <p>{privateTable<string>("src/components/BookHarvestV3.tsx#text@4a297741f68dc679")}</p>
   {selected.filter(row=>row.dc!==null).map(row=><label className="checkbox-label" key={row.id}>
    <input type="checkbox" disabled={saved} checked={dangerousRows.includes(row.id)} onChange={e=>setDangerousRows(current=>e.target.checked?[...current,row.id]:current.filter(id=>id!==row.id))}/>{row.name}
   </label>)}
  </details>}
  {canEnterSpell&&<details>
   <summary>Добыча заклинаний · EN PDF 119</summary>
   <p>Порог проверки — ПО {knownChallenge}{privateTable<string>("src/components/BookHarvestV3.tsx#text@2de828410e91ed2e")}</p>
   <label className="checkbox-label"><input type="checkbox" disabled={saved} checked={spellEnabled} onChange={e=>setSpellEnabled(e.target.checked)}/>Записать добытое заклинание</label>
   {spellEnabled&&<>
    <label className="roll-field">Волшебник<input disabled={saved} value={spellCharacter} onChange={e=>setSpellCharacter(e.target.value)}/></label>
    <label className="roll-field">Врождённое заклинание<input disabled={saved} value={spellName} onChange={e=>setSpellName(e.target.value)}/></label>
    <label className="roll-field">Страница статблока Морденкайнена 2018<input type="number" min="1" step="1" disabled={saved} value={spellPage} onChange={e=>setSpellPage(e.target.value)}/></label>
    <label className="checkbox-label"><input type="checkbox" disabled={saved} checked={spellFeature} onChange={e=>setSpellFeature(e.target.checked)}/>У волшебника есть способность «Добыча заклинаний»</label>
    <label className="checkbox-label"><input type="checkbox" disabled={saved} checked={spellInnate} onChange={e=>setSpellInnate(e.target.checked)}/>Мастер подтвердил заклинание в разделе врождённой магии статблока</label>
   </>}
  </details>}
  <label className="checkbox-label"><input type="checkbox" checked={ready} disabled={saved} onChange={e=>setReady(e.target.checked)}/>Туша пригодна, это первая попытка</label>
  <button disabled={saving||saved||!ready||!chosen.length||devourPrey&&(!corpseId.trim()||corpseCondition==='damaged')||muskSelected&&(!muskShelfLife||!muskAge||Number(muskAge)>=Number(muskShelfLife))||venomSelected&&!venomRoll||v3Clockworks.has(monster)&&!corpseId.trim()||spoorSelected&&(!spoorIntact||!spoorDescription.trim()||!corpseId.trim()||corpseCondition==='damaged')||!devourPrey&&ordinary&&(!total.trim()||guidedHands&&(!wisdomModifier.trim()||!Number.isSafeInteger(Number(wisdomModifier))))||!!retryRow&&(!corpseId.trim()||!scavengerTotal.trim())||eidolonRubble&&!statueConfirmed||larvaMage&&!swarmDestroyed||voltaicCore&&!discharge||phoenixShard&&(!investigation.trim()||Number(investigation)<15)||vialNeeded&&!vial||abyssRequired&&!abyss||nineHellsRequired&&!nineHells||gehennaRequired&&!gehenna||discretionary.length>0&&!gmApproved||
    canEnterSpell&&spellEnabled&&!spellReady||!!supplyId&&(!temporaryStock||!(supplyBatch?.kind==='paper'&&paperRows.length||supplyBatch?.kind==='vial'&&vialNeeded))||
    paperRows.length>0&&(!paper||!ten||paperStock+(supplyBatch?.kind==='paper'?temporaryStock:0)<1||!devourPrey&&paperRows.some(row=>!religion[row.id]?.trim()))}
   onClick={async()=>{
    if(await commit(current=>confirmV3Harvest(current,campaignId,operation,rows,{
      monsterId:monster,rowIds:chosen,eidolonStatueConfirmed:statueConfirmed,larvaMageSwarmDestroyed:swarmDestroyed,lightningDischargeAvailableAtDeath:discharge,phoenixInvestigationTotal:investigation.trim()?Number(investigation):undefined,total:total.trim()?Number(total):undefined,firstAttemptConfirmed:ready,slainInAbyss:abyss,slainInNineHells:nineHells,slainInGehenna:gehenna,gmApprovedRows:gmApproved?discretionary.map(row=>row.id):[],
      vial:vialNeeded?{startedWithinMinute:vial}:undefined,
      bloodletterRows:bloodletter?bloodRows.filter(id=>chosen.includes(id)):undefined,
      feyCatcherWeaponKill,
      harvestGiftsSize,
      harvestTimingSize:harvestSize||undefined,
      corpseCondition,
      devourPrey,
      dangerousRows:dangerousRows.filter(id=>chosen.includes(id)),
      ironCobraVenomRoll:venomSelected?Number(venomRoll):undefined,
      corpseFlowerMusk:muskSelected?{shelfLifeDays:Number(muskShelfLife),daysSinceDeath:muskAge.trim()?Number(muskAge):NaN}:undefined,
      steelPredatorSpoor:spoorSelected?{intact:spoorIntact,description:spoorDescription}:undefined,
      guidedHandsWisdomModifier:!devourPrey&&ordinary&&guidedHands?Number(wisdomModifier):undefined,
      corpseId:corpseId.trim()||undefined,
      scavengerRetry:!devourPrey&&retryRow?{rowId:retryRow.id,disadvantageTotal:Number(scavengerTotal)}:undefined,
      skinWalkerRows:skinWalker?skinRows.filter(id=>chosen.includes(id)):undefined,
      paper:paperRows.length?{startedWithinMinute:paper,completedTenMinutes:ten,stock:paperStock,
       totals:Object.fromEntries(paperRows.filter(row=>!row.repeatSpiritCollection).map(row=>[row.id,Number(religion[row.id])])),
       repeatedTotals:Object.fromEntries(paperRows.filter(row=>row.repeatSpiritCollection).map(row=>[row.id,(religion[row.id]??'').split(',').map(value=>value.trim()?Number(value):NaN)]))}:undefined,
    },new Date().toISOString(),supplyId?{id:supplyId,filledAt:fillAt}:undefined,
    canEnterSpell&&spellEnabled?{challengeLabel:knownChallenge,character:spellCharacter,spell:spellName,
      statblockPage:Number(spellPage),featureConfirmed:spellFeature,innateConfirmed:spellInnate}:undefined)))setSaved(true);
   }}>Подтвердить разделку тома III</button>
  {saved&&<><p role="status">Разделка записана в историю.</p><button className="quiet-button" onClick={()=>{
   setOperation(crypto.randomUUID());setSaved(false);setDevourPrey(false);setSpoorIntact(false);setSpoorDescription('');setVenomRoll('');setMuskShelfLife('');setMuskAge('');setReady(false);setTotal('');setInvestigation('');setDischarge(false);setSwarmDestroyed(false);setStatueConfirmed(false);setReligion({});setVial(false);setAbyss(false);setNineHells(false);setGehenna(false);setGmApproved(false);setPaper(false);setTen(false);setStock(String(paperStock));setBloodletter(false);setBloodRows([]);
   setFeyCatcherWeaponKill(false);
   setHarvestGiftsSize(undefined);
   setGuidedHands(false);setWisdomModifier('');
   setCorpseCondition(undefined);
   setAppraisalAdvantage(false);
   setSkinWalker(false);setSkinRows([]);
   setButcher(false);setDarkDeconstruction(false);
   setCorpseId('');
   setVials(vialStock===undefined?'':String(vialStock));setSupplyId('');setFillMinute('');setCorpseAgeHours('');
   setSpellEnabled(false);setSpellName('');setSpellPage('');setSpellFeature(false);setSpellInnate(false);setDangerousRows([]);
   setScavengerRow('');setScavengerTotal('');
  }}>Другая туша</button></>}
 </fieldset>;
}
import {onHarvestTotalMount} from './harvestFocus';
