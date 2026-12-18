import runtime from '../publicData/runtime.json';
import {playerText} from '../player/text';
const spells=runtime.tables['src/data/dndsu2014Spells.json'] as Record<string,{name:string;englishName:string}>;
const names=new Map(Object.entries(spells).map(([name,row])=>[name.toLowerCase(),row.name]));
const escaped=[...names.keys()].sort((a,b)=>b.length-a.length).map(name=>name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
const spellPattern=new RegExp('(?<![A-Za-z])('+escaped.join('|')+')(?![A-Za-z])','gi');
/** Applied to effect prose only: names/IDs and the underlying rules are untouched. */
export const referenceEffectText=(text:string)=>playerText(text.replace(spellPattern,match=>names.get(match.toLowerCase())??match));
