import type { RemainsBand } from './kibblesRemains';
import recipes from '../publicData/kibbles.json';

type Drop = { id: string; name: string; die?: number };
type Row = readonly [number, readonly (Drop | null)[]];
const known = new Map(recipes.flatMap(recipe => recipe.ingredients.map(part => [part.name, part.materialId] as const)));
function drop(name: string, die?: number, standaloneId?: string): Drop {
  const id = known.get(name) ?? standaloneId;
  if (!id) throw new Error('No material ID for '+name);
  return { id, name, die };
}
const parts = drop('Детали',undefined,'kibbles-parts');
const fine = drop('Качественные детали',undefined,'kibbles-fancy-parts');
const exotic = drop('Эзотерические детали',undefined,'kibbles-esoteric-parts');
const dice = (part: Drop, die: number) => ({...part,die});
const poison = drop('Обычный ядовитый реагент');
const reactive = drop('Обычный реактивный реагент');
const heal = drop('Обычный лечебный реагент');
const primal = drop('Обычная первобытная эссенция');
const arcane = drop('Обычная мистическая эссенция');
const psychic = drop('Обычная псионическая эссенция');
const uReactive = drop('Необычный реактивный реагент');
const uPoison = drop('Необычный ядовитый реагент');
const uHeal = drop('Необычный лечебный реагент');
const uPrimal = drop('Необычная первобытная эссенция');
const uArcane = drop('Необычная мистическая эссенция');
const uDivine = drop('Необычная божественная эссенция');
const uPsychic = drop('Необычная псионическая эссенция');
const rReactive = drop('Редкий реактивный реагент');
const rPoison = drop('Редкий ядовитый реагент');
const rHeal = drop('Редкий лечебный реагент');
const rPrimal = drop('Редкая первобытная эссенция');
const rArcane = drop('Редкая мистическая эссенция');
const rDivine = drop('Редкая божественная эссенция');
const rPsychic = drop('Редкая псионическая эссенция');
const vrPrimal = drop('Очень редкая первобытная эссенция');
const vrArcane = drop('Очень редкая мистическая эссенция');
const vrPsychic = drop('Очень редкая псионическая эссенция');
const lPrimal = drop('Легендарная первобытная эссенция');
const lArcane = drop('Легендарная мистическая эссенция');
const lDivine = drop('Легендарная божественная эссенция');
const lPsychic = drop('Легендарная псионическая эссенция',undefined,'kibbles-legendary-psionic-essence');

// Kibbles PDF 18–19, exotic harvest tables. These are the five book columns.
export const exoticTypes = ['Дракон / Великан / Монстр','Конструкт','Аберрация','Нежить','Растение'] as const;
type ExoticType = typeof exoticTypes[number];
const tables: Record<RemainsBand, {dc:number; rows:Row[]}> = {
  low:{dc:8,rows:[
    [20,[null,parts,null,null,null]], [50,[poison,fine,reactive,null,poison]],
    [70,[reactive,fine,heal,null,heal]], [80,[heal,fine,poison,null,reactive]],
    [100,[primal,arcane,psychic,arcane,primal]],
  ]},
  mid:{dc:10,rows:[
    [30,[uReactive,fine,reactive,arcane,poison]],
    [60,[uPoison,dice(fine,4),uReactive,dice(poison,4),uPoison]],
    [80,[dice(uReactive,4),dice(fine,6),uHeal,dice(uPoison,4),dice(uHeal,4)]],
    [90,[uPrimal,uArcane,uArcane,uDivine,uPrimal]],
    [100,[uPrimal,uArcane,uPsychic,uArcane,uPrimal]],
  ]},
  high:{dc:12,rows:[
    [30,[uReactive,exotic,uReactive,uPoison,uPoison]],
    [60,[uPrimal,dice(exotic,4),uPsychic,uArcane,uPrimal]],
    [70,[rReactive,uArcane,rReactive,rPoison,rHeal]],
    [80,[rPoison,uArcane,rPoison,uArcane,rPoison]],
    [90,[rPrimal,rArcane,rArcane,rDivine,rPrimal]],
    [99,[rPrimal,rArcane,rPsychic,rArcane,rPrimal]],
    [100,[vrPrimal,vrArcane,vrPsychic,vrArcane,vrPrimal]],
  ]},
  epic:{dc:15,rows:[
    [30,[dice(rReactive,4),dice(exotic,4),dice(rReactive,4),dice(rPoison,4),dice(rPoison,4)]],
    [50,[rPrimal,rArcane,rPsychic,rArcane,rPrimal]],
    [89,[vrPrimal,vrArcane,vrArcane,vrArcane,vrPrimal]],
    [94,[lPrimal,lArcane,lArcane,lDivine,lPrimal]],
    [100,[lPrimal,lArcane,lPsychic,lArcane,lPrimal]],
  ]},
};
export const exoticMaterials = [...new Map(Object.values(tables).flatMap(table => table.rows.flatMap(([,drops]) =>
  drops.filter((part): part is Drop => part !== null).map(part => [part.id, part] as const)))).values()];

export function kibblesExotic(type: ExoticType, band: RemainsBand, check: number, roll: number) {
  const table = tables[band];
  const column = exoticTypes.indexOf(type);
  if (!table || column < 0) throw new Error('Выберите тип и диапазон ПО.');
  const valid = Number.isFinite(check) && Number.isInteger(roll) && roll >= 1 && roll <= 100;
  return { dc:table.dc, valid, drop:valid && check >= table.dc ? table.rows.find(([max])=>roll<=max)?.[1][column] ?? null : null };
}

export function kibblesExoticSources(id: string) {
  return (Object.entries(tables) as [RemainsBand, (typeof tables)[RemainsBand]][]).flatMap(([band, table]) =>
    exoticTypes.flatMap((type,column) => table.rows.flatMap(([max,drops],i) => drops[column]?.id === id ? [{
      band, type, dc:table.dc, min:(table.rows[i-1]?.[0] ?? 0)+1, max,
    }] : [])));
}
