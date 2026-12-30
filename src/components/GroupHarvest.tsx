import {ranked} from '../encyclopedia/search';
import { v3CorpseKeys } from '../rulesets/hamundV3Corpse';
import { evaluateV3Harvest, type V3HarvestAttempt } from '../rulesets/hamundVol3';
import { confirmV3Harvest } from '../rulesets/hamundV3Inventory';
import { v3Clockworks } from '../rulesets/hamundV3Clockwork';
import type { VerifiedV3Row } from '../private/hamundV3Catalog';
import { v2MaterialId, type V2Catalog } from '../private/hamundV2Catalog';
import { HamundVol2HarvestingRuleSet, hamundV2Demon, hamundV2SupportedMonster, type V2HarvestSize } from '../rulesets/hamundVol2';
import { isHamundV2Hag } from '../rulesets/hamundV2HagDisease';
import { confirmV2Harvest } from '../rulesets/hamundV2Inventory';
import { lineKey } from '../features/engine';
import { transferStock } from '../features/characterStock';
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { availableHarvestCatalog, availableV2Catalog, availableV3HarvestRows } from '../publicData/library';
import type { HarvestCatalog, HarvestRow } from '../private/harvestBatch';
import { HamundHarvestingRuleSet, hamundCollectionMethod } from '../rulesets/bookRules';
import { confirmHamundHarvest } from '../rulesets/hamundInventory';
import { useWorkspace } from '../storage/WorkspaceProvider';
import type { Material } from '../types/catalog';

function supportsGroupHarvest(rows: HarvestRow[]) {
  return rows.length > 0 && rows[0].monsterId !== 'hamund-v1-shambling-mound' && !rows.some(hamundCollectionMethod) &&
    new HamundHarvestingRuleSet().evaluate({
      monsterId: rows[0].monsterId, harvestTotal: 100,
      components: rows.map(row => ({ ...row, conditionSatisfied: true })),
    }).status !== 'blocked';
}

type Corpse = { id: string; monsterId: string; total: string; suitable: boolean; conditions: string[]; size?: V2HarvestSize; adjustment?: -5 | 0 | 5 };

export default function GroupHarvest() {
  const { selected, commit, saving, state } = useWorkspace();
  const [params] = useSearchParams();
  const [catalog, setCatalog] = useState<HarvestCatalog>();
  const [volumeTwo, setVolumeTwo] = useState<V2Catalog>();
  const [volumeThree, setVolumeThree] = useState<VerifiedV3Row[]>([]);
  const [error, setError] = useState('');
  const [creature, setCreature] = useState('');
  const [creatureSearch, setCreatureSearch] = useState('');
  const [collectiveTotal, setCollectiveTotal] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [bonus, setBonus] = useState('0');
  const [allocation, setAllocation] = useState<Record<string, Record<string, string>>>({});
  useEffect(() => setAllocation({}), [selected?.id]);
  const [corpses, setCorpses] = useState<Corpse[]>([]);

  useEffect(() => {
    availableV3HarvestRows().then(setVolumeThree).catch(() => setError('Не удалось загрузить таблицы третьего тома.'));
    availableV2Catalog().then(setVolumeTwo).catch(() => setError('Не удалось загрузить таблицы второго тома.'));
    availableHarvestCatalog().then(setCatalog).catch(() => setError('Не удалось загрузить таблицы разделки.'));
  }, []);

  const { byMonster, supported, groups } = useMemo(() => {
    const byMonster = new Map<string, HarvestRow[]>();
    for (const row of catalog?.harvestEntries ?? []) {
      const rows = byMonster.get(row.monsterId) ?? [];
      rows.push(row);
      byMonster.set(row.monsterId, rows);
    }
    const supported = catalog?.monsters.filter(monster => supportsGroupHarvest(byMonster.get(monster.id) ?? [])) ?? [];
    for (const row of volumeTwo?.records ?? []) {
      const id = row.monsterId;
      const rows = byMonster.get(id) ?? [];
      rows.push({...row, name:{ru:row.name}, quantity:row.quantity ?? 0});
      byMonster.set(id, rows);
    }
    for (const [id] of byMonster) {
      if (!hamundV2SupportedMonster(id) || hamundV2Demon(id) || isHamundV2Hag(id) ||
        /(?:yeth-hound|vargouille|korred)$/.test(id)) continue;
      const original = volumeTwo?.records.filter(row => row.monsterId === id) ?? [];
      if (original.length && original.every(row => row.quantity !== null && !row.enchantedVialRequired &&
        !row.spiritPaperRequired && !/-eyestalk-[1-6]$/.test(row.id))) {
        supported.push({id, name:{ru:original[0].monsterName}});
      }
    }
    const groups = new Map<string, VerifiedV3Row[]>();
    for (const row of volumeThree) {
      const rows = groups.get(row.monsterId) ?? [];
      rows.push(row);
      groups.set(row.monsterId, rows);
    }
    for (const [id, rows] of groups) {
      if (v3Clockworks.has(id) || rows.some(row => row.dc === null || row.container || row.uses || row.collectionPlane)) continue;
      try {
        evaluateV3Harvest(rows,{monsterId:id, rowIds:rows.map(row=>row.id), total:100, firstAttemptConfirmed:true});
      } catch { continue; }
      byMonster.set(id, rows.map(row=>({...row, name:{ru:row.name}, dc:row.dc!})));
      supported.push({id, name:{ru:rows[0].monsterName}});
    }
    return { byMonster, supported, groups };

  }, [catalog, volumeTwo, volumeThree]);
  const search = creatureSearch.trim().toLocaleLowerCase('ru').replaceAll('ё','е');
  const availableCreatures=ranked([...supported].sort((a,b)=>a.name.ru.localeCompare(b.name.ru,'ru')),search,m=>[m.name.ru]);
  const current=supported.find(m=>m.id===creature);
  if(current&&!availableCreatures.includes(current))availableCreatures.push(current);
  const requested = params.get('personalMonster');
  const v2Requested = volumeTwo?.records.find(row => row.monsterId === requested);
  const v3Requested = groups.get(requested ?? '')?.[0];
  const requestedMonster = catalog?.monsters.find(monster => monster.id === requested) ??
    (v2Requested ? {id:v2Requested.monsterId, name:{ru:v2Requested.monsterName}} : v3Requested ? {id:v3Requested.monsterId, name:{ru:v3Requested.monsterName}} : undefined);
  const requiresDetailedForm = !!requestedMonster && !supported.some(monster => monster.id === requestedMonster.id);
  useEffect(() => {
    if (requested && supported.some(monster => monster.id === requested)) setCreature(requested);
  }, [requested, supported]);
  const attempts = corpses.map(corpse => {
    const rows = byMonster.get(corpse.monsterId) ?? [];
    const attempt = {
      monsterId: corpse.monsterId,
      harvestTotal: corpse.total.trim() ? Number(corpse.total) : undefined,
      components: rows.map(row => ({ ...row, conditionSatisfied: corpse.suitable && (!row.conditions || corpse.conditions.includes(row.id)) })),
    };
    const v2 = corpse.monsterId.startsWith('hamund-v2-');
    const v2Attempt = {...attempt, components:attempt.components.filter(row => !corpse.conditions.includes(row.id)),
      unusableRowIds:corpse.conditions, corpsePrerequisitesConfirmed:corpse.suitable, corpseLabel:corpse.id,
      corpseDcAdjustment:corpse.adjustment, harvestSize:corpse.size};
    const v3 = groups.has(corpse.monsterId);
    const v3Attempt: V3HarvestAttempt = {
      monsterId:corpse.monsterId, corpseId:corpse.id, firstAttemptConfirmed:corpse.suitable, total:attempt.harvestTotal,
      harvestTimingSize:corpse.size === 'ordinary' ? 'standard' : corpse.size,
      corpseCondition:corpse.adjustment === 5 ? 'damaged' : corpse.adjustment === -5 ? 'pristine' : undefined,
      rowIds:rows.filter(row=>!corpse.conditions.includes(row.id)).map(row=>row.id),
    };
    if (v3) {
      try {
        const result = evaluateV3Harvest(groups.get(corpse.monsterId)!,v3Attempt);
        return {corpse, rows, name:supported.find(monster=>monster.id===corpse.monsterId)?.name.ru, attempt,
          v2, v2Attempt, v3, v3Attempt, result:{status:'complete' as const, loot:result.loot}};
      } catch {
        return {corpse, rows, name:supported.find(monster=>monster.id===corpse.monsterId)?.name.ru, attempt,
          v2, v2Attempt, v3, v3Attempt, result:{status:'blocked' as const, loot:[]}};
      }
    }
    const result = v2 ? new HamundVol2HarvestingRuleSet().evaluate(v2Attempt) : new HamundHarvestingRuleSet().evaluate(attempt);
    const name = supported.find(monster => monster.id === corpse.monsterId)?.name.ru;
    return { corpse, rows, name, attempt, v2, v2Attempt, v3, v3Attempt, result };
  });
  const pendingCorpses = attempts.filter(({corpse,result,v2,v3}) =>
    result.status === 'blocked' || !corpse.suitable || ((v2 || v3) && !corpse.size));
  const ready = attempts.length > 0 && pendingCorpses.length === 0;
  const selectedCorpses = corpses.filter(corpse=>corpse.monsterId===creature);
  const canRemoveBlank = selectedCorpses.some(corpse=>!corpse.total && !corpse.suitable && !corpse.conditions.length && !corpse.size && !corpse.adjustment);
  function removeBlankCorpse() {
    setCorpses(current => {
      const blank = [...current].reverse().find(corpse=>corpse.monsterId===creature &&
        !corpse.total && !corpse.suitable && !corpse.conditions.length && !corpse.size && !corpse.adjustment);
      return blank ? current.filter(corpse=>corpse!==blank) : current;
    });
  }
  const operationKey = (corpse:Corpse, campaignId:string) => groups.has(corpse.monsterId)
    ? v3CorpseKeys(campaignId, corpse.id).table : corpse.id;
  const saved = corpses.some(corpse => state.campaigns.some(campaign =>
    campaign.history.some(operation => operation.id === operationKey(corpse,campaign.id))));
  const summary = new Map<string, { name: string; unit: string; quantity: number; sourceBookId:string; materialId:string }>();
  if (ready) for (const { result, rows, v2, v3 } of attempts) for (const part of result.loot) {
    const original = v2 ? volumeTwo?.records.find(row => row.id === part.id) : undefined;
    const materialId = original ? v2MaterialId(original) : part.id;
    const ruleSetId = v3 ? 'hamund-v3' : v2 ? 'hamund-v2' : 'hamund-v1';
    const sourceBookId = ruleSetId + '-ru';
    const key = lineKey({materialId, unit:part.unit, ruleSetId, sourceBookId});
    summary.set(key, {
      sourceBookId, materialId, name: rows.find(row => row.id === part.id)!.name.ru, unit: part.unit,
      quantity: (summary.get(key)?.quantity ?? 0) + part.quantity,
    });
  }

  const characters = selected?.characters ?? [];
  const distribution = [...summary].flatMap(([key]) => characters.map(character => ({
    key, characterId: character.id, quantity: Number(allocation[key]?.[character.id] ?? ''),
  })));
  const validDistribution = distribution.every(row => Number.isFinite(row.quantity) && row.quantity >= 0) &&
    [...summary].every(([key, part]) => distribution.filter(row => row.key === key).reduce((total, row) => total + row.quantity, 0) <= part.quantity);

  function update(id: string, patch: Partial<Corpse>) {
    setCorpses(current => current.map(corpse => corpse.id === id ? { ...corpse, ...patch } : corpse));
  }
  async function confirm() {
    if (!ready || !selected || saved || !validDistribution) return;
    const now = new Date().toISOString();
    const transfers = distribution.filter(row => row.quantity > 0).map(row => ({ ...row, id: crypto.randomUUID() }));
    await commit(current => {
      if (current.campaigns.some(campaign => campaign.history.some(operation => corpses.some(corpse => operationKey(corpse,campaign.id) === operation.id)))) return current;
      const harvested = attempts.reduce((next, { corpse, attempt, rows, name, v2, v2Attempt, v3, v3Attempt }) => {
      if (v3) return confirmV3Harvest(next, selected.id, corpse.id, groups.get(corpse.monsterId)!, v3Attempt, now);
      if (v2) return confirmV2Harvest(next, selected.id, corpse.id, v2Attempt, volumeTwo!, now);
      const materials: Material[] = rows.map(row => ({
        id: row.id, name: row.name, origin: 'user-import', source: { bookId: 'hamund-v1-ru', page: row.source.printedPage },
        category: 'Компонент', harvestEntryIds: [row.id], recipeIds: [],
      }));
      return confirmHamundHarvest(next, selected.id, corpse.id, attempt, materials, now, name);
      }, current);
      if (!transfers.length) return harvested;
      return { ...harvested, campaigns: harvested.campaigns.map(campaign => {
        if (campaign.id !== selected.id) return campaign;
        return transfers.reduce((stock, row) => transferStock(stock, {
          id: row.id, from: '', to: row.characterId, quantity: row.quantity, now,
          key: row.key,
        }), campaign);
      }) };
    });
  }
  return <section className="panel stack">
    <h2>Групповая разделка · Хамунд</h2>
    <p>Добавьте побеждённых существ. У каждой туши свой итог проверки.</p>
    <details><summary>Другие таблицы разделки</summary>
      <p>Для особых условий и существ других томов используйте подробную форму.</p>
      <div className="action-row">
        <Link className="quiet-button" to="/harvest?hamundVolume=1">Хамунд I</Link>
        <Link className="quiet-button" to="/harvest?hamundVolume=2">Хамунд II</Link>
        <Link className="quiet-button" to="/harvest?hamundVolume=3">Хамунд III</Link>
      </div>
    </details>
    {requiresDetailedForm && <p>
      Для существа «{requestedMonster?.name.ru}» нужна подробная форма.
      {' '}<Link className="text-link" to={'/harvest?' + new URLSearchParams({hamundVolume:v3Requested ? '3' : v2Requested ? '2' : '1', personalMonster:requestedMonster!.id})}>
        Открыть форму разделки
      </Link>
    </p>}
    {error && <p role="alert">{error}</p>}
    <fieldset disabled={saved || saving}>
      <legend>Добавить существ</legend>
      <label className="roll-field">Найти существо
        <input type="search" value={creatureSearch} onChange={event=>{setCreatureSearch(event.target.value); setCreature('');}}/>
      </label>
      <label className="roll-field">Существо<select value={creature} onChange={event => setCreature(event.target.value)}>
        <option value="">Выберите существо</option>
        {availableCreatures.map(monster => <option key={monster.id} value={monster.id}>{monster.name.ru} · том {monster.id.split('-')[1].slice(1)}</option>)}
      </select></label>
      <label className="roll-field">Количество<input type="number" min="1" max={100-corpses.length} value={quantity} onChange={event => setQuantity(event.target.valueAsNumber || 0)}/></label>
      <button className="action-button" disabled={!creature || !Number.isInteger(quantity) || quantity < 1 || quantity + corpses.length > 100}
        onClick={() => setCorpses(current => [...current, ...Array.from({ length: quantity }, () => ({
          id: crypto.randomUUID(), monsterId: creature, total: '', suitable: false, conditions: [],
        }))])}>Добавить</button>
    </fieldset>
    {selectedCorpses.length > 0 && !saved && <div className="action-row">
      <span>Выбранных существ во встрече: {selectedCorpses.length}</span>
      <button type="button" className="quiet-button" disabled={!canRemoveBlank || saving} onClick={removeBlankCorpse}>Убрать незаполненную тушу</button>
    </div>}
    {pendingCorpses.length > 0 && !saved && <p role="status">
      Осталось заполнить или подтвердить: {pendingCorpses.length} из {corpses.length}.
    </p>}
    {corpses.length > 0 && <fieldset disabled={saved || saving}>
      <legend>Броски для туш без введённого итога</legend>
      <label className="roll-field">Общий бонус к проверке<input type="number" step="1" value={bonus} onChange={event => setBonus(event.target.value)}/></label>
      <button className="quiet-button" disabled={!bonus.trim() || !Number.isSafeInteger(Number(bonus)) || !corpses.some(corpse => !corpse.total.trim())}
        onClick={() => setCorpses(current => current.map(corpse => corpse.total.trim() ? corpse : {
          ...corpse, total: String(1 + Math.floor(Math.random() * 20) + Number(bonus)),
        }))}>Бросить к20 отдельно за каждую тушу</button>
      <p>Итог можно исправить вручную, если условия броска отличаются.</p>
      <details>
        <summary>Заполнить одинаковые итоги вручную</summary>
        <p>Используйте, если у нескольких туш фактически один и тот же итог. Уже заполненные проверки сохраняются.</p>
        <label className="roll-field">Итог для незаполненных проверок
          <input type="number" step="1" value={collectiveTotal} onChange={event=>setCollectiveTotal(event.target.value)}/>
        </label>
        <button type="button" className="quiet-button"
          disabled={!collectiveTotal.trim() || !Number.isSafeInteger(Number(collectiveTotal)) || !corpses.some(corpse=>!corpse.total.trim())}
          onClick={()=>setCorpses(current=>current.map(corpse=>corpse.total.trim()?corpse:{...corpse,total:collectiveTotal}))}>
          Заполнить пустые итоги
        </button>
      </details>
    </fieldset>}
    {attempts.map(({corpse, name, rows, v2, v3}, index) => <fieldset key={corpse.id} disabled={saved || saving}>
      <legend>{index + 1}. {name}</legend>
      <label className="roll-field">Итог проверки<input type="number" value={corpse.total} onChange={event => update(corpse.id, {total:event.target.value})}/></label>
      <label className="checkbox-label"><input type="checkbox" checked={corpse.suitable} onChange={event => update(corpse.id, {suitable:event.target.checked})}/>Туша пригодна, общие условия соблюдены</label>
      {(v2 || v3) && <>
        <label className="roll-field">Размер туши<select value={corpse.size ?? ''} onChange={event => update(corpse.id,{size:(event.target.value || undefined) as V2HarvestSize | undefined})}>
          <option value="">Выберите размер</option><option value="ordinary">Обычный</option><option value="huge">Огромный</option><option value="gargantuan">Громадный</option>
        </select></label>
        <label className="roll-field">Поправка к сложности<select value={corpse.adjustment ?? 0} onChange={event => update(corpse.id,{adjustment:Number(event.target.value) as -5 | 0 | 5})}>
          <option value="-5">−5</option><option value="0">Без поправки</option><option value="5">+5</option>
        </select></label>
      </>}
      {(v2 || v3) && rows.length > 1 && <details><summary>Непригодные части</summary>
        {rows.map(row => <label className="checkbox-label" key={row.id}>
          <input type="checkbox" checked={corpse.conditions.includes(row.id)} onChange={event => update(corpse.id,{
            conditions:event.target.checked ? [...corpse.conditions,row.id] : corpse.conditions.filter(id => id !== row.id),
          })}/>{row.name.ru}
        </label>)}
      </details>}
      {rows.filter(row => !v2 && !v3 && row.conditions).map(row => <label className="checkbox-label" key={row.id}>
        <input type="checkbox" checked={corpse.conditions.includes(row.id)} onChange={event => update(corpse.id, {
          conditions: event.target.checked ? [...corpse.conditions, row.id] : corpse.conditions.filter(id => id !== row.id),
        })}/>{row.name.ru} · {row.conditions}
      </label>)}
      <button className="quiet-button" onClick={() => setCorpses(current => current.filter(row => row.id !== corpse.id))}>Убрать тушу</button>
    </fieldset>)}
    {ready && <div aria-live="polite"><h3>Добыча за встречу</h3>
      {summary.size ? <ul>{[...summary].map(([id, part]) => <li key={id}>
        {saved ? <Link className="text-link" to={'/materials?entry=' + encodeURIComponent(part.materialId)}>{part.name}</Link> : <strong>{part.name}</strong>}
        {' · '}{part.quantity} {part.unit}<small> · Хамунд, том {part.sourceBookId.split('-')[1].slice(1)}</small>
        {!saved && characters.length > 0 && <details>
          <summary>Распределить между персонажами</summary>
          {characters.map(character => <label className="roll-field" key={character.id}>{character.name}
            <input type="number" min="0" max={part.quantity} step="any" disabled={saving}
              value={allocation[id]?.[character.id] ?? ''} onChange={event => {
                const value = event.target.value;
                setAllocation(current => ({ ...current, [id]: { ...current[id], [character.id]: value } }));
              }}/>
          </label>)}
          <p>Остаток поступит в общий запас.</p>
        </details>}
      </li>)}</ul> : <p>Добычи нет.</p>}
      {!validDistribution && <p role="alert">Распределите только то количество, которое удалось добыть.</p>}
    </div>}
    {corpses.length > 0 && <div className="action-row">
      <button className="action-button" disabled={!ready || !validDistribution || !selected || saved || saving} onClick={() => void confirm()}>{saved ? 'Встреча сохранена' : 'Подтвердить добычу'}</button>
      {saved && <Link className="quiet-button" to="/inventory">Открыть запасы кампании</Link>}
      {saved && <button className="quiet-button" onClick={() => { setCorpses([]); setAllocation({}); setCollectiveTotal(''); }}>Новая встреча</button>}
    </div>}
  </section>;
}
