import {availableV3HarvestRows as loadV3HarvestRows,availableV3Quests as loadV3Quests} from '../publicData/library';
import { resolveV3Challenges } from '../private/hamundV3Challenges';
import HamundCatalog from '../components/HamundCatalog';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { books, harvestEntries } from '../data/demo';
import { collections, normalize, sourceName, type Section } from '../data/catalog';
import type { Item, Material, Monster, Recipe } from '../types/catalog';
import {type VerifiedV3Row} from '../private/hamundV3Catalog';
import type { Quest } from '../private/hamundV3Quests';
import { hamundV3StatblockMetadata, v3StatblockKind } from '../data/hamundV3StatblockMetadata';
import { helianaCreatureTypeLabel } from '../data/helianaLabels';
import { helianaKoboldzillaCr } from '../rulesets/helianaKoboldzilla';
import { helianaSpecialHunts, helianaSpecialHuntTypes, helianaSpecialHuntVariants, type HelianaSpecialAttempt } from '../rulesets/helianaSpecialHunts';

const v3Source = 'hamund-v3-ru';
const v3Title = 'Хамунд · том III';
const helianaSource = 'heliana-en-v2';
const huntEnglish: Record<HelianaSpecialAttempt['hunt'], string> = {
  suneater: 'Suneater Owlbear', 'magnetite-dragon': 'Magnetite Dragon', 'tavern-mimic': 'Tavern Mimic',
  'pygmy-rakshasa': 'Pygmy Rakshasa', dreamholder: 'Dreamholder', polyhedrooze: 'Polyhedrooze Motherload',
  'veiled-lady': 'Veiled Lady', 'tar-rasque': 'Tar-rasque',
};
const helianaMonsters = (Object.keys(helianaSpecialHunts) as HelianaSpecialAttempt['hunt'][]).flatMap(hunt =>
  Object.entries(helianaSpecialHuntVariants[hunt]).map(([variantId, variant]) => ({
    id: `${hunt}:${variantId}`, cr: variant.cr, label: variant.label, name: helianaSpecialHunts[hunt].name, english: huntEnglish[hunt],
    kind: helianaCreatureTypeLabel(helianaSpecialHuntTypes[hunt]), page: helianaSpecialHunts[hunt].pdf,
    to: `/harvest?helianaHunt=${hunt}&helianaVariant=${variantId}#heliana-special-hunts`,
  })));
for (const [hunt, name, english, kind, page, levels] of [
  ['broodmother', 'Праматерь', 'Broodmother Slkvol', 'aberration', 367, { 5: 6, 11: 16, 17: 16 }],
  ['koboldzilla', 'Кобольдзилла', 'Mecha Koboldzilla', 'construct', 424, helianaKoboldzillaCr],
] as const) {
  for (const [level, cr] of Object.entries(levels)) {
    helianaMonsters.push({ name, english, kind: helianaCreatureTypeLabel(kind), page,
      id: `${hunt}:${level}`, cr, label: `охота ${level}-го уровня`,
      to: `/harvest?helianaHunt=${hunt}&helianaLevel=${level}#heliana-${hunt}`,
    });
  }
}

const titles: Record<Section, string> = { items: 'Предметы', monsters: 'Бестиарий', materials: 'Материалы', recipes: 'Рецепты' };
const sectionKind: Record<Section, string> = { items: 'Предмет', monsters: 'Чудовище', materials: 'Материал', recipes: 'Рецепт' };
const unique = (values: Array<string | undefined>) => [...new Set(values.filter((x): x is string => Boolean(x)))].sort((a, b) => a.localeCompare(b, 'ru'));
function Select({ label, value, options, onChange, labels }: { label: string; value: string; options: string[]; onChange: (v: string) => void; labels?: Record<string, string> }) {
  return <label className="filter-field"><span>{label}</span><select value={value} onChange={e => onChange(e.target.value)}><option value="">Все</option>{options.map(x => <option key={x} value={x}>{labels?.[x] ?? x}</option>)}</select></label>;
}
export default function CatalogPage({ section }: { section: Section }) {
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState('');
  const [rarity, setRarity] = useState('');
  const [source, setSource] = useState('');
  const [challenge, setChallenge] = useState('');
  const [recipeStatus, setRecipeStatus] = useState('');
  const [v3Rows, setV3Rows] = useState<VerifiedV3Row[]>([]);
  const [v3Quests, setV3Quests] = useState<Quest[]>([]);
  const [v3Error, setV3Error] = useState(false);
  useEffect(() => {
    if (section !== 'monsters') return;
    let active = true;
    Promise.all([loadV3HarvestRows(), loadV3Quests()]).then(([rows, quests]) => {
      if (active) { setV3Rows(rows); setV3Quests(quests); setV3Error(false); }
    })
      .catch(() => { if (active) setV3Error(true); });
    return () => { active = false; };
  }, [section]);
  const records = collections[section];
  const kinds = unique([
    ...records.map(x => 'kind' in x ? x.kind : 'category' in x ? x.category : undefined),
    ...(section === 'monsters' ? v3Rows.map(row => v3StatblockKind(row.monsterId)) : []),
    ...(section === 'monsters' ? helianaMonsters.map(row => row.kind) : []),
  ]);
  const rarities = useMemo(() => unique(records.map(x => 'rarity' in x ? x.rarity : undefined)), [records]);
  const v3Challenges = useMemo(() => resolveV3Challenges(v3Rows, v3Quests), [v3Rows, v3Quests]);
  const challenges = unique([
    ...records.map(x => 'challenge' in x ? x.challenge : undefined),
    ...(section === 'monsters' ? v3Challenges.values() : []),
    ...(section === 'monsters' ? helianaMonsters.map(row => String(row.cr)) : []),
    ...(section === 'monsters' && [...v3Challenges.values()].some(rating => rating.startsWith('1/')) ? ['<1'] : []),
  ]);
  const filtered = records.filter(record => {
    const type = 'kind' in record ? record.kind : 'category' in record ? record.category : '';
    const text = normalize(`${record.name.ru} ${record.name.en ?? ''} ${type} ${sourceName(record.source.bookId)}`);
    if (query && !text.includes(normalize(query))) return false;
    if (kind && type !== kind) return false;
    if (rarity && (!('rarity' in record) || record.rarity !== rarity)) return false;
    if (source && record.source.bookId !== source) return false;
    if (challenge && (!('challenge' in record) || record.challenge !== challenge)) return false;
    if (recipeStatus && section === 'items') {
      const hasRecipe = (record as Item).recipeIds.length > 0;
      if ((recipeStatus === 'yes') !== hasRecipe) return false;
    }
    return true;
  });
  const privateMonsters = new Map<string, VerifiedV3Row[]>();
  if (section === 'monsters' && (!source || source === v3Source)) {
    for (const row of v3Rows) {
      if (kind && v3StatblockKind(row.monsterId) !== kind) continue;
      const rating = v3Challenges.get(row.monsterId);
      if (challenge && rating !== challenge && !(challenge === '<1' && rating?.startsWith('1/'))) continue;
      if (!normalize(row.monsterName + ' ' + row.monsterNameEn + ' ' + v3Title).includes(normalize(query))) continue;
      const group = privateMonsters.get(row.monsterId) ?? [];
      group.push(row);
      privateMonsters.set(row.monsterId, group);
    }
  }
  const helianaMatches = section === 'monsters' && (!source || source === helianaSource) ? helianaMonsters.filter(row =>
    (!kind || kind === row.kind) && (!challenge || challenge === String(row.cr)) &&
    normalize(`${row.name} ${row.english} ${row.label} ${row.kind} Heliana Хелиана`).includes(normalize(query))) : [];
  const sourceOptions = [...books.map(x => x.id), ...(section === 'monsters' ? [...(v3Rows.length ? [v3Source] : []), helianaSource] : [])];
  const count = filtered.length + privateMonsters.size + helianaMatches.length;
  const clear = () => { setQuery(''); setKind(''); setRarity(''); setSource(''); setChallenge(''); setRecipeStatus(''); };
  const active = Boolean(query || kind || rarity || source || challenge || recipeStatus);
  return <div className="page">{(section==='items'||section==='recipes')&&<HamundCatalog/>}<span className="eyebrow gold">КАТАЛОГ</span><h1 className="page-title">{titles[section]}</h1><p className="lead narrow">Поиск по названиям и источникам. Откройте запись для перехода к связанным данным.</p>
    <section className="filter-panel" aria-label="Фильтры каталога"><div className="filter-heading"><SlidersHorizontal size={16}/><strong>Поиск и фильтры</strong>{active && <button className="clear-button" onClick={clear}><X size={14}/> Сбросить</button>}</div>
      <label className="filter-search"><Search size={19}/><input aria-label="Поиск по каталогу" placeholder="Название на русском или английском..." value={query} onChange={e => setQuery(e.target.value)}/></label>
      <div className="filter-grid">
        {section !== 'recipes' && <Select label={section === 'materials' ? 'Категория' : 'Тип'} value={kind} options={kinds} onChange={setKind}/>}
        {(section === 'items' || section === 'materials') && <Select label="Редкость" value={rarity} options={rarities} onChange={setRarity}/>}
        {section === 'monsters' && <Select label="Показатель опасности" value={challenge} options={challenges} labels={{'<1':'Меньше 1'}} onChange={setChallenge}/>}
        <Select label="Источник" value={source} options={sourceOptions} labels={{...Object.fromEntries(books.map(x => [x.id, x.name.ru])), [v3Source]: v3Title, [helianaSource]: 'Heliana'}} onChange={setSource}/>
        {section === 'items' && <Select label="Готовый рецепт" value={recipeStatus} options={['yes', 'no']} labels={{ yes: 'Есть', no: 'Нет' }} onChange={setRecipeStatus}/>}
      </div>
    </section>
    {section==='monsters'&&v3Error&&<p role="alert">Не удалось загрузить личный бестиарий третьего тома.</p>}
    <div className="catalog-count">НАЙДЕНО: {count}</div><div className="catalog-grid">{filtered.map(record => {
      const item = section === 'items' ? record as Item : undefined;
      const monster = section === 'monsters' ? record as Monster : undefined;
      const material = section === 'materials' ? record as Material : undefined;
      const recipe = section === 'recipes' ? record as Recipe : undefined;
      const type = item?.kind ?? monster?.kind ?? material?.category ?? 'Рецепт';
      const rarityText = item?.rarity ?? material?.rarity;
      const summary = item ? `${item.recipeIds.length} рецепт(ов)` : monster ? `${harvestEntries.filter(x => x.monsterId === monster.id).length} компонент(ов)` : material ? `${material.recipeIds.length} рецепт(ов)` : `${recipe?.ingredients.length ?? 0} материал(ов)`;
      return <Link className="catalog-card" to={`/${section}/${record.id}`} key={record.id}><span className="eyebrow gold">{sectionKind[section]} · DEMO</span><h2>{record.name.ru}</h2><div className="original-name">{record.name.en ?? 'Название на английском не указано'}</div><div className="card-tags"><span>{type}</span>{rarityText && <span className={`rarity rarity-${normalize(rarityText).replaceAll(' ', '-')}`}>{rarityText}</span>}{monster?.challenge && <span>ПО {monster.challenge}</span>}</div><div className="card-footer"><span>{sourceName(record.source.bookId)}</span><strong>{summary} →</strong></div></Link>;
    })}{[...privateMonsters].map(([id, rows]) => {
      const first = rows[0];
      const metadata = hamundV3StatblockMetadata[id];
      const monsterKind = v3StatblockKind(id);
      const pages = [...new Set(rows.map(row => row.source.pdfPage))].sort((a,b)=>a-b);
      return <Link className="catalog-card" key={id} to={'/harvest?hamundVolume=3&hamundV3Monster='+encodeURIComponent(id)}>
        <span className="eyebrow gold">Чудовище · {v3Title}</span>
        <h2>{first.monsterName}</h2><div className="original-name">{first.monsterNameEn}</div>
        {(v3Challenges.has(id)||monsterKind)&&<div className="card-tags">
          {monsterKind&&<span>{monsterKind}</span>}
          {v3Challenges.has(id)&&<span title={metadata?'Mordenkainen’s Tome of Foes':'Доска заданий Хамунда'}>ПО {v3Challenges.get(id)==='<1'?'меньше 1':v3Challenges.get(id)}</span>}
        </div>}
        <div className="card-footer"><span>PDF {pages.join(', ')}</span><strong>{rows.length} компонент(ов) →</strong></div>
      </Link>;
    })}{helianaMatches.map(row => <Link className="catalog-card" key={row.id}
      to={row.to}>
      <span className="eyebrow gold">Чудовище · Heliana</span>
      <h2>{row.name} · {row.label}</h2><div className="original-name">{row.english}</div>
      <div className="card-tags"><span>{row.kind}</span><span>ПО {row.cr}</span></div>
      <div className="card-footer"><span>PDF {row.page}</span><strong>Разделка →</strong></div>
    </Link>)}{count === 0 && <div className="empty catalog-empty">По выбранным условиям записей нет. Попробуйте сбросить фильтры.</div>}</div>
  </div>;
}
