import { privateTable } from "../privateRuntime/tables";
export const helianaSocketTools = privateTable<readonly ["carpenter", "cobbler", "glassblower", "leatherworker", "smith", "tinker", "weaver", "woodcarver"]>("src/rulesets/helianaSocketing.ts#helianaSocketTools@763159f39e72");

// Heliana EN v2.01, PDF 125–126. Eligibility of the specific host follows the item's card.
export function helianaSocketingResult(input: {
  tool: string; proficient: boolean;
} & ({ action: 'install'; hoursWorked: number; hostEligible: boolean; occupied: boolean;
  hostAttunement: 'none' | 'optional' | 'required'; insertRequiresAttunement: boolean }
  | { action: 'remove'; checkTotal: number })) {
  if (!input.proficient || !helianaSocketTools.some(tool => tool === input.tool)) {
    throw new Error('Нужно владение подходящим инструментом · PDF 125');
  }
  if (input.action === 'remove') {
    if (!Number.isSafeInteger(input.checkTotal)) throw new Error('Укажите итог проверки извлечения');
    return { status: input.checkTotal >= 10 ? 'recovered' : 'broken', dc: 10 } as const;
  }
  if (!input.hostEligible || input.occupied || !Number.isFinite(input.hoursWorked) || input.hoursWorked < 1) {
    throw new Error('Нужны подходящий предмет со свободным гнездом и 1 час работы · PDF 125');
  }
  return { status: 'installed', hours: 1,
    attunement: input.hostAttunement === 'none' && input.insertRequiresAttunement ? 'optional' : input.hostAttunement,
    insertRequiresAttunement: input.insertRequiresAttunement } as const;
}
import type { OperationRecord, WorkspaceState } from '../types/catalog';

export const helianaSecondChanceId = 'heliana:trophy:second-chance';
export function helianaSocketReference(materialId: string): string | undefined {
  if (materialId === 'heliana:trophy:goo-luck-dice') return privateTable<string>("src/rulesets/helianaSocketing.ts#text@1c78a8a6ba0d8768");
  if (materialId !== 'heliana:enchanted:magik-oil') return undefined;
  return privateTable<string>("src/rulesets/helianaSocketing.ts#text@da7531bbac3c7f33");
}
export const helianaSocketInserts: Readonly<Partial<Record<string, { name: string; host: string; pdf: number; attunement: boolean }>>> = {
  [helianaSecondChanceId]: { name: 'Второй шанс', host: 'одежда или доспех', pdf: 480, attunement: false },
  'heliana:trophy:goo-luck-dice': { name: 'Кости удачи', host: 'оружие, ездовое существо или транспорт', pdf: 445, attunement: false },
  'heliana:trophy:suneater-featherfrond': { name: 'Лист-перо Солнцееда', host: 'предмет, который держат или носят', pdf: 451, attunement: true },
  'heliana:trophy:mimickey': { name: 'Ключ-мимик', host: 'оружие или предмет, который держат', pdf: 457, attunement: false },
  'heliana:trophy:magnetite-horn': { name: 'Магнетитовый рог', host: 'железное оружие или носимый предмет с железом', pdf: 460, attunement: false },
  'heliana:trophy:ladys-veil': { name: 'Вуаль госпожи', host: 'носимый головной убор или доспех', pdf: 464, attunement: true },
  'heliana:broodmother:detached-eye': { name: 'Отделившийся глаз Праматери', host: 'предмет с подходящим гнездом', pdf: 473, attunement: true },
  'heliana:trophy:collar-of-the-cat': { name: 'Кошачий ошейник', host: 'доспех, одежда, фокусировка или оружие', pdf: 481, attunement: true },
  'heliana:enchanted:magik-oil': { name: 'Магическое масло', host: 'предмет, на котором допустимы масляные пятна', pdf: 491, attunement: false },
  'heliana:trophy:tinytar': { name: 'Крошка-смола', host: 'предмет, который можно держать', pdf: 495, attunement: false },
};

export function registerHelianaSocketCarrier(state: WorkspaceState, campaignId: string, operationId: string,
  input: { name: string; role: 'mount' | 'vehicle'; serving: boolean } &
    ({ kind: 'object'; size: string } | { kind: 'creature'; willing: boolean; nonHumanoid: boolean }), now: string): WorkspaceState {
  const subjectId = `heliana:carrier:register:${operationId}`;
  const prior = state.campaigns.flatMap(row => row.history).find(row => row.id === operationId);
  if (prior) {
    if (prior.campaignId === campaignId && prior.kind === 'material-use' && prior.subjectId === subjectId) return state;
    throw new Error('ID операции принадлежит другому действию');
  }
  if (!operationId.trim() || !input.name.trim() || !['mount', 'vehicle'].includes(input.role) || !input.serving ||
      (input.kind === 'object' ? !['small', 'medium', 'large', 'huge', 'gargantuan'].includes(input.size)
        : input.kind !== 'creature' || !input.willing || !input.nonHumanoid)) {
    throw new Error(privateTable<string>("src/rulesets/helianaSocketing.ts#text@f7011cb68fd59118"));
  }
  const campaign = state.campaigns.find(row => row.id === campaignId);
  if (!campaign || campaign.entries.some(row => row.instance?.id === operationId)) throw new Error('Кампания или уникальный экземпляр недоступны');
  const item: import('../types/catalog').InventoryLine = {
    materialId: `heliana:carrier:${input.role}`, materialName: input.name.trim(), quantity: 1, unit: 'шт.',
    ruleSetId: 'heliana', sourceBookId: 'heliana-en-v2',
    instance: { id: operationId, charges: 0, helianaCarrier: input.kind === 'object'
      ? { kind: 'object', size: input.size as 'small' | 'medium' | 'large' | 'huge' | 'gargantuan' }
      : { kind: 'creature', willing: true, nonHumanoid: true } },
    note: 'Учёт существующего носителя Костей удачи; не покупка и не создание · PDF 445',
  };
  const operation: OperationRecord = { id: operationId, campaignId, subjectId, timestamp: now,
    kind: 'material-use', outcome: 'success', summary: item.note!, changes: [item] };
  return { ...state, campaigns: state.campaigns.map(row => row === campaign
    ? { ...row, entries: [...row.entries, item], history: [operation, ...row.history] } : row) };
}

export function confirmHelianaSocketing(state: WorkspaceState, campaignId: string, operationId: string,
  hostId: string, attempt: Parameters<typeof helianaSocketingResult>[0] & { insertId?: string }, now: string): WorkspaceState {
  if (!operationId.trim() || !hostId.trim()) throw new Error('Укажите изделие и операцию');
  const subjectId = `heliana:socket:${attempt.action}:${hostId}`;
  const prior = state.campaigns.flatMap(row => row.history).find(row => row.id === operationId);
  if (prior) {
    if (prior.campaignId === campaignId && prior.kind === 'material-use' && prior.subjectId === subjectId) return state;
    throw new Error('ID операции принадлежит другому действию');
  }
  const campaign = state.campaigns.find(row => row.id === campaignId);
  const host = campaign?.entries.find(row => row.instance?.id === hostId && row.ruleSetId === 'heliana' &&
    row.sourceBookId === 'heliana-en-v2' && /^heliana:(base|enchanted|manufactured|carrier):/.test(row.materialId) && row.quantity === 1);
  if (!campaign || !host?.instance) throw new Error('Нужен отдельный экземпляр магического изделия Heliana');
  const { helianaSocket: installed, ...instance } = host.instance;
  const source = attempt.action === 'install' && campaign.entries.find(row => row.ruleSetId === 'heliana' &&
    row.sourceBookId === 'heliana-en-v2' && row.quantity >= 1 && (row.instance?.id ?? row.materialId) === attempt.insertId);
  const insert = source ? { ...source, quantity: 1, instance: source.instance ?? { id: operationId, charges: 0 } } : installed?.item;
  const definition = insert && helianaSocketInserts[insert.materialId];
  if (!insert?.instance || !definition || source === host || insert.instance.helianaSocket) throw new Error('Вставка недоступна');
  if (host.materialId.startsWith('heliana:carrier:') && (!host.instance.helianaCarrier || insert.materialId !== 'heliana:trophy:goo-luck-dice')) {
    throw new Error('Для этого носителя подтверждены только Кости удачи · PDF 445');
  }
  if (attempt.action === 'install' && host.materialId.startsWith('heliana:base:') && insert.materialId !== 'heliana:enchanted:magik-oil') {
    throw new Error('Для обычной основы здесь подтверждено только магическое масло · PDF 491');
  }
  const result = helianaSocketingResult(attempt.action === 'install'
    ? { ...attempt, occupied: installed !== undefined, insertRequiresAttunement: definition.attunement,
      hostAttunement: host.materialId.startsWith('heliana:carrier:') ? 'none' : attempt.hostAttunement } : attempt);
  const nextHost = { ...host, instance: { ...instance, ...(result.status === 'installed' && {
    helianaSocket: { item: insert, attunement: result.attunement, insertRequiresAttunement: result.insertRequiresAttunement },
  }) } };
  const label = insert.materialName ?? insert.materialId;
  const summary = result.status === 'installed' ? `Установлена вставка: ${label} · PDF 125` : result.status === 'recovered'
    ? `Вставка извлечена: ${label} · PDF 126` : `Вставка сломалась при извлечении: ${label} · PDF 126`;
  const operation: OperationRecord = { id: operationId, campaignId, subjectId, timestamp: now, kind: 'material-use',
    outcome: result.status === 'broken' ? 'failure' : 'success', summary,
    ...(result.status === 'installed' ? { duration: '1 ч · PDF 125' } : {}),
    changes: [{ ...host, quantity: -1 }, nextHost, ...(result.status === 'installed' && source ? [{ ...source, quantity: -1 }]
      : result.status === 'recovered' ? [insert] : [])],
  };
  const entries = campaign.entries.flatMap(row => row === host ? [nextHost] : result.status === 'installed' && row === source
    ? row.quantity > 1 ? [{ ...row, quantity: row.quantity - 1 }] : [] : [row]);
  if (result.status === 'recovered') entries.push(insert);
  return { ...state, campaigns: state.campaigns.map(row => row === campaign
    ? { ...row, entries, history: [operation, ...row.history] } : row) };
}
