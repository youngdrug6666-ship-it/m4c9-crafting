import {HarvestDie} from './CheckRoll';
import {availableV2Recipes as listV2Recipes,availableV2Catalog as loadV2Catalog} from '../publicData/library';
import { privateTable } from "../privateRuntime/tables";
import HamundV2Appraisal from './HamundV2Appraisal';
import HamundV2SpellReference from './HamundV2SpellReference';
import {setV2SpiritPaperStock,v2SpiritPaperStock} from '../rulesets/hamundV2SpiritPaper';
import {type V2Recipe} from '../private/hamundV2Recipes';
import {hamundV2Demon,hamundV2SupportedMonster} from '../rulesets/hamundVol2';
import {useEffect,useState} from 'react';
import {Link,useSearchParams} from 'react-router-dom';
import {parseV2Catalog,importV2Catalog,v2MaterialId,v2MaterialCount,v2PriceLabel,v2WeightLabel,type V2Catalog} from '../private/hamundV2Catalog';
import {saveDiskBackup} from '../private/sessionBackup';
import {useWorkspace} from '../storage/WorkspaceProvider';
import {v2EyestalkDie,v2ComponentMinutes,type V2HarvestSize} from '../rulesets/hamundVol2';
import {isHamundV2Hag,hagDiseaseSaveDc,latestHagCases,recordHagDiseaseDay,recordHagIngestion} from '../rulesets/hamundV2HagDisease';
import {confirmV2Harvest} from '../rulesets/hamundV2Inventory';
import CampaignPicker from './CampaignPicker';
export default function BookHarvestV2({ fixedMonsterId, manageSources = false }: { fixedMonsterId?: string; manageSources?: boolean } = {}){
 const [craftRecipes,setCraftRecipes]=useState<V2Recipe[]>([]);useEffect(()=>{listV2Recipes().then(setCraftRecipes).catch(e=>setError(String(e)));},[]);
 const {selected,state,commit,saving}=useWorkspace();const [params]=useSearchParams();const wanted=fixedMonsterId ?? params.get('personalMonster');
 const [catalog,setCatalog]=useState<V2Catalog>();const [monster,setMonster]=useState('');const [error,setError]=useState('');const [notice,setNotice]=useState('');const [importing,setImporting]=useState(false);
 const [originalSwarmSize,setOriginalSwarmSize]=useState<number>();
 const [lastRatConfirmed,setLastRatConfirmed]=useState(false);
 const [remainingFlails,setRemainingFlails]=useState<number>();
 const [dangerous,setDangerous]=useState('');
 const [harvestSize,setHarvestSize]=useState<V2HarvestSize|''>('');
 const [selection,setSelection]=useState<Record<string,'skip'|'unusable'>>({});
 const [corpseAdjustment,setCorpseAdjustment]=useState<-5|0|5>(0);
 const [corpseLabel,setCorpseLabel]=useState("");
 const [restoredFrom,setRestoredFrom]=useState("");
 const [hands,setHands]=useState(false);const [handsSlot,setHandsSlot]=useState("1");const [handsCr,setHandsCr]=useState("");
 const [ingestion,setIngestion]=useState<{id:string;character:string;total:string}>();
 const [abyss,setAbyss]=useState(false);const [paperSelected,setPaperSelected]=useState(false);const [paperMinute,setPaperMinute]=useState(false);const [paperTen,setPaperTen]=useState(false);const [religion,setReligion]=useState<Record<string,number>>({});const [paperCount,setPaperCount]=useState('0');const paperStock=v2SpiritPaperStock(state,selected?.id??'');useEffect(()=>setPaperCount(String(paperStock)),[paperStock,selected?.id]);const [coldIron,setColdIron]=useState(false);const [silverTools,setSilverTools]=useState(false);const [roll,setRoll]=useState<number>();const [eyeRoll,setEyeRoll]=useState<number>();const [hagSave,setHagSave]=useState<number>();const [hagCharacter,setHagCharacter]=useState("");const [dailySaves,setDailySaves]=useState<Record<string,string>>({});const [ready,setReady]=useState(false);const [special,setSpecial]=useState(false);const [vial,setVial]=useState(false);const [minute,setMinute]=useState(false);const [id,setId]=useState(()=>crypto.randomUUID());
 function reset(){setCorpseLabel("");setDangerous('');setHarvestSize('');setSelection({});setCorpseAdjustment(0);setRestoredFrom("");setHands(false);setHandsSlot("1");setHandsCr("");setIngestion(undefined);setOriginalSwarmSize(undefined);setLastRatConfirmed(false);setRemainingFlails(undefined);setPaperSelected(false);setPaperMinute(false);setPaperTen(false);setReligion({});setAbyss(false);setColdIron(false);setSilverTools(false);setId(crypto.randomUUID());setRoll(undefined);setHagSave(undefined);setHagCharacter("");setEyeRoll(undefined);setReady(false);setSpecial(false);setVial(false);setMinute(false);setError('');}
 useEffect(()=>{loadV2Catalog().then(c=>{setCatalog(c);setMonster(wanted ?? c?.records[0]?.monsterId ?? '');}).catch(e=>setError(String(e)));},[wanted]);
 useEffect(()=>{reset();},[monster,selected?.id]);
 const retryOptions=selected?.history.filter(h=>h.kind==='harvest'&&h.subjectId===monster&&
  h.hamundV2Harvest?.retryableRowIds.length&&!selected.history.some(x=>x.hamundV2Harvest?.restoredFrom===h.id))??[];
 const original=retryOptions.find(h=>h.id===restoredFrom);
 const rows=catalog?.records.filter(r=>r.monsterId===monster&&
  (!original||original.hamundV2Harvest?.retryableRowIds.includes(r.id)))??[];const usableRows=rows.filter(r=>!selection[r.id]);const eyeDie=v2EyestalkDie(usableRows,hands?Infinity:roll===undefined?undefined:roll-corpseAdjustment);const hagExposure=!hands&&isHamundV2Hag(monster)&&roll!==undefined&&usableRows.length>0&&usableRows.every(r=>roll<r.dc!+corpseAdjustment);const names=[...new Map(catalog?.records.map(r=>[r.monsterId,r.monsterName])).entries()];const saved=state.campaigns.some(c=>c.history.some(h=>h.id===id));
 async function load(file?:File){if(!file)return;setImporting(true);setError('');try{const result=await importV2Catalog(parseV2Catalog(await file.text()));setCatalog(result.catalog);setMonster(current=>fixedMonsterId ?? (result.catalog.records.some(r=>r.monsterId===current)?current:result.catalog.records[0].monsterId));setNotice(`Добавлено: ${result.added}; уже было: ${result.unchanged}. Проверка структуры не заменяет сверку по PDF.`);await saveDiskBackup();}catch(e){setError(String(e));}finally{setImporting(false);}}
 async function confirm(){if(!selected||!catalog||saved)return;await commit(current=>confirmV2Harvest(current,selected.id,id,{monsterId:monster,remainingFlails,originalSwarmSize,lastRatConfirmed,spiritPaperCollectionSelected:paperSelected,spiritPaperStartedWithinOneMinute:paperMinute,spiritPaperTenMinutesCompleted:!hands&&paperTen,spiritPaperFiveMinutesCompleted:hands&&paperTen,religionTotals:religion,slainInAbyssConfirmed:abyss,coldIronWingPreservationConfirmed:coldIron,silverOrMagicToolsConfirmed:silverTools,harvestTotal:roll,corpseLabel:corpseLabel||undefined,harvestSize:harvestSize||undefined,unusableRowIds:rows.filter(r=>selection[r.id]==='unusable').map(r=>r.id),skippedRowIds:rows.filter(r=>selection[r.id]==='skip').map(r=>r.id),dangerousRowId:usableRows.some(r=>r.id===dangerous)?dangerous:undefined,corpseDcAdjustment:corpseAdjustment,restoredFrom:restoredFrom||undefined,harvestingHands:hands?{slotLevel:Number(handsSlot),challenge:Number(handsCr)}:undefined,hagDiseaseSaveTotal:hagSave,hagDiseaseCharacter:hagCharacter,eyestalkRoll:eyeRoll,corpsePrerequisitesConfirmed:ready,enchantedVialAvailable:special&&vial,collectionStartedWithinOneMinute:special&&minute},catalog,new Date().toISOString()));}
 if (manageSources) return <><section className="panel stack">
    <h2>Импорт таблиц</h2>
<details className="panel"><summary>Свои данные · необязательно</summary><label className="roll-field">Проверенный пакет разделки тома2<input aria-label="Проверенный пакет разделки тома2" type="file" accept=".json" disabled={importing} onChange={e=>{const f=e.target.files?.[0];e.target.value='';void load(f);}}/></label></details>
    <p>После импорта откройте бестиарий или мастерскую.</p>
  </section>{error && <p role="alert">{error}</p>}{notice && <p role="status">{notice}</p>}</>;
  return <section className="panel"><h2>Разделка по Хамунду · том 2</h2><p>{privateTable<string>("src/components/BookHarvestV2.tsx#text@912f2b2f8f8b2158")}</p><details><summary>Инструменты разделки · PDF85</summary><ul>
 <li>{privateTable<string>("src/components/BookHarvestV2.tsx#text@59dcc1d947e95436")}</li>
 <li>Справочник Хамунда — 50 зм, 5 фнт. Даёт преимущество при оценке туши.</li>
 <li>Зачарованный флакон — 3 зм. Начните сбор в течение первой минуты после смерти.</li>
 <li>{privateTable<string>("src/components/BookHarvestV2.tsx#text@465f3d487779bb5d")}</li>
 </ul></details>{manageSources && <details className="panel"><summary>Свои данные · необязательно</summary><label className="roll-field">Проверенный пакет разделки тома2<input aria-label="Проверенный пакет разделки тома2" type="file" accept=".json" disabled={importing} onChange={e=>{const f=e.target.files?.[0];e.target.value='';void load(f);}}/></label></details>}{notice&&<p role="status">{notice}</p>}{error&&<p role="alert">{error}</p>}{!catalog?<p>Проверенные таблицы тома2 пока не импортированы.</p>:<><p>Сверенных таблиц: {names.length}. Материалов: {v2MaterialCount(catalog)}. Строк разделки: {catalog.records.length}.</p>{!fixedMonsterId && <label className="roll-field">Монстр тома2<select aria-label="Монстр тома2" disabled={importing||saving} value={monster} onChange={e=>setMonster(e.target.value)}>{names.map(([key,name])=><option key={key} value={key}>{name}</option>)}</select></label>}<CampaignPicker/>{rows.some(r=>r.spiritPaperRequired)&&<section className="panel"><h3>Духовная бумага · том2 · PDF85</h3><p>Чистых листов в этой кампании: {paperStock}{privateTable<string>("src/components/BookHarvestV2.tsx#text@57e352d322ee3e6e")}</p><label className="roll-field">Подтверждённый запас чистых листов<input aria-label="Подтверждённый запас бумаги тома2" type="number" min="0" step="1" value={paperCount} disabled={saving} onChange={e=>setPaperCount(e.target.value)}/></label><button className="quiet-button" disabled={saving||!selected||!paperCount.trim()||!Number.isInteger(Number(paperCount))||Number(paperCount)<0} onClick={()=>{if(selected)void commit(current=>setV2SpiritPaperStock(current,selected.id,Number(paperCount)));}}>Сохранить запас бумаги тома2</button><label className="checkbox-label"><input type="checkbox" aria-label="Собирать духовной бумагой тома2" checked={paperSelected} disabled={saved} onChange={e=>setPaperSelected(e.target.checked)}/>Собирать компоненты духовной бумагой</label>{paperSelected&&<>{monster==='hamund-v2-cranium-rat-swarm'&&<>
 <label className="checkbox-label"><input type="checkbox" checked={lastRatConfirmed} disabled={saved} onChange={e=>setLastRatConfirmed(e.target.checked)}/>Подтверждаю, что это последняя крыса стаи · PDF 62</label>
 <label className="roll-field">Исходная численность стаи<input type="number" min="2" step="1" value={originalSwarmSize??''} disabled={saved} onChange={e=>setOriginalSwarmSize(e.target.value===''?undefined:Number(e.target.value))}/></label>
 </>}<label className="checkbox-label"><input type="checkbox" aria-label="Духовная бумага тома2 начата в первую минуту" checked={paperMinute} disabled={saved} onChange={e=>setPaperMinute(e.target.checked)}/>Сбор начат в течение1 минуты после смерти</label><label className="checkbox-label"><input type="checkbox" aria-label={hands?"Завершены пять минут бумаги тома2":"Завершены десять минут бумаги тома2"} checked={paperTen} disabled={saved} onChange={e=>setPaperTen(e.target.checked)}/>Завершены {hands?5:10} минут сбора</label>{!hands&&usableRows.filter(r=>r.spiritPaperRequired).map(r=><label className="roll-field" key={r.id}>Мудрость (Религия): {r.name} · СЛ{r.dc+corpseAdjustment}<input aria-label={`Религия тома2: ${r.name}`} type="number" value={Number.isFinite(religion[r.id])?religion[r.id]:''} disabled={saved} onChange={e=>setReligion(current=>({...current,[r.id]:e.target.value===''?NaN:Number(e.target.value)}))}/></label>)}<p>{privateTable<string>("src/components/BookHarvestV2.tsx#text@c6346ea232ffad54")}</p></>}</section>}{hamundV2Demon(monster)&&<><label className="checkbox-label"><input type="checkbox" aria-label="Демон убит в Бездне" checked={abyss} disabled={saved} onChange={e=>setAbyss(e.target.checked)}/>Демон убит в Бездне · PDF25. На Материальном плане пригодной туши не остаётся.</label><p className="condition">{privateTable<string>("src/components/BookHarvestV2.tsx#text@e4db8cdfd78d4211")}</p></>}{monster==='hamund-v2-vargouille'&&<label className="checkbox-label"><input type="checkbox" aria-label="Крылья быстро срезаны и закреплены холодным железом" checked={coldIron} disabled={saved} onChange={e=>setColdIron(e.target.checked)}/>{privateTable<string>("src/components/BookHarvestV2.tsx#text@b342d31d2223ba16")}</label>}{monster==='hamund-v2-yeth-hound'&&<label className="checkbox-label"><input type="checkbox" aria-label="Посеребрённые или магические инструменты подготовлены" checked={silverTools} disabled={saved} onChange={e=>setSilverTools(e.target.checked)}/>Посеребрённые или магические инструменты подготовлены · PDF22. Требование сохраняется после смерти.</label>}{!hamundV2SupportedMonster(monster)&&<p className="missing">Для этой таблицы нет подтверждённого адаптера тома2. Начисление заблокировано.</p>}{rows.map(r=><div className="workshop-need" key={r.id}><Link to={`/materials/${v2MaterialId(r)}`}>{r.name}</Link><p>СЛ {r.dc+corpseAdjustment}{harvestSize&&!r.spiritPaperRequired?` · ${v2ComponentMinutes(r.dc,harvestSize,hands)} мин на строку`:''} · {r.quantity===null?'сколько сохранилось':r.quantity} {r.unit} · {v2PriceLabel(r)} за единицу · {v2WeightLabel(r)} за единицу · PDF{r.source.pdfPage}/печатная{r.source.printedPage}</p>{Array.isArray(r.sourceNotes)&&r.sourceNotes.map((n,index)=><p className="condition" key={index}>{String(n)}</p>)}{r.spiritPaperRequired&&<p className="condition">{privateTable<string>("src/components/BookHarvestV2.tsx#text@88dd727a61db9877")}{!paperSelected?' Эта строка не будет начислена.':''}</p>}{r.enchantedVialRequired&&<p className="condition">Зачарованный флакон и начало сбора в течение1 минуты — PDF85.{!special?' Эта строка не будет начислена.':''}</p>}{craftRecipes.filter(c=>c.ingredients.some(i=>i.materialId===v2MaterialId(r))).map(c=><Link className="text-link" key={c.id} to={`/recipes/${c.id}`}>{c.blockedReason?'На сверке: ':'Изготовить: '}{c.name} · PDF{c.pdfPage} →</Link>)}{r.craftReferenceOriginal&&!craftRecipes.some(c=>c.ingredients.some(i=>i.materialId===v2MaterialId(r)))&&<p className="missing">Книжный указатель: {r.craftReferenceOriginal}. Рецепт ещё не сверён и не подключён.</p>}</div>)}<p className="missing">{privateTable<string>("src/components/BookHarvestV2.tsx#text@0a94e88ba88aeaf9")}</p>{rows.some(r=>r.enchantedVialRequired)&&<><label className="checkbox-label"><input type="checkbox" aria-label="Собирать компоненты с зачарованным флаконом" checked={special} disabled={saved} onChange={e=>setSpecial(e.target.checked)}/>Собирать компоненты с зачарованным флаконом</label>{special&&<><label className="checkbox-label"><input type="checkbox" aria-label="Зачарованный флакон тома2 подготовлен" checked={vial} disabled={saved} onChange={e=>setVial(e.target.checked)}/>Зачарованный флакон подготовлен · PDF85</label><label className="checkbox-label"><input type="checkbox" aria-label="Сбор тома2 начат в первую минуту" checked={minute} disabled={saved} onChange={e=>setMinute(e.target.checked)}/>Сбор начат в течение1 минуты после смерти · PDF85</label></>}</>}{usableRows.some(r=>r.quantity===null)&&<label className="roll-field">Сохранившиеся цепы · PDF 61<input type="number" min="0" step="1" value={remainingFlails??''} disabled={saved} onChange={e=>setRemainingFlails(e.target.value===''?undefined:Number(e.target.value))}/></label>}{(retryOptions.length>0||restoredFrom)&&<label className="roll-field">Восстановление туши · ритуал 3-го уровня · PDF87
 <select value={restoredFrom} disabled={saved} onChange={e=>{setRestoredFrom(e.target.value);setDangerous('');setSelection({});setHands(false);setCorpseAdjustment(0);setReady(false);setEyeRoll(undefined);setRoll(undefined);}}>
  <option value="">Обычная разделка</option>
  {retryOptions.map(h=><option key={h.id} value={h.id}>{new Date(h.timestamp).toLocaleString('ru-RU')} · осталось строк: {h.hamundV2Harvest!.retryableRowIds.length}</option>)}
  {saved&&restoredFrom&&<option value={restoredFrom}>Повторная попытка записана</option>}
 </select></label>}<details><summary>Выбор компонентов · PDF5–6</summary>
 {rows.filter(row=>!/-eyestalk-[2-6]$/.test(row.id)).map(row=>{
  const stalk=/-eyestalk-1$/.test(row.id);
  const ids=stalk?rows.filter(r=>/-eyestalk-[1-6]$/.test(r.id)).map(r=>r.id):[row.id];
  return <label key={row.id} className="roll-field">{stalk?row.name.split(' · ')[0]:row.name}
   <select value={selection[row.id]??''} disabled={saved} onChange={e=>{
    const choice=e.target.value as ''|'skip'|'unusable';
    const next={...selection};
    for(const id of ids){if(choice)next[id]=choice;else delete next[id];}
    setSelection(next);
   }}>
    <option value="">Попытаться собрать</option>
    <option value="skip">Пропустить по выбору</option>
    <option value="unusable">Часть непригодна</option>
   </select>
  </label>;
 })}
 </details><details><summary>Опциональное правило опасного сбора · PDF7</summary>
 <label className="roll-field">Опасный компонент для отметки в истории
  <select value={usableRows.some(r=>r.id===dangerous)?dangerous:''} disabled={saved} onChange={e=>setDangerous(e.target.value)}>
   <option value="">Без отметки</option>{usableRows.filter(r=>!/-eyestalk-[1-6]$/.test(r.id)).map(r=><option key={r.id} value={r.id}>{r.name}</option>)}
  </select>
 </label>
 <p>При неудаче по этой строке в истории появится отметка. Конкретное последствие определяет мастер.</p>
 </details>{!restoredFrom&&<label className="roll-field">Метка туши (необязательно)
 <input value={corpseLabel} disabled={saved} onChange={e=>setCorpseLabel(e.target.value)}/>
 <small>{privateTable<string>("src/components/BookHarvestV2.tsx#text@686138153c747566")}</small>
 </label>}<label className="roll-field">Размер для расчёта времени · PDF5
 <select value={harvestSize} disabled={saved} onChange={e=>setHarvestSize(e.target.value as V2HarvestSize|'')}>
  <option value="">Не указан</option><option value="ordinary">До большого включительно</option>
  <option value="huge">Огромный</option><option value="gargantuan">Громадный</option>
 </select></label><label className="roll-field">Состояние туши · PDF6
 <select value={corpseAdjustment} disabled={saved||hands} onChange={e=>setCorpseAdjustment(Number(e.target.value) as -5|0|5)}>
  <option value="0">Обычное · без поправки</option>
  <option value="5">Повреждение или разложение · +5 к СП</option>
  <option value="-5">Идеальное состояние · −5 к СП</option>
 </select>
 </label><fieldset className="workshop-need"><legend>Разделывающие Руки · PDF87</legend>
 {restoredFrom?<p>{privateTable<string>("src/components/BookHarvestV2.tsx#text@285e35f8f23a284b")}</p>:<>
  <label className="checkbox-label"><input type="checkbox" checked={hands} disabled={saved} onChange={e=>{setHands(e.target.checked);setPaperTen(false);if(e.target.checked)setCorpseAdjustment(0);}}/>Применить Разделывающие Руки (ритуал 1-го уровня)</label>
  {hands&&<><label className="roll-field">Уровень ячейки (1 для ритуала)<input type="number" min="1" max="9" value={handsSlot} disabled={saved} onChange={e=>setHandsSlot(e.target.value)}/></label>
   <label className="roll-field">Подтверждённый ПО туши (десятичное число)<input type="number" min="0" step="any" value={handsCr} disabled={saved} onChange={e=>setHandsCr(e.target.value)}/></label>
   <p>{privateTable<string>("src/components/BookHarvestV2.tsx#text@143f6fe93c400363")}</p></>}
 </>}
 </fieldset>{!hands&&!saved&&<HarvestDie monster={monster} book="hamund-v2-ru" dcs={usableRows.map(x=>x.dc)} apply={setRoll}/>}<label className="roll-field">Общий итог разделки<input ref={onHarvestTotalMount} data-harvest-total="" aria-label="Общий итог разделки тома2" type="number" value={roll??''} disabled={saved||hands} onChange={e=>setRoll(e.target.value===''?undefined:Number(e.target.value))}/></label><label className="checkbox-label"><input type="checkbox" aria-label="Пригодность туши тома2 и первая попытка подтверждены" checked={ready} disabled={saved} onChange={e=>setReady(e.target.checked)}/>Пригодность туши, условия раздела и первая попытка подтверждены</label>{eyeDie>0&&<label className="roll-field">Тип стебля · бросок 1к{eyeDie}<input type="number" min="1" max={eyeDie} value={eyeRoll??''} disabled={saved} onChange={e=>setEyeRoll(e.target.value===''?undefined:Number(e.target.value))}/></label>}{hagExposure&&<label className="roll-field">Имя персонажа для журнала болезни<input value={hagCharacter} disabled={saved} onChange={e=>setHagCharacter(e.target.value)}/></label>}{hagExposure&&<label className="roll-field">Болезнь карги · Телосложение СЛ {hagDiseaseSaveDc} · PDF30<input type="number" value={hagSave??''} disabled={saved} onChange={e=>setHagSave(e.target.value===''?undefined:Number(e.target.value))}/></label>}<button className="action-button" disabled={!usableRows.length||hands&&(!handsCr.trim()||!handsSlot.trim()||Number(handsCr)>3*Number(handsSlot)||Number(handsSlot)<1||Number(handsSlot)>9)||eyeDie>0&&(!Number.isInteger(eyeRoll)||eyeRoll!<1||eyeRoll!>eyeDie)||hagExposure&&!Number.isFinite(hagSave)||monster==='hamund-v2-cranium-rat-swarm'&&paperSelected&&(!lastRatConfirmed||!Number.isSafeInteger(originalSwarmSize)||originalSwarmSize!<2)||usableRows.some(r=>r.quantity===null)&&(!Number.isSafeInteger(remainingFlails)||remainingFlails!<0)||hamundV2Demon(monster)&&!abyss||(monster==='hamund-v2-yeth-hound'&&!silverTools)||importing||!hamundV2SupportedMonster(monster)||!selected||!ready||usableRows.some(r=>!r.spiritPaperRequired&&(!r.enchantedVialRequired||special))&&!hands&&!Number.isFinite(roll)||!usableRows.some(r=>!r.spiritPaperRequired&&(!r.enchantedVialRequired||special))&&!paperSelected||paperSelected&&(!paperMinute||!paperTen||paperStock<1||!hands&&usableRows.filter(r=>r.spiritPaperRequired).some(r=>!Number.isFinite(religion[r.id])))||saving||saved||special&&(!vial||!minute)} onClick={()=>void confirm()}>{saved?'Добыча тома2 сохранена':'Подтвердить разделку тома2'}</button>{saved&&<button className="quiet-button" onClick={reset}>Другая туша · новая попытка</button>}</>}
 {selected&&<details>
  <summary>Проглатывание жидкости карги · PDF30</summary>
  {ingestion?<div className="workshop-need">
   <label className="roll-field">Персонаж<input value={ingestion.character} onChange={e=>setIngestion({...ingestion,character:e.target.value})}/></label>
   <label className="roll-field">Телосложение СЛ15<input type="number" value={ingestion.total} onChange={e=>setIngestion({...ingestion,total:e.target.value})}/></label>
   <button disabled={saving||!ingestion.character.trim()||!ingestion.total.trim()} onClick={async()=>{
    if(await commit(current=>recordHagIngestion(current,selected.id,ingestion.id,ingestion.character,Number(ingestion.total),new Date().toISOString())))setIngestion(undefined);
   }}>Записать спасбросок</button>
   <button className="quiet-button" onClick={()=>setIngestion(undefined)}>Отмена</button>
  </div>:<button className="quiet-button" onClick={()=>setIngestion({id:crypto.randomUUID(),character:'',total:''})}>Зарегистрировать проглатывание</button>}
 </details>}
 {selected&&latestHagCases(selected.history).map(disease=>{
  const latest=selected.history.find(h=>h.hagDisease?.id===disease.id)!;
  const {state:course}=disease;
  const daily=dailySaves[latest.id]??'';
  const infected=course.phase==='infected';
  return <div className="workshop-need" key={disease.id}>
   <strong>{disease.character} · болезнь карги · PDF30</strong>
   <p>{infected?'Заражён':course.phase==='recovering'?'Восстанавливается':'Выздоровел'} · временных изменений {course.temporaryChanges} · постоянных {course.permanentChanges}</p>
   {infected&&<label className="roll-field">Ежедневный спасбросок Телосложения СЛ15<input type="number" value={daily} onChange={e=>setDailySaves({...dailySaves,[latest.id]:e.target.value})}/></label>}
   {course.phase!=='recovered'&&<button disabled={saving||infected&&!daily.trim()} onClick={()=>{
    const operation=crypto.randomUUID();
    void commit(current=>recordHagDiseaseDay(current,selected.id,disease.id,latest.id,operation,new Date().toISOString(),infected?Number(daily):undefined));
   }}>Подтвердить прошедшие 24 часа</button>}
  </div>;
 })}
<HamundV2Appraisal key={id}/><HamundV2SpellReference/></section>;
}
import {onHarvestTotalMount} from './harvestFocus';
