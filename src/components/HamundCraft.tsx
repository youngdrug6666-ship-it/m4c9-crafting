import {ranked} from '../encyclopedia/search';
import {availableHamundRecipes as listHamundRecipes,availableHarvestCatalog as loadHarvestCatalog} from '../publicData/library';
import { privateTable } from "../privateRuntime/tables";
import {hamundCraftUseWarnings} from '../rulesets/sourceCorrections';
import {useEffect,useState} from 'react';
import {Link,useSearchParams} from 'react-router-dom';
import {importHamundRecipes,parseHamundRecipeBatch,type HamundRecipe} from '../private/hamundRecipes';
import {type HarvestCatalog} from '../private/harvestBatch';
import {useWorkspace} from '../storage/WorkspaceProvider';
import {evaluateHamundCraft,confirmHamundCraft,type HamundCraftAttempt} from '../rulesets/hamundCraftInventory';
import {saveDiskBackup} from '../private/sessionBackup';
import {reviewedStockPart} from '../rulesets/hamundStockCraft';
export const hamundRarityNames:Record<string,string>=privateTable<Record<string,string>>("src/components/HamundCraft.tsx#hamundRarityNames@5194efbecec7");
export const hamundProfessionNames:Record<string,string>=privateTable<Record<string,string>>("src/components/HamundCraft.tsx#hamundProfessionNames@3f8a514b307e");
const tools:Record<string,string>=privateTable<Record<string,string>>("src/components/HamundCraft.tsx#tools@a32936bc86b7");
const qualifications:Record<string,string>=privateTable<Record<string,string>>("src/components/HamundCraft.tsx#qualifications@af4137aadadd");
const number=(text:string)=>text.trim()===''?undefined:Number(text);
export default function HamundCraft({manageSources = false}: {manageSources?: boolean} = {}){
 const {state,selected,commit,saving}=useWorkspace();const [params,setParams]=useSearchParams();const requested=params.get('hamundRecipe');
 const [catalog,setCatalog]=useState<HamundRecipe[]>([]);const [harvest,setHarvest]=useState<HarvestCatalog>();const [recipeId,setRecipeId]=useState('');
 const [query,setQuery]=useState('');const [held,setHeld]=useState(false);const [error,setError]=useState('');const [notice,setNotice]=useState('');
 const [id,setId]=useState(()=>crypto.randomUUID());const [proficient,setProficient]=useState(false);const [slot,setSlot]=useState(false);const [patron,setPatron]=useState(false);
 const [workshop,setWorkshop]=useState(false);const [special,setSpecial]=useState(false);const [paid,setPaid]=useState(false);const [weeks,setWeeks]=useState('');
 const [mastery,setMastery]=useState(false);const [bonus,setBonus]=useState('');const [deduct,setDeduct]=useState(false);const [value,setValue]=useState('');const [npc,setNpc]=useState(false);const [fee,setFee]=useState('');
 const [choice,setChoice]=useState('');const [choiceConfirmed,setChoiceConfirmed]=useState(false);
 function reset(){setId(crypto.randomUUID());setProficient(false);setSlot(false);setPatron(false);setWorkshop(false);setSpecial(false);setPaid(false);setWeeks('');setMastery(false);setBonus('');setDeduct(false);setValue('');setNpc(false);setFee('');setChoice('');setChoiceConfirmed(false);}
 useEffect(()=>{let active=true;Promise.all([listHamundRecipes(),loadHarvestCatalog()]).then(([recipes,parts])=>{if(!active)return;setCatalog(recipes);setHarvest(parts);const r=recipes.find(r=>r.id===requested)??recipes[0];setRecipeId(r?.id??'');if(r?.status==='blocked')setHeld(true);}).catch(e=>setError(String(e)));return()=>{active=false;};},[requested]);
 useEffect(()=>{reset();},[selected?.id,recipeId]);
 const recipe=catalog.find(r=>r.id===recipeId);const record=selected?.history.find(h=>h.id===id);const saved=!!record;
 const filtered=ranked(catalog.filter(r=>held||r.status==='available'),query,r=>[r.name,r.variant,r.ingredients.map(i=>i.name).join(' ')]);
 const profession=recipe?.profession??'';
 const stockPart=recipe?.status==='available' ? reviewedStockPart(recipe.id) : undefined;
 const attempt:HamundCraftAttempt={artisan:{toolProficiencies:proficient&&tools[profession]?[tools[profession]]:[],skillProficiencies:proficient?(profession==='artificer'?['arcana']:profession==='wonderworker'?['religion']:[]):[],hasSpellSlot:slot,deityOrPatronFollower:patron,proficiencyBonus:number(bonus)},workshopConfirmed:workshop,specialConditionsConfirmed:special,expensesPaidConfirmed:paid,completedWorkweeks:number(weeks),optionalMastery:mastery,deductBaseMaterialValue:deduct,baseMaterialValueGp:number(value),npc,npcFeeGp:number(fee),itemChoice:choice,itemChoiceConditionConfirmed:choiceConfirmed};
 const result=recipe?evaluateHamundCraft(recipe,state,selected?.id??'',attempt):undefined;
 async function load(file?:File){if(!file)return;try{const batch=parseHamundRecipeBatch(await file.text());const parts=await loadHarvestCatalog();const report=await importHamundRecipes(batch,parts);setCatalog(await listHamundRecipes());setHarvest(parts);setRecipeId(batch.recipes.find(r=>r.status==='available')?.id??batch.recipes[0].id);reset();setNotice(`Хамунд: добавлено ${report.added}; уже было ${report.unchanged}${report.corrected?`; исправлено ${report.corrected}`:""}`);setError('');await saveDiskBackup();}catch(e){setError(String(e));}}
 async function confirm(){if(!selected||!recipe||saved)return;await commit(current=>confirmHamundCraft(current,selected.id,id,recipe,attempt,harvest,new Date().toISOString()));}
 if (manageSources) return <><section className="panel stack">
    <h2>Импорт таблиц</h2>
<details className="panel"><summary>Свои данные · необязательно</summary><label className="roll-field">Проверенный пакет крафта Хамунда<input aria-label="Проверенный пакет крафта Хамунда" type="file" accept=".json" onChange={e=>{const f=e.target.files?.[0];e.target.value='';void load(f);}}/></label></details>
    <p>После импорта откройте бестиарий или мастерскую.</p>
  </section>{error && <p role="alert">{error}</p>}{notice && <p role="status">{notice}</p>}</>;
  return <section className="panel"><h2>Изготовление · Хамунд, том I</h2>
  {manageSources && <details className="panel"><summary>Свои данные · необязательно</summary><label className="roll-field">Проверенный пакет крафта Хамунда<input aria-label="Проверенный пакет крафта Хамунда" type="file" accept=".json" onChange={e=>{const f=e.target.files?.[0];e.target.value='';void load(f);}}/></label></details>}
  {notice&&<p role="status">{notice}</p>}{error&&<p role="alert">{error}</p>}
  <p>Доступно для изготовления: {catalog.filter(r=>r.status==='available').length}. Ожидают механики или источника: {catalog.filter(r=>r.status==='blocked').length}.</p>
  <label className="roll-field">Поиск рецептов Хамунда<input type="search" aria-label="Поиск рецептов Хамунда" value={query} onChange={e=>setQuery(e.target.value)}/></label>
  <label className="checkbox-label"><input type="checkbox" checked={held} onChange={e=>setHeld(e.target.checked)}/>Показать заблокированные рецепты</label>
  <label className="roll-field">Предмет и вариант Хамунда<select aria-label="Предмет и вариант Хамунда" value={filtered.some(r=>r.id===recipeId)?recipeId:''} onChange={event => {
      const next = event.target.value;
      if (!next) return;
      setRecipeId(next);
      if (!manageSources && next !== params.get('hamundRecipe')) {
        setParams(current => {
          const updated = new URLSearchParams(current);
          updated.set('craftSystem','hamund');
          updated.set('hamundRecipe',next);
          return updated;
        });
      }
    }}><option value="">Выберите предмет</option>{filtered.map(r=><option key={r.id} value={r.id}>{r.name}{r.variant?' · '+r.variant:''}{r.status==='blocked'?' · заблокировано':''}</option>)}</select></label>
  {recipe&&<><h3>{recipe.name}{recipe.variant?' · '+recipe.variant:''}</h3><p><strong>{hamundRarityNames[recipe.rarity??'']??'Редкость не установлена'}</strong> · Хамунд, том1 · PDF{recipe.pdfPage} / печатная{recipe.printedPage} · {hamundProfessionNames[profession]??'Профессия не установлена'}</p>
  <Link className="text-link" to={`/recipes?entry=${encodeURIComponent(recipe.id)}`}>Предмет, рецепт и источники компонентов →</Link>
  {recipe.status==='blocked'&&<p role="alert" className="missing">Изготовление заблокировано: {recipe.blockedReason}</p>}
  <p>Оригинальное требование: {recipe.requirementOriginal}</p>{hamundCraftUseWarnings(recipe).map((warning,i)=><p className="missing" key={'use-warning-'+i}>{warning}</p>)}{recipe.notes.map((note,i)=><p key={i} className="note">{note}</p>)}
  <h3>Компоненты кампании</h3>{result?.availability.map(i=>{const monster=harvest?.monsters.find(m=>m.id===harvest.harvestEntries.find(r=>r.id===i.materialId)?.monsterId);return <div className="workshop-need" key={i.materialId}><Link to={`/materials?entry=${encodeURIComponent(i.materialId)}`}><strong>{i.name}</strong></Link><p>Нужно {i.quantity} {i.unit} · имеется {i.held??'кампания не выбрана'} · не хватает {i.missing??'неизвестно'}</p>{stockPart?<><Link className="text-link" to={'/monsters?entry='+stockPart.donor.id}>{stockPart.donor.name} · условия добычи</Link><p>Разделку проводит мастер. <Link className="text-link" to={'/inventory?material='+encodeURIComponent(i.materialId)}>Записать полученный трофей</Link></p></>:monster?<Link className="text-link" to={`/harvest?personalMonster=${monster.id}`}>Добыть: {monster.name.ru} →</Link>:<p className="missing">Подтверждённый источник добычи не найден.</p>}</div>;})}
  <h3>Требования изготовления</h3><p><strong>Время: {result?.calculation.workweeks??'не установлено'} раб. нед. · Затраты: {result?.calculation.craftingCostGp??'не установлены'} зм</strong></p>
  <p>{privateTable<string>("src/components/HamundCraft.tsx#text@848d5527b11f2ebe")}</p>
  <fieldset disabled={saved||saving||recipe.status==='blocked'} style={{border:0,padding:0,minWidth:0}}>
   <label className="checkbox-label"><input type="checkbox" checked={proficient} onChange={e=>setProficient(e.target.checked)}/>{qualifications[profession]??'Профессия не подтверждена'} · PDF148–149</label>
   {['artificer','wonderworker'].includes(profession)&&<label className="checkbox-label"><input type="checkbox" checked={slot} onChange={e=>setSlot(e.target.checked)}/>Есть доступ хотя бы к одной ячейке заклинания</label>}
   {profession==='wonderworker'&&<label className="checkbox-label"><input type="checkbox" checked={patron} onChange={e=>setPatron(e.target.checked)}/>Последователь божества или потустороннего покровителя</label>}
   {recipe.itemChoice&&<><label className="roll-field">{recipe.itemChoice.label.replace('простоего','простого').replace('боевоего','боевого')}{recipe.itemChoice.options?<select aria-label="Выбранный вид изделия Хамунда" value={choice} onChange={e=>{setChoice(e.target.value);setChoiceConfirmed(false);}}><option value="">Выберите вид оружия</option>{recipe.itemChoice.options.map(o=><option key={o} value={o}>{o}</option>)}</select>:<input aria-label="Выбранный вид изделия Хамунда" maxLength={120} value={choice} onChange={e=>{setChoice(e.target.value);setChoiceConfirmed(false);}}/>}</label><label className="checkbox-label"><input type="checkbox" checked={choiceConfirmed} onChange={e=>setChoiceConfirmed(e.target.checked)}/>{recipe.itemChoice.condition}</label></>}
   <label className="checkbox-label"><input type="checkbox" checked={workshop} onChange={e=>setWorkshop(e.target.checked)}/>Подходящие помещение, инструменты и оборудование подтверждены мастером</label>
   <label className="checkbox-label"><input type="checkbox" checked={special} onChange={e=>setSpecial(e.target.checked)}/> {stockPart?`Мастер подтвердил получение трофея «${stockPart.ingredient.name}» и особые условия изготовления`:'Пригодность компонентов и особые условия изготовления проверены'}</label>
   <label className="checkbox-label"><input type="checkbox" checked={mastery} onChange={e=>setMastery(e.target.checked)}/>Опциональное мастерство ремесленника · PDF148</label>
   {mastery&&<label className="roll-field">Бонус мастерства ремесленника<input aria-label="Бонус мастерства Хамунда" type="number" value={bonus} onChange={e=>setBonus(e.target.value)}/></label>}
   <label className="checkbox-label"><input type="checkbox" checked={deduct} onChange={e=>{setDeduct(e.target.checked);setPaid(false);}}/>Вычесть подтверждённую стоимость базовых компонентов · PDF147</label>
   {deduct&&<label className="roll-field">Стоимость предоставленных базовых компонентов, зм<input aria-label="Стоимость базовых компонентов Хамунда" type="number" min="0" step="any" value={value} onChange={e=>{setValue(e.target.value);setPaid(false);}}/></label>}
   <label className="checkbox-label"><input type="checkbox" checked={npc} onChange={e=>{setNpc(e.target.checked);setPaid(false);}}/>Изготавливает нанятый NPC; оплата его услуг отдельно</label>
   {npc&&<label className="roll-field">Плата NPC, зм<input aria-label="Плата NPC Хамунда" type="number" min="0" step="any" value={fee} onChange={e=>{setFee(e.target.value);setPaid(false);}}/></label>}
   <label className="checkbox-label"><input type="checkbox" checked={paid} onChange={e=>setPaid(e.target.checked)}/>Оплата указанных затрат и услуг NPC подтверждена мастером; кошелёк не списывается автоматически</label>
   <label className="roll-field">Завершено рабочих недель<input aria-label="Завершено рабочих недель Хамунда" type="number" min="0" step="any" value={weeks} onChange={e=>setWeeks(e.target.value)}/></label>
  </fieldset>
  {saved?<p role="status">Изготовлено: {record.craftedResult?.name}. Компоненты списаны, предмет и история сохранены.</p>:<div role="status">{result?.status==='ready'?'Готово к подтверждению':'Изготовление пока недоступно'}{result?.issues.map((issue,i)=><p className="missing" key={i}>{issue}</p>)}</div>}
  <button className="action-button" disabled={saved||saving||!selected||result?.status!=='ready'} onClick={()=>void confirm()}>Подтвердить изготовление Хамунда</button>
  <button className="quiet-button" disabled={saved||saving} onClick={reset}>Отмена крафта Хамунда</button>{saved&&<><button className="quiet-button" onClick={reset}>Новая попытка Хамунда</button><Link className="text-link" to="/inventory">Изготовленный предмет и история →</Link></>}
  </>}
 </section>;
}
