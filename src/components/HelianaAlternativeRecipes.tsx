import type {PlayerRecord} from '../player/catalog';
import { matches } from '../player/itemMatches';
import {availableHelianaRecipeText as loadHelianaRecipeText,availableV2Recipes as listV2Recipes,availableV3Recipes as loadV3Recipes} from '../publicData/library';
import { privateTable } from "../privateRuntime/tables";
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {parseHelianaRecipeCatalog,type HelianaRecipeRecord} from '../private/helianaRecipeCatalog';
import { helianaDisplayName } from '../data/dndsu2014';


import { listAvailableRecipes as listPersonalRecipes } from '../private/recipeBatch';

const sources = {
  kibbles: { label: 'Кибблз', query: 'personalRecipe', load: listPersonalRecipes },
  hamund2: { label: 'Хамунд II', query: 'hamundV2Recipe', load: listV2Recipes },
  hamund3: { label: 'Хамунд III', query: 'hamundV3Recipe', load: loadV3Recipes },
};

type System = keyof typeof sources;
const resistanceTypes = privateTable<string[]>("src/components/HelianaAlternativeRecipes.tsx#resistanceTypes@aa173c6ca0b0");
const recipeFamilies = {
  'kibbles-enchanting-4f6612c17687': resistanceTypes.map(type => `ring-of-resistance-${type}`),
  'kibbles-enchanting-796733750de0': ['air', 'earth', 'fire', 'water'].map(type => `ring-of-elemental-command-${type}`),
  'kibbles-alchemy-b93530dd0143': resistanceTypes.map(type => `potion-of-resistance-${type}`),
  'kibbles-enchanting-4317e9d05aa9': ['3-ft-by-5-ft', '4-ft-by-6-ft', '5-ft-by-7-ft', '6-ft-by-9-ft']
    .map(size => `carpet-of-flying-${size}`),
  'kibbles-enchanting-0f9282e1fc21': ['bless', 'curing', 'favor', 'smiting', 'summons', 'wind-walk']
    .map(bead => `prayer-bead-${bead}`),
};
const prayerNecklaceId = 'kibbles-enchanting-0f9282e1fc21';


function destination(catalog:readonly PlayerRecord[]|undefined,id:string,workshop:string){
 return catalog?.some(r=>r.section==='recipes'&&r.id===id)?'/recipes?entry='+encodeURIComponent(id):workshop;
}

export function LinkToHelianaRecipe({ system, recipeId, catalog }: { system: System; recipeId: string; catalog?:readonly PlayerRecord[] }) {
  const helianaId = Object.keys(matches).find(id => matches[id]?.[system]?.includes(recipeId));
  const family = system === 'kibbles' && Object.entries(recipeFamilies).find(([id]) => id === recipeId)?.[1];
  const [recipes, setRecipes] = useState<HelianaRecipeRecord[]>([]);
  useEffect(() => {
    if (!helianaId && !family) return;
    let active = true;
    loadHelianaRecipeText().then(text => {
      if (active) setRecipes(text ? parseHelianaRecipeCatalog(text).filter(row => row.id === helianaId || (family && family.includes(row.id))) : []);
    }).catch(() => { if (active) setRecipes([]); });
    return () => { active = false; };
  }, [family, helianaId]);
  const visible = recipes.filter(recipe => recipe.id === helianaId || (family && family.includes(recipe.id)));
  if (!visible.length) return null;
  return <div className="related-formulas">
    <strong>{family ? recipeId === prayerNecklaceId ? 'Бусины для сборки ожерелья по правилам Хелианы' : 'Отдельные разновидности у Хелианы' : 'Другой способ изготовления'}</strong>
    {visible.map(recipe => <p key={recipe.id}><Link className="text-link" to={destination(catalog,recipe.id,`/workshop?${new URLSearchParams({ helianaRecipe: recipe.id })}`)}>
      Хелиана · {helianaDisplayName(recipe)}
    </Link></p>)}
  </div>;
}

export default function HelianaAlternativeRecipes({ recipeId, catalog }: { recipeId: string; catalog?:readonly PlayerRecord[] }) {
  const family = Object.entries(recipeFamilies).find(([, ids]) => ids.includes(recipeId))?.[0];
  const [links, setLinks] = useState<{ id: string; title: string; to: string }[]>([]);
  const [readFailed, setReadFailed] = useState(false);
  useEffect(() => {
    let active = true;
    const systems = Object.entries(family ? { kibbles: [family] } : matches[recipeId] ?? {}) as [System, readonly string[]][];
    Promise.allSettled(systems.map(async ([system, ids]) => {
      const source = sources[system];
      const records = await source.load();
      return records.filter(record => ids.includes(record.id)).map(record => ({
        id: record.id,
        title: `${source.label} · ${record.name}`,
        to: `/workshop?${new URLSearchParams({ craftSystem: system, [source.query]: record.id })}`,
      }));
    })).then(results => {
      if (!active) return;
      setLinks(results.flatMap(result => result.status === 'fulfilled' ? result.value : []));
      setReadFailed(results.some(result => result.status === 'rejected'));
    });
    return () => { active = false; };
  }, [family, recipeId]);
  if (!links.length && !readFailed) return null;
  return <div>
    <p>{family === prayerNecklaceId ? 'Рецепт Кибблза создаёт ожерелье со всеми видами бусин.' :
      family ? 'Общий рецепт семейства у Кибблза. Конкретная разновидность не указана.' : 'Изготовление по другим книгам'}</p>
    {recipeId === 'armor-plus-one' && <p>Варианты Хамунда относятся к тяжёлым доспехам.</p>}
    {recipeId === 'armor-plus-two' && <p>Рецепт Хамунда относится к кожаному доспеху.</p>}
    {recipeId === 'helm-of-brilliance' && <p>Рецепт Кибблза рассчитан на шлем со всеми камнями.</p>}
    {recipeId === 'iron-flask' && <p>Рецепт Кибблза создаёт пустую флягу.</p>}
    {recipeId === 'bag-of-tricks-any' && <p>Оба рецепта относятся к семейству «Сумка фокусов». Рецепт Кибблза не задаёт цвет.</p>}
    {recipeId === 'philter-of-love' && <p>В Хамунде III этот вариант применяется по решению мастера.</p>}
    {links.length > 0 && <ul>{links.map(link => <li key={link.id}><Link className="text-link" to={destination(catalog,link.id,link.to)}>{link.title}</Link></li>)}</ul>}
    {readFailed && <p role="status">Часть личных каталогов не удалось прочитать.</p>}
  </div>;
}
