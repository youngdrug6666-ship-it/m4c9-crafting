import runtime from './runtime.json';
import recipes from './kibbles.json';
import creatures from './creatures.json';
import {parseCraftRecipe,type PersonalCraftRecipe} from '../private/craftRecipe';
export const publicRecipes:PersonalCraftRecipe[]=recipes.map(r=>parseCraftRecipe(JSON.stringify(r)));
export const publicCreatures=creatures;
export function combinedRecipes(personal:PersonalCraftRecipe[]):PersonalCraftRecipe[]{
 const map=new Map(publicRecipes.map(r=>[r.id,r]));
 for(const r of personal){
  // An older private export may lack a mandatory condition from the book.
  // Keep the import itself untouched, combine conditions only for play.
  const required=map.get(r.id)?.specialConditions;
  map.set(r.id,required?.length
    ? {...r,specialConditions:[...new Set([...required,...(r.specialConditions??[])])]}
    : r);
 }
 return [...map.values()];
}

export const publicSrdItems=runtime.tables['src/data/helianaSrd51Items.json'] as Record<string,{name:string;page:number}>;
const linked=runtime.tables['src/data/dndsu2014LinkedRecipes.json'] as Record<string,string>;
export function publicItemIdentity(recipeId:string){
 const id=Object.hasOwn(linked,recipeId)?linked[recipeId]:undefined;
 return id&&Object.hasOwn(publicSrdItems,id)?id:undefined;
}

