import {KKitchen} from '../components/KibblesMeals';
import HelianaCooking from '../components/HelianaCooking';
import {isSystemEnabled} from '../features/gameSystems';
import MaterialTrade from '../components/MaterialTrade';
import SystemAccess from '../components/SystemAccess';
import {hasRuleData} from '../privateRuntime/tables';
import PrivateSourceNotice from '../components/PrivateSourceNotice';
import HelianaLabor from '../components/HelianaLabor';
import HelianaTrade, {type ComponentOffer} from '../components/HelianaTrade';
import HelianaSocketing from '../components/HelianaSocketing';
import HelianaEssenceSalvage from '../components/HelianaEssenceSalvage';
import HelianaBroodmotherWorkshop from '../components/HelianaBroodmotherWorkshop';
import HelianaRecipeCatalog from '../components/HelianaRecipeCatalog';
import HelianaWorkshop from '../components/HelianaWorkshop';
import BookWorkshop from '../components/BookWorkshop';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Hammer } from 'lucide-react';
import { materials, recipes } from '../data/demo';
import { byId, harvestForMaterial, sourceName } from '../data/catalog';
import { applyCraft, availability, craftingRules, type CraftInput, type CraftResult } from '../features/engine';
import { useWorkspace } from '../storage/WorkspaceProvider';

function Kitchen({dedicated,params}:{dedicated:boolean;params:URLSearchParams}){
  const {selected}=useWorkspace();
  const kibbles=isSystemEnabled(selected,'kibbles');
  const heliana=isSystemEnabled(selected,'heliana');
  const meal=params.get('kmeal') || undefined;
  const dish=params.get('dish') || undefined;
  const unavailable=!kibbles&&!heliana?'Обе системы кулинарии отключены'
    :meal&&!kibbles?'Кулинария Кибблза отключена'
    :dish&&!heliana?'Кулинария Хелианы отключена':undefined;
  return <>
    {unavailable&&<section className="panel stack">
      <p>{unavailable} для кампании «{selected?.name}».</p>
      <Link className="text-link" to="/systems">Открыть игровые системы</Link>
    </section>}
    {kibbles&&<KKitchen key={'k:'+selected?.id+':'+meal} focus={meal} expanded={dedicated&&!heliana}/>}
    {heliana&&<HelianaCooking key={'h:'+selected?.id+':'+dish} dishId={dish} expanded={!!dish||dedicated&&(!meal||!kibbles)}/>}
  </>;
}

export default function WorkshopPage({ dedicatedActivity }: { dedicatedActivity?: 'cooking' | 'trade' } = {}) {
  const { selected, state, commit, saving } = useWorkspace();
  const [offer,setOffer] = useState<ComponentOffer>();
  useEffect(()=>setOffer(undefined),[selected?.id]);
  const [params, setParams] = useSearchParams();
  const requestedActivity = params.get('activity');
  const requestedRecipe=params.get('helianaRecipe');
  const broodRecipe=requestedRecipe==='broodslinger'||requestedRecipe==='tome-of-living-memories'?requestedRecipe:undefined;
  const activity = dedicatedActivity ?? (
    requestedActivity === 'processing' || requestedActivity === 'cooking' ||
    requestedActivity === 'trade' || requestedActivity === 'heliana' || requestedActivity === 'books'
      ? requestedActivity : params.has('helianaRecipe') ? 'heliana' : 'books'
  );
  const recipeId = params.get('recipe') ?? recipes[0]?.id;
  const recipe = recipes.find(x => x.id === recipeId);
  const item = recipe ? byId.item(recipe.itemId) : undefined;
  const [sessionId, setSessionId] = useState(() => crypto.randomUUID());
  const [rolls, setRolls] = useState<Record<number, number | undefined>>({});
  const [toolsReady, setToolsReady] = useState(false);
  const [timeReady, setTimeReady] = useState(false);
  const [specialReady, setSpecialReady] = useState(false);
  const [result, setResult] = useState<CraftResult>();
  const saved = state.campaigns.some(x => x.history.some(h => h.id === sessionId));
  const status = recipe && selected ? availability(recipe, selected, { materials }) : undefined;
  function reset() { setSessionId(crypto.randomUUID()); setRolls({}); setToolsReady(false); setTimeReady(false); setSpecialReady(false); setResult(undefined); }
  function choose(id: string) { setParams({ recipe: id }); reset(); }
  function input(): CraftInput { return { rolls: Object.entries(rolls).map(([checkIndex, total]) => ({ checkIndex: Number(checkIndex), total })), toolsReady, timeReady, specialReady }; }
  function evaluate() { if (!recipe) return; setResult(craftingRules[recipe.ruleSetId]?.evaluate(recipe, input())); }
  async function confirm() { if (!recipe || !result || !selected || saved || result.outcome === 'incomplete') return; await commit(current => applyCraft(current, selected.id, sessionId, recipe, result, { materials }, new Date().toISOString())); }
  return <div className="page workshop-surface"><span className="eyebrow gold">{dedicatedActivity ? null : 'Создание и обработка'}</span><h1 className="page-title">{dedicatedActivity === 'cooking' ? 'Кухня' : dedicatedActivity === 'trade' ? 'Торговля' : 'Мастерская'}</h1>{!dedicatedActivity && <p className="lead narrow">Проверьте материалы, условия и броски.</p>}
    {!dedicatedActivity && <label className="roll-field">Занятие<select value={activity} onChange={event=>setParams({activity:event.target.value})}><option value="books">Изготовление · Хамунд и Кибблз</option><option value="heliana">Изготовление и зачарование · Heliana</option><option value="processing">Материалы, обработка и разбор</option><option value="cooking">Кулинария</option><option value="trade">Торговля</option></select></label>}
    {!hasRuleData()&&activity!=='books'&&<PrivateSourceNotice/>}{activity==='books'&&<BookWorkshop/>}
    {hasRuleData()&&activity==='cooking'&&<Kitchen params={params} dedicated={dedicatedActivity==='cooking'}/>}
    {activity!=='books'&&activity!=='cooking'&&<SystemAccess system="heliana">{hasRuleData()&&activity==='heliana'&&<>
      {broodRecipe&&<HelianaBroodmotherWorkshop key={params.toString()} initialRecipe={broodRecipe} tier={params.get('tier')} time={params.get('time')}/>}
      <HelianaRecipeCatalog/>
      {!broodRecipe&&<details className="panel"><summary>Особые предметы Праматери</summary><HelianaBroodmotherWorkshop/></details>}
      <details className="panel"><summary>Совместная работа</summary><HelianaLabor/></details></>}
    {hasRuleData()&&activity==='processing'&&<><HelianaWorkshop/><details className="panel"><summary>Установка вставок</summary><HelianaSocketing/></details><details className="panel"><summary>Разбор и извлечение эссенций</summary><HelianaEssenceSalvage/></details></>}{hasRuleData()&&activity==='trade'&&<HelianaTrade key={selected?.id} onOffer={setOffer} expanded={dedicatedActivity==='trade'}/>}</SystemAccess>}{activity==='trade'&&<MaterialTrade returnRecipe={params.get('recipe')??undefined} key={(selected?.id??'')+':'+(params.get('material')??'')+':'+(params.get('quantity')??'')} initialQuantity={params.get('quantity')??undefined} offer={offer} materialId={params.get('material')??undefined}/>}
    {!dedicatedActivity && params.has('recipe') && recipe?.origin === 'demo' && <details className="panel" open><summary>DEMO-мастерская · демонстрационные данные</summary>
    <label className="mobile-recipe-select"><span>РЕЦЕПТ</span><select value={recipeId} onChange={e => choose(e.target.value)}>{recipes.map(x => <option key={x.id} value={x.id}>{x.name.ru}</option>)}</select></label>
    <div className="workshop-layout"><aside className="panel recipe-list"><h2>Выберите рецепт</h2>{recipes.map(x => { const summary = selected ? availability(x, selected, { materials }) : undefined; return <button className={x.id === recipeId ? 'recipe-choice active' : 'recipe-choice'} key={x.id} onClick={() => choose(x.id)}><span><strong>{x.name.ru}</strong><small>{sourceName(x.source.bookId)}</small></span><span className={summary?.materialsReady ? 'status-pill ready' : 'status-pill'}>{summary?.materialsReady ? 'Собрано' : summary?.almostAvailable ? 'Почти' : 'Нужно собрать'}</span></button>; })}</aside>
      <div className="stack">{!recipe ? <div className="panel"><h2>Рецепт не найден</h2><p className="missing">Выберите доступный рецепт из списка.</p></div> : <>
        <section className="panel workshop-summary"><span className="eyebrow gold">РЕЦЕПТ · DEMO</span><h2>{item?.name.ru ?? 'Предмет не найден'}</h2><div className="card-tags">{item?.rarity && <span className="rarity">{item.rarity}</span>}<span>{sourceName(recipe.source.bookId)}</span></div><div className="facts-grid"><div><small>СТОИМОСТЬ</small><strong>{recipe.cost ? `${recipe.cost.amount} ${recipe.cost.currency}` : 'Не указана'}</strong></div><div><small>ВРЕМЯ</small><strong>{recipe.duration ?? 'Не указано'}</strong></div><div><small>ИНСТРУМЕНТЫ</small><strong>{recipe.tools.join(', ') || 'Не указаны'}</strong></div></div><Link className="text-link" to={`/recipes/${recipe.id}`}>Открыть карточку рецепта <ArrowRight size={15}/></Link></section>
        <section className="panel"><h2>Материалы</h2>{!selected && <p className="missing">Выберите кампанию для расчёта имеющихся материалов.</p>}{recipe.ingredients.map((ingredient, index) => { const material = byId.material(ingredient.materialId); const need = status?.needs[index]; const sources = material ? harvestForMaterial(material.id) : []; return <div className="workshop-need" key={ingredient.materialId}><div className="need-main"><div><Link to={`/materials/${ingredient.materialId}`}><strong>{material?.name.ru ?? 'Материал не найден'}</strong></Link><small>{material?.rarity ?? 'Редкость не указана'} · {ingredient.unit}</small></div><span className={need?.missing === 0 ? 'status-pill ready' : 'status-pill'}>{need?.reason ? need.reason : `${need?.available ?? '—'} / ${need?.required ?? '—'}`}</span></div>{need?.missing !== undefined && need.missing > 0 && <p className="missing">Не хватает {need.missing} {ingredient.unit}</p>}{sources.length > 0 && <div className="source-links">{sources.map(entry => { const monster = byId.monster(entry.monsterId); return monster ? <Link key={entry.id} to={`/monsters/${monster.id}`}>Добыть: {monster.name.ru} →</Link> : <span key={entry.id} className="broken-link">Источник не найден</span>; })}</div>}</div>; })}<div className="readiness">{status?.materialsReady ? 'Материалы собраны. Проверьте условия и броски.' : status?.almostAvailable ? 'Рецепт почти доступен: не хватает одного вида материала.' : 'До изготовления нужно собрать материалы.'}</div></section>
        <section className="panel"><div className="action-panel-head"><div><span className="eyebrow gold">ПРОВЕДЕНИЕ КРАФТА</span><h2>Проверки и результат</h2></div><Hammer size={23} color="#c7a268"/></div><p className="rule-note">DEMO-правило: все проверки должны достичь СЛ. При успехе материалы списываются только после подтверждения. При провале материалы сохраняются; попытка занимает указанное время. Это не книжная механика.</p><div className="check-controls craft-conditions"><label className="checkbox-label"><input type="checkbox" checked={toolsReady} onChange={e => { setToolsReady(e.target.checked); setResult(undefined); }}/><span>Инструменты готовы</span></label><label className="checkbox-label"><input type="checkbox" checked={timeReady} onChange={e => { setTimeReady(e.target.checked); setResult(undefined); }}/><span>Время выделено: {recipe.duration ?? 'не указано'}</span></label>{recipe.specialConditions?.length ? <label className="checkbox-label"><input type="checkbox" checked={specialReady} onChange={e => { setSpecialReady(e.target.checked); setResult(undefined); }}/><span>Особые условия выполнены</span></label> : null}</div>{recipe.checks.length ? recipe.checks.map((check, index) => <label className="roll-field" key={index}><span>{check.skill} · СЛ {check.dc ?? 'не указана'}</span><input aria-label={`Итог проверки: ${check.skill}`} type="number" value={rolls[index] ?? ''} onChange={e => { setRolls(current => ({ ...current, [index]: e.target.value === '' ? undefined : Number(e.target.value) })); setResult(undefined); }}/></label>) : <p className="missing">Броски по этому DEMO-рецепту не предусмотрены.</p>}<div className="action-row"><button className="action-button" onClick={evaluate} disabled={!status?.canAttempt || saved}>Рассчитать результат</button><button className="quiet-button" onClick={reset}>Отменить попытку</button></div>{!status?.canAttempt && !saved && <p className="missing">Для попытки нужны все материалы и известные условия рецепта.</p>}{result && <div className="result-box"><strong>{result.outcome === 'success' ? saved ? 'Успех · материалы списаны' : 'Успех · материалы будут списаны' : result.outcome === 'failure' ? 'Провал · материалы сохранятся' : 'Не все условия выполнены'}</strong>{result.reasons.map(x => <p className="missing" key={x}>{x}</p>)}{result.outcome !== 'incomplete' && <button className="action-button" disabled={saved || saving} onClick={() => void confirm()}>{saved ? 'Операция уже сохранена' : 'Подтвердить результат'}</button>}{result.outcome !== 'incomplete' && !saved && <button className="quiet-button" onClick={reset}>Отмена без списания</button>}</div>}</section>
      </>}</div>
    </div></details>}
  </div>;
}
