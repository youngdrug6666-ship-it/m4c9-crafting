import {privateTable} from '../privateRuntime/tables';

export function hamundV3MaterialUse(id:string):string|undefined {
 switch(id){
  case 'hamund-v3-corpse-collector-oil':
   return privateTable<string>("src/components/HamundV3MaterialDetail.tsx#text@de53b7a76220c100");
  case 'hamund-v3-howler-teeth':
   return privateTable<string>("src/components/HamundV3MaterialDetail.tsx#text@dd5af0c357914b2c");
  case 'hamund-v3-rot-troll-blood':
   return privateTable<string>("src/components/HamundV3MaterialDetail.tsx#text@fecb7e2734a6ca33");
  default:return undefined;
 }
}
