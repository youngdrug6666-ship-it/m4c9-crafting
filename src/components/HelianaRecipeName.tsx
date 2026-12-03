import {availableHelianaRecipeText as loadHelianaRecipeText} from '../publicData/library';
import { useEffect, useState } from 'react';
import {parseHelianaRecipeCatalog} from '../private/helianaRecipeCatalog';
import { helianaDisplayName } from '../data/dndsu2014';
export default function HelianaRecipeName({id}:{id:string}) {
  const [name,setName]=useState('Открыть рецепт');
  useEffect(()=>{let active=true;loadHelianaRecipeText().then(text=>{const record=text&&parseHelianaRecipeCatalog(text).find(r=>r.id===id);if(active&&record)setName(helianaDisplayName(record));}).catch(()=>{});return()=>{active=false;};},[id]);
  return <>{name}</>;
}
