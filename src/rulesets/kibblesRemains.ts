import type { WorkspaceState } from '../types/catalog';
import { updateLine, lineKey } from '../features/engine';

const resource = (id: string, name: string) => ({ id, name });
const healing = resource('kibbles-healing-common','Обычный лечебный реагент');
const reactive = resource('kibbles-material-fdc38038ede4','Обычный реактивный реагент');
const poison = resource('kibbles-material-56b2fbcdcbe9','Обычный ядовитый реагент');
const divine = resource('kibbles-material-b428eb1ac0a0','Обычная божественная эссенция');
const primal = resource('kibbles-material-a1022e607ce7','Обычная первобытная эссенция');
const arcane = resource('kibbles-material-9f33b159f444','Обычная мистическая эссенция');
const uncommonHealing = resource('kibbles-healing-uncommon','Необычный лечебный реагент');
const uncommonReactive = resource('kibbles-material-fef0af3792a0','Необычный реактивный реагент');
const uncommonPoison = resource('kibbles-material-688f013cf8d8','Необычный ядовитый реагент');
const uncommonDivine = resource('kibbles-material-c997ab6590a4','Необычная божественная эссенция');
const uncommonPrimal = resource('kibbles-material-feba07d859f2','Необычная первобытная эссенция');
const uncommonArcane = resource('kibbles-material-d1408b6002c2','Необычная мистическая эссенция');

export const remainsTypes = ['Небожитель','Исчадие','Элементаль','Бестелесная нежить'] as const;
type RemainsType = typeof remainsTypes[number];

// Kibbles, PDF 17–19. Columns follow remainsTypes, ranges are inclusive.
const low = [
  [50, []], [70, [null,null,reactive]], [80,[healing,reactive,reactive,poison]],
  [95,[divine,arcane,primal,divine]], [100,[divine,divine,primal,arcane]],
] as const;
const mid = [
  [20, []], [50,[healing,reactive,reactive,poison]],
  [80,[uncommonHealing,uncommonReactive,uncommonReactive,uncommonPoison]],
  [90,[divine,arcane,primal,arcane]], [100,[uncommonDivine,uncommonArcane,uncommonPrimal,uncommonArcane]],
] as const;

const rareReagents = [resource("kibbles-material-881a157236d1", "Редкий лечебный реагент"), resource("kibbles-material-901c15c3dd19", "Редкий реактивный реагент"), resource("kibbles-material-33ab89ef57d9", "Редкий ядовитый реагент")] as const;
const rareEssences = [resource("kibbles-material-613062b7caf3", "Редкая божественная эссенция"), resource("kibbles-material-a541fae85a20", "Редкая мистическая эссенция"), resource("kibbles-material-03d4c05e120a", "Редкая первобытная эссенция")] as const;
const veryRareReagents = [resource("kibbles-material-fb5564a3ee14", "Очень редкий лечебный реагент"), resource("kibbles-material-46fb65707c16", "Очень редкий реактивный реагент"), resource("kibbles-material-6b8194989f9f", "Очень редкий ядовитый реагент")] as const;
const veryRareEssences = [resource("kibbles-material-9d73e3628477", "Очень редкая божественная эссенция"), resource("kibbles-material-4c833a01f6e3", "Очень редкая мистическая эссенция"), resource("kibbles-material-646a3e2786d5", "Очень редкая первобытная эссенция")] as const;
const legendaryEssences = [resource("kibbles-material-82ec80b43494", "Легендарная божественная эссенция"), resource("kibbles-material-8b28e40df193", "Легендарная мистическая эссенция"), resource("kibbles-material-586c7377d644", "Легендарная первобытная эссенция")] as const;
const reagentColumns = ([heal, react, toxic]: readonly [typeof healing, typeof reactive, typeof poison]) =>
  [heal, react, react, toxic];
const essenceColumns = ([holy, magic, nature]: readonly [typeof divine, typeof arcane, typeof primal]) =>
  [holy, magic, nature, magic];
const tables = {
  low, mid,
  high: [
    [20, reagentColumns([uncommonHealing, uncommonReactive, uncommonPoison])],
    [50, essenceColumns([uncommonDivine, uncommonArcane, uncommonPrimal])],
    [80, reagentColumns(rareReagents)], [100, essenceColumns(rareEssences)],
  ],
  epic: [
    [20, reagentColumns(rareReagents)], [50, essenceColumns(rareEssences)],
    [69, reagentColumns(veryRareReagents)], [89, essenceColumns(veryRareEssences)],
    [100, essenceColumns(legendaryEssences)],
  ],
} as const;
export type RemainsBand = keyof typeof tables;
export const remainsBandLabels: Record<RemainsBand,string> = {low:'0–4',mid:'5–10',high:'11–16',epic:'17+'};
export function parseRemainsBand(value: string | null): RemainsBand {
  return value && Object.hasOwn(tables,value) ? value as RemainsBand : 'low';
}

export function kibblesRemains(type: RemainsType, band: RemainsBand, roll: number) {
  const column = remainsTypes.indexOf(type);
  if (column < 0 || !Number.isInteger(roll) || roll < 1 || roll > 100) throw new Error('Укажите тип существа и результат от 1 до 100.');
  return tables[band].find(([max]) => roll <= max)?.[1][column] ?? null;
}

export function confirmKibblesRemains(state: WorkspaceState, campaignId: string, id: string, type: RemainsType,
  band: RemainsBand, roll: number, timestamp: string): WorkspaceState {
  return recordKibblesLoot(state,campaignId,id,'kibbles-exotic-remains','Экзотические останки · '+type,
    '1 минута',timestamp,kibblesRemains(type,band,roll),1);
}

export function recordKibblesLoot(state: WorkspaceState, campaignId: string, id: string, subjectId: string,
  summary: string, duration: string, timestamp: string, loot: ReturnType<typeof kibblesRemains>, quantity: number): WorkspaceState {
  return recordKibblesHarvest(state,campaignId,id,subjectId,summary,duration,timestamp,loot ? [{...loot,quantity}] : []);
}

export function recordKibblesHarvest(state: WorkspaceState, campaignId: string, id: string, subjectId: string,
  summary: string, duration: string, timestamp: string, loot: readonly {id:string;name:string;quantity:number}[]): WorkspaceState {
  if (state.campaigns.some(campaign => campaign.history.some(operation => operation.id === id))) return state;
  if (!state.campaigns.some(campaign => campaign.id === campaignId)) throw new Error('Выберите кампанию.');
  if (loot.some(part => !part.id.startsWith('kibbles-') || !Number.isSafeInteger(part.quantity) || part.quantity < 1)) {
    throw new Error('Некорректное количество добычи.');
  }
  const lines = loot.map(part => ({materialId:part.id,materialName:part.name,unit:'шт',quantity:part.quantity,ruleSetId:'kibbles',sourceBookId:'kibbles-ru'}));
  const next = lines.reduce((current,line) => {
    const held = current.campaigns.find(campaign=>campaign.id===campaignId)?.entries.find(entry=>lineKey(entry)===lineKey(line));
    // A previous batch's shelf life must never transfer to a fresh harvest.
    const note=held?.note?.includes('Мастер трофеев')
      ? held.note.split('M4C9 · Мастер трофеев')[0]+'Смешанные партии · сроки консервации прежней добычи см. в истории.'
      : held?.note;
    return updateLine(current,campaignId,{...line,quantity:line.quantity+(held?.quantity??0),...(note&&{note})});
  },state);
  return {...next,campaigns:next.campaigns.map(c => c.id !== campaignId ? c : {...c, history:[{
    id, campaignId, kind:'harvest', subjectId, timestamp,
    summary, outcome:lines.length?'success':'failure', duration,
    changes:lines,
  },...c.history]})};
}

export function kibblesRemainsSources(materialId: string) {
  return (Object.keys(tables) as RemainsBand[]).flatMap(band => remainsTypes.flatMap((type, column) => {
    const rows = tables[band];
    return rows.flatMap(([max, resources], index) => resources[column]?.id === materialId ? [{
      type, band, minimum: (rows[index - 1]?.[0] ?? 0) + 1, maximum: max,
    }] : []);
  }));
}
