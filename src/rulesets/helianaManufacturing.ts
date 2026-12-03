import { privateTable } from "../privateRuntime/tables";
// Heliana EN PDF 107–109 (printed pp. 106–108).
export const helianaToolAbilities = privateTable<{ readonly alchemist: readonly ["intelligence"]; readonly brewer: readonly ["constitution"]; readonly calligrapher: readonly ["dexterity"]; readonly carpenter: readonly ["dexterity", "strength"]; readonly cartographer: readonly ["dexterity", "intelligence"]; readonly cobbler: readonly ["dexterity", "intelligence"]; readonly cook: readonly ["constitution"]; readonly glassblower: readonly ["constitution", "dexterity"]; readonly herbalism: readonly ["intelligence"]; readonly jeweller: readonly ["dexterity"]; readonly leatherworker: readonly ["dexterity"]; readonly mason: readonly ["strength"]; readonly painter: readonly ["dexterity"]; readonly poisoner: readonly ["dexterity", "intelligence"]; readonly potter: readonly ["dexterity"]; readonly smith: readonly ["constitution", "strength"]; readonly tinker: readonly ["dexterity"]; readonly weaver: readonly ["constitution", "dexterity"]; readonly woodcarver: readonly ["dexterity", "strength"]; }>("src/rulesets/helianaManufacturing.ts#helianaToolAbilities@902d921319c3");

export const helianaManufacturingCategories = privateTable<{ readonly 'adventuring-gear': { readonly dc: number; readonly hours: number; }; readonly ammunition: { readonly dc: number; readonly hours: number; readonly quantity: number; }; readonly instrument: { readonly dc: number; readonly hours: number; }; readonly 'potion-base': { readonly dc: number; readonly hours: number; readonly materialsGp: number; }; readonly ring: { readonly dc: number; readonly hours: number; }; readonly rod: { readonly dc: number; readonly hours: number; }; readonly staff: { readonly dc: number; readonly hours: number; }; readonly wand: { readonly dc: number; readonly hours: number; }; readonly 'spell-scroll-base': { readonly dc: number; readonly hours: number; readonly materialsGp: number; }; readonly 'simple-weapon': { readonly dc: number; readonly hours: null; }; readonly 'martial-weapon': { readonly dc: number; readonly hours: null; }; readonly 'magitech-firearm': { readonly dc: number; readonly hours: null; }; readonly 'wondrous-item': { readonly dc: number; readonly hours: number; }; }>("src/rulesets/helianaManufacturing.ts#helianaManufacturingCategories@d31ec6d59370");

export const helianaArmourManufacturing = privateTable<{ readonly padded: { readonly dc: number; readonly hours: number; readonly materialsGp: number; readonly tools: readonly ["leatherworker", "weaver"]; }; readonly leather: { readonly dc: number; readonly hours: number; readonly materialsGp: number; readonly tools: readonly ["leatherworker"]; }; readonly 'studded-leather': { readonly dc: number; readonly hours: number; readonly materialsGp: number; readonly tools: readonly ["leatherworker"]; }; readonly hide: { readonly dc: number; readonly hours: number; readonly materialsGp: number; readonly tools: readonly ["leatherworker"]; }; readonly 'chain-shirt': { readonly dc: number; readonly hours: number; readonly materialsGp: number; readonly tools: readonly ["smith"]; }; readonly 'scale-mail': { readonly dc: number; readonly hours: number; readonly materialsGp: number; readonly tools: readonly ["smith"]; }; readonly breastplate: { readonly dc: number; readonly hours: number; readonly materialsGp: number; readonly tools: readonly ["smith"]; }; readonly 'half-plate': { readonly dc: number; readonly hours: number; readonly materialsGp: number; readonly tools: readonly ["smith"]; }; readonly 'ring-mail': { readonly dc: number; readonly hours: number; readonly materialsGp: number; readonly tools: readonly ["smith"]; }; readonly 'chain-mail': { readonly dc: number; readonly hours: number; readonly materialsGp: number; readonly tools: readonly ["smith"]; }; readonly splint: { readonly dc: number; readonly hours: number; readonly materialsGp: number; readonly tools: readonly ["smith"]; }; readonly plate: { readonly dc: number; readonly hours: number; readonly materialsGp: number; readonly tools: readonly ["smith"]; }; readonly shield: { readonly dc: number; readonly hours: number; readonly materialsGp: number; readonly tools: readonly ["carpenter", "smith", "woodcarver"]; }; }>("src/rulesets/helianaManufacturing.ts#helianaArmourManufacturing@ba9d35405671");

export function helianaManufacturingCheck(input: {
  tool: keyof typeof helianaToolAbilities;
  ability: typeof helianaToolAbilities[keyof typeof helianaToolAbilities][number];
  baseDc: number;
  proficient: boolean;
  gmApprovedGuidance: boolean;
  useDifficultMaterialsRule: boolean;
}) {
  const abilities: readonly string[] = helianaToolAbilities[input.tool];
  if (!abilities.includes(input.ability) || !Number.isSafeInteger(input.baseDc) || input.baseDc <= 0) {
    throw new RangeError('Недопустимая проверка изготовления Heliana');
  }
  return {
    dc: input.baseDc + (input.useDifficultMaterialsRule ? 5 : 0),
    disadvantage: !input.proficient && !input.gmApprovedGuidance,
    addToolProficiency: input.proficient,
  };
}

// EN PDF 110–111, 124. The reload rule specifies purchase value.
export function helianaTommybowPurchaseGp(model: 'light' | 'hand' | 'heavy', reload: number) {
  if (!Number.isSafeInteger(reload) || reload < 1 || reload > 6) {
    throw new RangeError('Недопустимая ёмкость томми-арбалета');
  }
  return { light: 25, hand: 75, heavy: 50 }[model] * reload;
}

export type HelianaManufacturingTool = keyof typeof helianaToolAbilities;

export function parseHelianaWeaponTable(text: string) {
  const data = JSON.parse(text);
  if (data?.source !== 'Heliana EN v2_01' || !Array.isArray(data.groups)) throw new Error('Ожидалась таблица оружия Heliana');
  const ids = new Set<string>();
  if (!data.groups.length) throw new Error("Таблица оружия пуста");
  const weapons = (data.groups as unknown[]).flatMap(group => {
    const { pdf, dc, rows } = group as { pdf: number; dc: number; rows: unknown[] };
    if (![110, 111].includes(pdf) || ![14, 17, 19].includes(dc) || !Array.isArray(rows)) throw new Error('Недопустимая группа оружия');
    return rows.map(row => {
      if (!Array.isArray(row)) throw new Error('Недопустимая строка оружия');
      const [name, cp, toolsText, hours, quantity] = row;
      if (typeof name !== 'string' || !/^[a-z ,]+$/i.test(name) || typeof toolsText !== 'string' ||
          (cp !== null && (!Number.isSafeInteger(cp) || cp <= 0)) ||
          typeof hours !== 'number' || !Number.isFinite(hours) || hours <= 0 ||
          !Number.isSafeInteger(quantity) || quantity <= 0) throw new Error('Недопустимые параметры оружия');
      const tools = toolsText.split(' ') as HelianaManufacturingTool[];
      if (!tools.every(tool => Object.hasOwn(helianaToolAbilities, tool))) throw new Error('Неизвестный инструмент');
      const id = name.toLowerCase().replaceAll(',', '').replaceAll(' ', '-');
      if (ids.has(id)) throw new Error('Повтор строки оружия');
      ids.add(id);
      return { id, name, gp: cp === null ? null : cp / 100, tools, hours: hours as number, quantity: quantity as number, pdf, dc };
    });
  });
  if (!weapons.length) throw new Error("Таблица оружия пуста");
  return weapons;
}

export type HelianaWeaponRow = ReturnType<typeof parseHelianaWeaponTable>[number];

export function helianaWeaponAvailable(row: HelianaWeaponRow) {
  return row.gp !== null && row.id !== 'dart' && row.id !== 'longsword';
}

export function helianaTommybowModel(id: string) {
  return (['light', 'hand', 'heavy'] as const).find(model => id === `tommybow-${model}`);
}

export function helianaWeaponTerms(row: HelianaWeaponRow, custom?: { reload: number; materialCp: number }) {
  const model = helianaTommybowModel(row.id);
  if (!model) {
    if (custom || !helianaWeaponAvailable(row)) throw new Error('Стоимость оружия не подтверждена');
    return { gp: row.gp!, id: row.id, name: row.name, pages: String(row.pdf) };
  }
  if (!custom || !Number.isSafeInteger(custom.materialCp) || custom.materialCp <= 0) {
    throw new Error('Мастер должен подтвердить стоимость сырья');
  }
  helianaTommybowPurchaseGp(model, custom.reload);
  return {
    gp: custom.materialCp / 100, id: `${row.id}-reload-${custom.reload}`,
    name: `${row.name} · перезарядка (${custom.reload})`, pages: `${row.pdf}, 124; сырьё по решению мастера (PDF 107)`,
  };
}

export const helianaCustomManufacturing = privateTable<{ readonly 'adventuring-gear': { readonly name: string; readonly suggestedTool: "leatherworker"; }; readonly ammunition: { readonly name: string; readonly suggestedTool: "woodcarver"; }; readonly instrument: { readonly name: string; readonly suggestedTool: "woodcarver"; }; readonly ring: { readonly name: string; readonly suggestedTool: "jeweller"; }; readonly rod: { readonly name: string; readonly suggestedTool: "woodcarver"; }; readonly staff: { readonly name: string; readonly suggestedTool: "woodcarver"; }; readonly wand: { readonly name: string; readonly suggestedTool: "woodcarver"; }; readonly 'wondrous-item': { readonly name: string; readonly suggestedTool: "jeweller"; }; }>("src/rulesets/helianaManufacturing.ts#helianaCustomManufacturing@8981bfe84ab4");
export type HelianaCustomManufacturing = keyof typeof helianaCustomManufacturing;
export const helianaConsumableBases = {
  'potion-base': { ...helianaManufacturingCategories['potion-base'], name: 'Основа зелья',
    suggestedTool: 'alchemist', tools: ['alchemist', 'brewer', 'herbalism'] },
  'spell-scroll-base': { ...helianaManufacturingCategories['spell-scroll-base'], name: 'Основа свитка заклинания',
    suggestedTool: 'calligrapher', tools: ['calligrapher', 'cartographer', 'painter'] },
} as const;
export type HelianaConsumableBase = keyof typeof helianaConsumableBases;
