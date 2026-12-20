import { isSystemEnabled, systemForBook } from '../features/gameSystems';
import type { CampaignInventory } from '../types/catalog';
import type { PlayerRecord } from './catalog';
import { lineKey } from '../features/engine';

export type MissingIngredient = {id?:string; name:string; unit:string; quantity:number};
type IngredientStock = Omit<MissingIngredient,'quantity'> & {amount:number; held:number};

export const rulesBySource: Record<string, string> = {
  'hamund-v1-ru': 'hamund-v1',
  'hamund-v2-ru': 'hamund-v2',
  'hamund-v3-ru': 'hamund-v3',
  'kibbles-ru': 'kibbles',
};

export function rankBookIngredients(records: readonly PlayerRecord[], campaign: CampaignInventory,includeOrdinary=false) {
  const stock = new Map(campaign.entries.filter(line => !line.instance).map(line => [lineKey(line), line.quantity]));
  const sacs={fireProtection:0,coldProtection:0};
  const minds=new Map<string,number>();
  const helianaBases = new Map<string, number>();
  for (const line of campaign.entries) {
    if(line.materialId==='hamund-v2-cranium-rat-swarm-mind'&&line.instance?.id&&line.quantity===1){
      const key=lineKey({...line,instance:undefined});
      minds.set(key,(minds.get(key)??0)+1);
    }
    if (line.ruleSetId === 'heliana' && line.sourceBookId === 'heliana-en-v2' &&
        line.unit === 'шт.' && line.instance && line.quantity === 1) {
      if(line.materialId==='heliana:dragon:breath-sac'){
        for(const tag of ['fireProtection','coldProtection'] as const){
          if(['immune','resistant'].includes(line.instance.helianaBreathSac?.[tag]??''))sacs[tag]++;
        }
      }
      helianaBases.set(line.materialId, (helianaBases.get(line.materialId) ?? 0) + 1);
    }
  }
  const results = records.flatMap(recipe => {
    const system = systemForBook(recipe.source);
    if (system && !isSystemEnabled(campaign,system)) return [];
    if (recipe.section !== 'recipes' || recipe.blocked) return [];
    if (recipe.enchantmentStock) {
      const {baseIds, baseCount, variants} = recipe.enchantmentStock;
      const baseHeld = [...new Set([...baseIds,...(includeOrdinary?recipe.enchantmentStock.ordinary??[]:[])])].reduce((sum, id) => sum + (helianaBases.get(id) ?? 0), 0);
      const options = variants.map(variant => {
        const byId=new Map<string,IngredientStock>();
        for(const part of variant.ingredients){
          const amount=(byId.get(part.id)?.amount??0)+part.quantity;
          const protection=part.id!=='heliana:dragon:breath-sac'?undefined:
            recipe.id==='frost-brand'?'coldProtection':['necklace-of-fireballs','flame-tongue'].includes(recipe.id)?'fireProtection':undefined;
          const held=protection?sacs[protection]:stock.get(lineKey({materialId:part.id,ruleSetId:'heliana',sourceBookId:'heliana-en-v2',unit:'шт.'}))??0;
          const name=protection?part.name+' · дракон с сопротивлением или иммунитетом к '+(protection==='fireProtection'?'огню':'холоду'):part.name;
          byId.set(part.id,{id:part.id,name,unit:'шт.',amount,held});
        }
        const lines=[...byId.values()];
        lines.push({ name:'Подходящая готовая основа', unit:'шт.', amount:baseCount, held:baseHeld });
        return { recipe, lines, variantLabel:variant.label, variantId:variant.referenceId, hasStock:lines.some(line => line.held > 0),
          missing:lines.filter(line => line.amount > line.held).map(line => ({...line, quantity:line.amount - line.held})) };
      });
      const score=(option:typeof options[number])=>option.lines.reduce((sum,line)=>sum+Math.min(1,line.held/line.amount),0)/option.lines.length;
      const best=options.sort((a,b)=>Number(b.hasStock)-Number(a.hasStock)||a.missing.length-b.missing.length||score(b)-score(a))[0];
      return best ? [best] : [];
    }
    const ruleSetId = rulesBySource[recipe.source];
    if (recipe.section !== 'recipes' || !ruleSetId || recipe.blocked || !recipe.ingredients?.length) return [];
    const needs = new Map<string, IngredientStock>();
    for (const ingredient of recipe.ingredients) {
      if (!ingredient.unit || ingredient.quantity === undefined || !Number.isFinite(ingredient.quantity) || ingredient.quantity <= 0) return [];

      const key = lineKey({materialId:ingredient.id, ruleSetId, sourceBookId:recipe.source, unit:ingredient.unit});
      const previous = needs.get(key)?.amount ?? 0;
      needs.set(key, { id:ingredient.id, name:ingredient.name, unit:ingredient.unit, amount:previous + ingredient.quantity, held:(ingredient.id==='hamund-v2-cranium-rat-swarm-mind'?minds:stock).get(key) ?? 0 });
    }
    const lines = [...needs.values()];
    const missing = lines.filter(line => line.amount - line.held > 4 * Number.EPSILON * Math.max(line.amount, line.held));
    return [{ recipe, lines, variantLabel:undefined, variantId:undefined, missing: missing.map(line => ({ ...line, quantity:line.amount - line.held })), hasStock:lines.some(line => line.held > 0) }];
  });
  return {
    all: results,
    ready: results.filter(row => !row.missing.length),
    almost: results.filter(row => row.hasStock && row.missing.length === 1),
  };
}
