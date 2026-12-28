import {Anvil, Backpack, BookOpen, CookingPot, FlaskConical, Leaf, PawPrint, Sword} from 'lucide-react';
import {searchReferenceEntries} from '../encyclopedia/referenceSearch';
import {createCatalogSearch} from '../encyclopedia/search';
import { groupEquivalentItems } from '../player/itemMatches';
import RecipeReadiness from '../components/RecipeReadiness';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { loadUnifiedCatalog, type PlayerRecord } from '../player/catalog';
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
const normalize = (value: string) => value.trim().toLocaleLowerCase('ru').replaceAll('ё', 'е');

export default function OverviewPage() {
  const { selected } = useWorkspace();
  const [records, setRecords] = useState<PlayerRecord[]>([]);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    loadUnifiedCatalog().then(result => {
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

  const search = useMemo(() => createCatalogSearch(records),[records]);
  const term = normalize(query);
  const extra = useMemo(()=>searchReferenceEntries(query),[query]);
  const dishes=extra.filter(row=>row.group==='dishes');
  const rulesFound=extra.filter(row=>row.group==='rules');
  const matches = useMemo(() => term ? search(term).map(result=>result.record) : [],[search,term]);
  const {groups,representativeById} = useMemo(()=>groupEquivalentItems(records),[records]);
  const itemMatches = (()=>{
    const unique=new Map<string,PlayerRecord>();
    for(const record of matches.filter(row=>row.section==='items')){
      const id=representativeById.get(record.id)??record.id;if(!unique.has(id))unique.set(id,record);
    }
    return [...unique.values()];
  })();
  const itemIds = new Set(itemMatches.flatMap(record => (groups.get(representativeById.get(record.id)??record.id) ?? [record])
    .flatMap(item=>[item.id,...(item.related??[])])));

  return <div className="page stack">
    <header className="encyclopedia-intro"><p className="eyebrow gold">M4C9 CRAFTING</p><h1>Справочник добычи и крафта</h1><p>Существа, материалы и способы изготовления предметов D&D 5e.</p></header>
    <section className="panel">
      <label className="roll-field">Поиск по всей библиотеке
        <input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Название на русском или английском"/>
      </label>
      {term && loading && <p role="status">Загружаем справочник…</p>}
      {term && !loading && !matches.length && !dishes.length && !rulesFound.length && <p>Ничего не найдено.</p>}
      {sections.map(([section, label]) => {
        const rows = section === 'items' ? itemMatches : matches.filter(record => record.section === section && (section !== 'recipes' || !itemIds.has(record.id)));
        return rows.length > 0 && <div key={section} className="stack">
          <h2>{label}</h2>
          {rows.slice(0, 6).map(record =>
            <Link className="ref-link" key={record.id} to={'/' + section + '?entry=' + encodeURIComponent(record.id)}>{record.displayName??record.name}</Link>
          )}
        </div>;
      })}
      {dishes.length > 0 && <div className="stack">
        <h2>Блюда</h2>
        {dishes.slice(0,6).map(dish => <Link className="ref-link" key={dish.id} to={dish.url}>{dish.name}</Link>)}
      </div>}
      {!!rulesFound.length&&<div className="stack"><h2>Правила</h2>{rulesFound.map(rule=><Link className="ref-link" key={rule.id} to={rule.url}>{rule.name}</Link>)}</div>}
      {error && <p role="alert">{error}</p>}
    </section>
    <nav className="encyclopedia-categories guide-hubs" aria-label="Разделы справочника">
      <Link to="/monsters"><PawPrint/><strong>Бестиарий</strong><span>Добыча и условия разделки</span></Link>
      <Link to="/foraging"><Leaf/><strong>Сбор в природе</strong><span>Травы, сырьё и охота по местности</span></Link>
      <Link to="/materials"><FlaskConical/><strong>Материалы и эссенции</strong><span>Где добыть и как использовать</span></Link>
      <Link to="/finder"><Backpack/><strong>Подбор крафта</strong><span>Что можно создать из моих запасов</span></Link>
      <Link to="/items"><Sword/><strong>Предметы и крафт</strong><span>Свойства и способы изготовления</span></Link>
      <Link to="/recipes"><BookOpen/><strong>Рецепты</strong><span>Состав, время и проверки</span></Link>
      <Link to="/trades"><Anvil/><strong>Ремесло и специализации</strong><span>Инструменты, владения и домашние правила</span></Link>
      <Link to="/cooking"><CookingPot/><strong>Кулинария</strong><span>Ингредиенты, блюда и эффекты</span></Link>
    </nav>
    <section className="encyclopedia-systems" aria-label="Как устроена добыча">
      <article><h2>Хамунд</h2><p>У каждого существа свой список компонентов с условиями разделки. Найдите существо, чтобы увидеть его добычу и применение.</p></article>
      <article><h2>Хелиана</h2><p>Компоненты зависят от типа и анатомии существа, а эссенции — от показателя опасности. Начните с нужного материала или предмета.</p></article>
      <article><h2>Кибблз</h2><p>Добыча материалов, реагентов и эссенций определяется видом сбора, существом или местностью. Откройте материал, чтобы найти его источники.</p></article>
    </section>
    <details className="panel encyclopedia-tools"><summary>Дополнительные игровые инструменты</summary>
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
    </details>
  </div>;
}
