export interface LocalizedName { ru: string; en?: string }
export interface SourceReference { bookId: string; page?: number; section?: string }
export type DataOrigin = 'licensed' | 'open-content' | 'user-import' | 'user-created' | 'adapted' | 'demo';
export interface BaseRecord { id: string; name: LocalizedName; source: SourceReference; origin: DataOrigin }
export interface Money { amount: number; currency: string; basis: string }
export interface Item extends BaseRecord { kind: string; rarity?: string; attunement?: boolean; price?: Money; recipeIds: string[] }
export interface Monster extends BaseRecord { kind: string; challenge?: string; harvestEntryIds: string[] }
export interface Material extends BaseRecord { category: string; rarity?: string; price?: Money; weight?: number; harvestEntryIds: string[]; recipeIds: string[] }
export interface RecipeIngredient { materialId: string; quantity: number; unit: string }
export interface CraftingCheck { skill: string; dc?: number; note?: string }
export interface Recipe extends BaseRecord { itemId: string; ruleSetId: string; ingredients: RecipeIngredient[]; tools: string[]; checks: CraftingCheck[]; duration?: string; cost?: Money; specialConditions?: string[] }
export interface HarvestEntry extends BaseRecord { monsterId: string; materialId: string; ruleSetId: string; quantity?: number; unit?: string; conditions: string; check?: CraftingCheck }
export interface SourceBook { id: string; name: LocalizedName; status: 'demo' | 'verified' | 'planned' }
export interface RuleSet { id: string; name: LocalizedName; kind: 'crafting' | 'harvesting'; source: SourceReference; status: 'demo' | 'verified' | 'planned' }
export type HelianaDragonProtection = 'unknown' | 'none' | 'resistant' | 'immune';
export interface HelianaCraftStage { dc: number; flaws: number; boons: number }
export type HelianaCraftEssence = 'none' | 'frail' | 'robust' | 'potent' | 'mythic' | 'deific';
export interface HelianaInstalledInsert { item: InventoryLine; attunement: 'none' | 'optional' | 'required'; insertRequiresAttunement: boolean }
export interface InventoryInstance { id: string; charges: number; corpseFlowerMusk?: { shelfLifeDays: number; daysSinceDeath: number }; helianaBreathSac?: { creature: string; fireProtection: HelianaDragonProtection; coldProtection?: HelianaDragonProtection }; helianaMeal?: { portions: number; remaining: number; delayedFlaws?: readonly (5 | 6)[] }; helianaManufacturing?: HelianaCraftStage & { tool: string; batchQuantity?: 20; batchHours?: 1 }; helianaEnchanting?: HelianaCraftStage & { essence: HelianaCraftEssence; consumableBase?: 'potion-base' | 'spell-scroll-base'; forgedBase?: { materialId: string; materialName: string; manufacturingHours?: number }; enchantingHours?: number }; helianaCarrier?: { kind: 'object'; size: 'small' | 'medium' | 'large' | 'huge' | 'gargantuan' } | { kind: 'creature'; willing: true; nonHumanoid: true }; helianaSocket?: HelianaInstalledInsert }
export interface InventoryLine { instance?: InventoryInstance; materialName?: string; materialId: string; ruleSetId: string; sourceBookId: string; unit: string; quantity: number; note?: string }
export interface OperationRecord { harvestBody?: import("../features/harvestBody").BodyStamp; id: string; kind: 'harvest' | 'craft' | 'material-use' | 'hag-disease' | 'transfer' | 'trade'; campaignId: string; subjectId: string; outcome: 'success' | 'failure' | 'partial'; timestamp: string; summary: string; changes: Array<{ materialId: string; materialName?: string; quantity: number; unit: string; instance?: InventoryInstance }>; duration?: string;
 hamundV2Harvest?: { retryableRowIds: string[]; corpseKey?: string; restoredFrom?: string };
 hamundV3Scavenger?: { rowId: string; disadvantageTotal: number; recoveredPriceGp?: number | null };
 hamundV3SpellHarvest?: import('../rulesets/hamundV3SpellHarvest').V3SpellHarvest;
 hamundV3Mundane?: { formula: 'dnd-2014-downtime'; rawMaterialsGp: number; workdays: number };
 hagDisease?: import("../rulesets/hamundV2HagDisease").HagDiseaseCase;
 shieldReworkSourceId?:string;
 craftedResult?:{itemId:string;recipeId:string;name:string;quantity:1;initialCharges?:number;initialUses?:number;storyCraft?:true;variant?:string;itemChoice?:string;ruleSetId:'hamund-v1-crafting'|'hamund-v2-crafting'|'hamund-v3-crafting';bookId:'hamund-v1-ru'|'hamund-v2-ru'|'hamund-v3-ru';pdfPage:number;sourceEdition?:'en'};
 craftingDetails?:{ruleSetId:'hamund-v1-crafting'|'hamund-v2-crafting'|'hamund-v3-crafting';workweeks:number;costGp:number;npcFeeGp?:number;componentDeductionGp?:number;profession:string;sourceRulePages:number[]};
}
export interface CampaignCharacter { id: string; name: string; entries: InventoryLine[] }
export interface CampaignInventory { archived?: true; gameSystems?: import('../features/gameSystems').GameSystem[]; characters?: CampaignCharacter[]; id: string; name: string; entries: InventoryLine[]; history: OperationRecord[]; divineSupplies?: import('../rulesets/hamundV3DivineSupplies').RecordedDivineSupplyBatch[]; hamundV3Trophies?: import('../rulesets/hamundV3Trophies').V3Trophy[] }
export interface WorkspaceState { version: 1; campaigns: CampaignInventory[]; selectedCampaignId?: string }
export interface CustomRecipe extends Recipe { origin: 'user-created' | 'adapted' }
