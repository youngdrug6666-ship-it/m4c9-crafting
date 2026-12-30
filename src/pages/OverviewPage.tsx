import {knownSpell} from '../encyclopedia/search';
import {inExample} from '../player/exampleMode';
import {Anvil, Backpack, BookOpen, CookingPot, FlaskConical, Leaf, PawPrint, Sword} from 'lucide-react';
import {searchReferenceEntries} from '../encyclopedia/referenceSearch';
import {createCatalogSearch,spellReason} from '../encyclopedia/search';
import { groupEquivalentItems } from '../player/itemMatches';
import RecipeReadiness from '../components/RecipeReadiness';
import { useEffect, useMemo, useState } from 'react';
import { Link,useLocation } from 'react-router-dom';
import { loadUnifiedCatalogForView as loadUnifiedCatalog, type PlayerRecord } from '../player/referenceCatalog';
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

const visits=new Map<string,string>();
export default function OverviewPage() {
  const {key}=useLocation();
  const { selected } = useWorkspace();
  const [records, setRecords] = useState<PlayerRecord[]>([]);
  const [query, setQuery] = useState(()=>visits.get(key)??'');
  useEffect(()=>{visits.set(key,query); if(visits.size>30)visits.delete(visits.keys().next().value!)},[key,query]);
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
  const spell=knownSpell(query);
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

  return <div className="page stack home-masters">
    <header className="encyclopedia-intro"><p className="eyebrow gold">M4C9 CRAFTING</p><h1>Справочник добычи и крафта</h1><p>Существа, материалы и способы изготовления предметов D&D 5e.</p></header>
    <section className="panel">
      <label className="roll-field">Поиск по всей библиотеке
        <input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Название на русском или английском"/>
      </label>
      {term && loading && <p role="status">Загружаем справочник…</p>}
      {spell&&<p><a className="text-link" href={spell.url} target="_blank" rel="noreferrer">Заклинание «{spell.name}» ↗</a>{!loading&&!itemMatches.some(r=>spellReason(r,query))&&' · связанных предметов в каталоге не указано'}</p>}
      {term && !spell && !loading && !matches.length && !dishes.length && !rulesFound.length && <p>Нет совпадений в каталоге и среди связанных заклинаний. Попробуйте другое название.</p>}
      {[...sections].sort(([a],[b])=>{
        const position=(id:string)=>{const index=matches.findIndex(m=>m.section===id);return index<0?Infinity:index};
        return position(a)-position(b);
      }).map(([section, label]) => {
        const rows = section === 'items' ? itemMatches : matches.filter(record => record.section === section && (section !== 'recipes' || !itemIds.has(record.id)));
        return rows.length > 0 && <div key={section} className="stack">
          <h2>{label}</h2>
          {rows.slice(0, 6).map(record =>
            <Link className="ref-link" key={record.id} to={'/' + section + '?entry=' + encodeURIComponent(record.id)}>{record.displayName??record.name}{spellReason(record,query)&&<small className="spell-match">{spellReason(record,query)}</small>}</Link>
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
      <Link to="/monsters"><PawPrint/><strong>Что добыть с чудовища?</strong><span>Бестиарий · проверки и трофеи</span></Link>
      <Link to="/foraging"><Leaf/><strong>Что найти в этой местности?</strong><span>Сбор в природе · травы и охота</span></Link>
      <Link to="/finder"><Backpack/><strong>Что можно создать?</strong><span>Подбор по материалам и основам</span></Link>
      <Link to="/profile"><Anvil/><strong>Что умеет мой персонаж?</strong><span>Владения, ремёсла и рецепты</span></Link>
    </nav>
    <nav className="quick-links" aria-label="Каталоги">
      <Link to="/items"><Sword/>Предметы</Link><Link to="/recipes"><BookOpen/>Рецепты</Link><Link to="/materials"><FlaskConical/>Материалы</Link><Link to="/cooking"><CookingPot/>Кулинария</Link>
    </nav>
    {!inExample&&<details className="examples"><summary>Попробовать на примере</summary>
      <p>Пробуйте без риска для своих запасов. При выходе или обновлении страницы пример начнётся заново.</p>
      <nav className="quick-links" aria-label="Примеры">
        <a href="?example=zombie#/monsters?entry=hamund-v1-zombie">Разделать зомби</a>
        <a href="?example=forest#/foraging?biome=Лес&amp;kind=reagents&amp;mode=target">Собрать травы в лесу</a>
        <a href="?example=potion#/workshop?helianaRecipe=potion-of-healing">Изготовить зелье лечения</a>
        <a href="?example=artisan#/profile">Посмотреть возможности ремесленника</a>
      </nav>
    </details>}
    <details><summary>Чем отличаются способы добычи?</summary><section className="encyclopedia-systems" aria-label="Как устроена добыча">
      <article><h2>Хамунд</h2><p>У каждого существа свой список компонентов с условиями разделки. Найдите существо, чтобы увидеть его добычу и применение.</p></article>
      <article><h2>Хелиана</h2><p>Компоненты зависят от типа и анатомии существа, а эссенции — от показателя опасности. Начните с нужного материала или предмета.</p></article>
      <article><h2>Кибблз</h2><p>Добыча материалов, реагентов и эссенций определяется видом сбора, существом или местностью. Откройте материал, чтобы найти его источники.</p></article>
    </section></details>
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
