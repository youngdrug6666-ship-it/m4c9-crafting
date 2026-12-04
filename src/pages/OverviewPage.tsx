import { dishLabels } from '../components/HelianaCooking';
import { helianaDishes, helianaDishKey } from '../rulesets/helianaCooking';
import { groupEquivalentItems } from '../player/itemMatches';
import RecipeReadiness from '../components/RecipeReadiness';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { loadPlayerCatalog, type PlayerRecord } from '../player/catalog';
import { useWorkspace } from '../storage/WorkspaceProvider';
import type { OperationRecord } from '../types/catalog';

const operationNames: Record<OperationRecord['kind'],string> = {harvest:'Добыча',craft:'Изготовление и обработка',transfer:'Передача',trade:'Торговля','material-use':'Использование','hag-disease':'Болезнь карги'};
const outcomeNames = {success:'успех',failure:'провал',partial:'частично'};

const sections = [
  ['items', 'Предметы'], ['monsters', 'Существа'],
  ['materials', 'Материалы'], ['recipes', 'Рецепты'],
] as const;
const actions = [
  ['/harvest', 'Получить добычу после боя'],
  ['/workshop', 'Изготовить предмет'],
  ['/kitchen', 'Приготовить блюдо'],
  ['/trade', 'Купить или продать материалы'],
];
const dishIndex = helianaDishes.map(dish => ({id:helianaDishKey(dish), english:dish.name, name:dishLabels[dish.name] ?? dish.name}));
const normalize = (value: string) => value.trim().toLocaleLowerCase('ru').replaceAll('ё', 'е');

export default function OverviewPage() {
  const { selected } = useWorkspace();
  const [records, setRecords] = useState<PlayerRecord[]>([]);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    loadPlayerCatalog().then(result => {
      if (!active) return;
      setRecords(result.records);
      setError(result.errors.join(' '));
    }).catch(() => {
      if (active) setError('Не удалось открыть библиотеку.');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  const index = useMemo(() => records.map(record => ({
    record,
    terms: normalize([record.name, record.aliases, record.searchAliases].join(' ')),
  })), [records]);
  const term = normalize(query);
  const dishes = term ? dishIndex.filter(dish => normalize(dish.name+' '+dish.english).includes(term)) : [];
  const matches = useMemo(() => term ? index.filter(result => result.terms.includes(term)).map(result => result.record) : [], [index, term]);
  const {groups,representativeById} = useMemo(()=>groupEquivalentItems(records),[records]);
  const itemMatches = [...new Map(matches.filter(record=>record.section==='items').map(record=>{
    const id = representativeById.get(record.id) ?? record.id;
    return [id,groups.get(id)?.[0] ?? record] as const;
  })).values()];
  const itemIds = new Set(itemMatches.flatMap(record => (groups.get(record.id) ?? [record])
    .flatMap(item=>[item.id,...(item.related??[])])));

  return <div className="page stack">
    <h1>Стол мастера</h1>
    <section className="panel">
      <label className="roll-field">Поиск по всей библиотеке
        <input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Название на русском или английском"/>
      </label>
      {term && loading && <p role="status">Загружаем справочник…</p>}
      {term && !loading && !matches.length && !dishes.length && <p>Ничего не найдено.</p>}
      {sections.map(([section, label]) => {
        const rows = section === 'items' ? itemMatches : matches.filter(record => record.section === section && (section !== 'recipes' || !itemIds.has(record.id)));
        return rows.length > 0 && <div key={section} className="stack">
          <h2>{label}</h2>
          {rows.slice(0, 6).map(record =>
            <Link className="ref-link" key={record.id} to={'/' + section + '?entry=' + encodeURIComponent(record.id)}>{record.name}</Link>
          )}
        </div>;
      })}
      {dishes.length > 0 && <div className="stack">
        <h2>Блюда</h2>
        {dishes.slice(0,6).map(dish => <Link className="ref-link" key={dish.id} to={'/kitchen?dish='+encodeURIComponent(dish.id)}>{dish.name}</Link>)}
      </div>}
      {error && <p role="alert">{error}</p>}
    </section>
    <div className="tiles master-actions">{actions.map(([to, label]) =>
      <Link className="tile" key={to} to={to}><span>{label}</span><span aria-hidden="true">→</span></Link>
    )}</div>
    {selected ? <><section className="panel stack">
      <h2>{selected.name}</h2>
      <Link className="ref-link" to="/inventory">Запасы и история · {selected.characters?.length ?? 0} персонажей · {selected.entries.length} позиций · {selected.history.length} операций</Link>
      <h3>Последние действия</h3>
      {selected.history.length ? <ul className="stack">{[...selected.history].sort((a,b)=>b.timestamp.localeCompare(a.timestamp)).slice(0,3).map(operation=>
        <li key={operation.id}>{operationNames[operation.kind]} · {outcomeNames[operation.outcome]} · {new Date(operation.timestamp).toLocaleString('ru-RU')}</li>
      )}</ul> : <p>Операций пока нет. Начните с добычи или изготовления.</p>}
    </section><RecipeReadiness records={records} campaign={selected}/></> : <section className="panel">
      <p>Справочники доступны без кампании. Создайте кампанию, чтобы сохранять добычу, запасы и результаты изготовления.</p>
      <Link className="quiet-button" to="/campaigns">Открыть кампании</Link>
    </section>}
  </div>;
}
