import { privateTable } from "../privateRuntime/tables";
import { openHelianaCatalog } from './helianaHarvestCatalog';
import { helianaBroodmotherRecipeLinks, helianaKoboldzillaRecipeLinks, helianaSpecialHuntRecipeLinks } from './helianaHuntRecipeLinks';

const huntRecipeIds = new Set<string>([
  ...Object.values(helianaBroodmotherRecipeLinks).map(link => link.recipeId),
  ...Object.keys(helianaKoboldzillaRecipeLinks),
  ...Object.keys(helianaSpecialHuntRecipeLinks),
]);

const rarities = privateTable<Set<string>>("src/private/helianaRecipeCatalog.ts#rarities@941e2c086cb8");
const object = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const nonempty = (x: unknown): x is string => typeof x === 'string' && !!x.trim();

export const helianaHeldVariantReasons = privateTable<Map<string, string>>("src/private/helianaRecipeCatalog.ts#helianaHeldVariantReasons@e09f96ecde1d");

export interface HelianaRecipeRecord {
  id: string;
  name: string;
  pdfPage: number;
  itemType: string;
  componentType: string;
  ingredientNames: string[];
  attunement?: string;
  consumable: boolean;
  optionalMetatag?: string;
  recommendedMetatag?: string;
  retailBasis?: string;
  russianName?: string;
  localizedName?: string;
  russianPdfPage?: number;
  appendixPage?: number;
  needsSpecialProcedure: boolean;
  variants: { rarity: string; originalRarity?: string; retailGp: number | null; componentQuantity?: number; dailyGallons?: number | 'unlimited'; maxBeads?: number }[];
}

// EN PDF 127, 138–141. The target determines which component is required.
export const helianaSlayingArrowSources = privateTable<{ readonly aberration: string; readonly beast: string; readonly celestial: string; readonly construct: string; readonly dragon: string; readonly elemental: string; readonly fey: string; readonly fiend: string; readonly giant: string; readonly humanoid: string; readonly monstrosity: string; readonly ooze: string; readonly plant: string; readonly undead: string; }>("src/private/helianaRecipeCatalog.ts#helianaSlayingArrowSources@1c3ac280bc3e");

// EN PDF 130, scroll table footnote.
export const helianaScrollSchools = privateTable<{ readonly Abjuration: "construct"; readonly Biomancy: "monstrosity"; readonly Conjuration: "elemental"; readonly Divination: "celestial"; readonly Enchantment: "fey"; readonly Evocation: "fiend"; readonly Illusion: "aberration"; readonly Necromancy: "undead"; readonly Transmutation: "ooze"; }>("src/private/helianaRecipeCatalog.ts#helianaScrollSchools@59b3b7da08f7");

const scrollCreatureTypes = new Set<string>(Object.values(helianaScrollSchools));

// EN PDF 136, footnote to Robe of the Archmagi.
export const helianaArchmagiAlignments = privateTable<Map<string, string>>("src/private/helianaRecipeCatalog.ts#helianaArchmagiAlignments@06e7ca8c51ae");

export function helianaIngredientKey(name: string) {
  return name.trim().toLowerCase().replace(/^phial of mucous$/, 'phial of mucus');
}

export function helianaRecipesForComponent(
  records: readonly HelianaRecipeRecord[],
  component: { creatureType: string; name: string },
) {
  const key = helianaIngredientKey;
  return records.filter(record => {
    if (huntRecipeIds.has(record.id)) return false;
    if (record.itemType === 'scroll' && record.componentType === 'spell-school-dependent' &&
        record.ingredientNames.length === 1 && record.ingredientNames[0] === 'any') {
      return scrollCreatureTypes.has(component.creatureType);
    }
    if (record.id === 'arrow-of-slaying') {
      return Object.hasOwn(helianaSlayingArrowSources, component.creatureType) &&
        helianaSlayingArrowSources[component.creatureType as keyof typeof helianaSlayingArrowSources] === key(component.name);
    }
    if (record.id === 'robe-of-the-archmagi') {
      return helianaArchmagiAlignments.has(component.creatureType) && key(component.name) === 'skin';
    }
    return record.componentType.split('/').includes(component.creatureType) &&
      record.ingredientNames.some(name => key(name) === key(component.name));
  });
}

export function parseHelianaRecipeCatalog(text: string): HelianaRecipeRecord[] {
  const packages: unknown = JSON.parse(text.replace(/^\uFEFF/, ''));
  const ids = new Set<string>();
  return (Array.isArray(packages) ? packages : [packages]).flatMap((pack: unknown) => {
    if (!object(pack) || pack.version !== 1 || pack.source !== 'heliana-en-v2' || !Array.isArray(pack.records)) {
      throw new Error('Неверный пакет рецептов Heliana');
    }
    return pack.records.map((row: unknown) => {
      if (!object(row) || !nonempty(row.id) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(row.id) ||
          !nonempty(row.name) || !nonempty(row.itemType) || !nonempty(row.componentType) ||
          typeof row.pdfPage !== 'number' || !Number.isSafeInteger(row.pdfPage) ||
          row.pdfPage < 127 || row.pdfPage > 137 || row.status !== 'verified-held') {
        throw new Error('Повреждена запись рецепта Heliana');
      }
      if (ids.has(row.id)) throw new Error(`Повтор рецепта Heliana: ${row.id}`);
      ids.add(row.id);
      const appendixPage = row.appendixPage;
      if (appendixPage !== undefined && (typeof appendixPage !== 'number' || !Number.isSafeInteger(appendixPage) || appendixPage < 442 || appendixPage > 498)) {
        throw new Error(`Повреждена ссылка на Appendix A: ${row.name}`);
      }
      const hasRussianSource = row.russianName !== undefined || row.russianPdfPage !== undefined;
      if (row.localizedName !== undefined && !nonempty(row.localizedName)) {
        throw new Error(`Повреждено локализованное название: ${row.name}`);
      }
      if (hasRussianSource && (!nonempty(row.russianName) || typeof row.russianPdfPage !== 'number' ||
          !Number.isSafeInteger(row.russianPdfPage) || row.russianPdfPage < 1 || row.russianPdfPage > 226)) {
        throw new Error(`Повреждена ссылка на русский перевод: ${row.name}`);
      }
      const names = row.componentsAllOf ?? row.componentOptions ?? [row.component];
      if (!Array.isArray(names) || !names.length || !names.every(nonempty)) throw new Error(`Не указан ингредиент: ${row.name}`);
      const printedVariants = row.variants === undefined ? [row] : row.variants;
      if (!Array.isArray(printedVariants) || !printedVariants.length) throw new Error(`Не указана редкость: ${row.name}`);
      // The hunt table (EN PDF 388) and the item card (PDF 478) agree on uncommon.
      // Keep the disputed PDF 131 row and all existing variant indices.
      const variants = row.id === 'hammer-time' && row.pdfPage === 131 &&
          printedVariants.some(v => object(v) && v.rarity === 'rare' && v.retailGp === 1300) &&
          !printedVariants.some(v => object(v) && v.rarity === 'uncommon')
        ? [...printedVariants, { rarity: 'uncommon', retailGp: 1300 }]
        : printedVariants;
      const optionalMetatag = object(row.metatag) && row.metatag.stronglyRecommended === false &&
        nonempty(row.metatag.value) ? row.metatag.value : undefined;
      const recommendedMetatag = object(row.metatag) && row.metatag.stronglyRecommended === true &&
        nonempty(row.metatag.value) ? row.metatag.value : undefined;
      return {
        id: row.id, name: row.name, pdfPage: row.pdfPage, itemType: row.itemType, componentType: row.componentType,
        ingredientNames: names,
        ...(typeof appendixPage === 'number' ? { appendixPage } : {}),
        ...(nonempty(row.localizedName) ? { localizedName: row.localizedName.trim() } : {}),
        attunement: typeof row.attunement === 'string' ? row.attunement : undefined,
        consumable: row.consumable === true,
        optionalMetatag,
        recommendedMetatag,
        retailBasis: nonempty(row.retailBasis) ? row.retailBasis : undefined,
        ...(hasRussianSource && typeof row.russianName === 'string' && typeof row.russianPdfPage === 'number'
          ? { russianName: row.russianName, russianPdfPage: row.russianPdfPage } : {}),
        needsSpecialProcedure: [
          'procedure', 'componentOptions',
          'componentTypeOptions', 'baseQuantity', 'alignmentFromComponent', 'affectedAlignmentByCreatureType',
        ].some(field => Object.hasOwn(row, field)) || (Object.hasOwn(row, 'metatag') && !optionalMetatag && !recommendedMetatag) ||
          variants.some(variant => object(variant) &&
          ((row.id !== 'necklace-of-fireballs' && Object.hasOwn(variant, 'maxBeads')) ||
            (row.id !== 'decanter-of-endless-water' && Object.hasOwn(variant, 'dailyGallons')))),
        variants: variants.map((variant: unknown) => {
          if (!object(variant) || typeof variant.rarity !== 'string' || !rarities.has(variant.rarity) ||
              (variant.retailGp !== null && (typeof variant.retailGp !== 'number' ||
                !Number.isFinite(variant.retailGp) || variant.retailGp < 0))) throw new Error(`Повреждён вариант: ${row.name}`);
          const quantity = Object.hasOwn(variant, 'componentQuantity') ? variant.componentQuantity : row.componentQuantity;
          if (quantity !== undefined && (typeof quantity !== 'number' || !Number.isSafeInteger(quantity) ||
              quantity < 1 || names.length !== 1)) throw new Error(`Неоднозначное количество: ${row.name}`);
          const gallons = variant.dailyGallons;
          const maxBeads = variant.maxBeads;
          if (maxBeads !== undefined && maxBeads !== 3 && maxBeads !== 6) {
            throw new Error(`Неверный предел бусин: ${row.name}`);
          }
          if (gallons !== undefined && gallons !== 'unlimited' &&
              (typeof gallons !== 'number' || !Number.isSafeInteger(gallons) || gallons < 1)) {
            throw new Error(`Неверный дневной объём: ${row.name}`);
          }
          const originalRarity = variant.originalRarity ?? row.originalRarity;
          if (originalRarity !== undefined && (typeof originalRarity !== 'string' || !rarities.has(originalRarity))) {
            throw new Error(`Повреждена исходная редкость: ${row.name}`);
          }
          return { rarity: variant.rarity, retailGp: variant.retailGp,
            ...(typeof originalRarity === 'string' ? { originalRarity } : {}),
            ...(gallons !== undefined ? { dailyGallons: gallons } : {}),
            ...(maxBeads !== undefined ? { maxBeads } : {}),
            ...(typeof quantity === 'number' ? { componentQuantity: quantity } : {}) };
        }),
      };
    });
  });
}

export async function loadHelianaRecipeText(): Promise<string | undefined> {
  const db = await openHelianaCatalog();
  try {
    return await new Promise((resolve, reject) => {
      const request = db.transaction('catalog').objectStore('catalog').get('recipes');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } finally { db.close(); }
}

export async function saveHelianaRecipeText(text: string) {
  const rows = parseHelianaRecipeCatalog(text);
  if (!rows.length) throw new Error('Каталог рецептов Heliana пуст');
  const db = await openHelianaCatalog();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('catalog', 'readwrite');
      tx.objectStore('catalog').put(text, 'recipes');
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
    return rows;
  } finally { db.close(); }
}
