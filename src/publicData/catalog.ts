import runtime from './runtime.json';
import recipes from './kibbles.json';
import creatures from './creatures.json';
import {parseCraftRecipe,type PersonalCraftRecipe} from '../private/craftRecipe';
export const publicRecipes:PersonalCraftRecipe[]=recipes.map(r=>parseCraftRecipe(JSON.stringify(r)));
export const publicCreatures=creatures;
export function combinedRecipes(personal:PersonalCraftRecipe[]):PersonalCraftRecipe[]{
 const map=new Map(publicRecipes.map(r=>[r.id,r]));
 for(const r of personal)map.set(r.id,r);
 return [...map.values()];
}

export const publicSrdItems=runtime.tables['src/data/helianaSrd51Items.json'] as Record<string,{name:string;page:number}>;
const linked=runtime.tables['src/data/dndsu2014LinkedRecipes.json'] as Record<string,string>;
export function publicItemIdentity(recipeId:string){const id=linked[recipeId];return id&&Object.hasOwn(publicSrdItems,id)?id:undefined;}

