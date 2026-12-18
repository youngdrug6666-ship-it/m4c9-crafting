import {expect,test} from 'vitest';
import {spellMentionReview,spellReviewHash} from '../scripts/encyclopedia-review.mjs';

test('Одинаковые варианты не умножают очередь. Уже связанные правила исключены',()=>{
 const rows=['one','two'].map(id=>({section:'items',id,source:'test',descriptionId:'family'}));
 const spells={fly:{name:'Полёт'},light:{name:'Свет'}};
 const entry={itemId:'family',effects:['«Полет» и «полёт»','«Свет»','«Полёт»'],spells:[spells.light]};
 const result=spellMentionReview([...rows,{section:'recipes',id:'recipe',descriptionId:'family'}],
  [entry,{...entry,itemId:'private'}],spells);
 expect(result.status).toBe('candidates-only');
 expect(result.candidates).toHaveLength(1);
 expect(result.candidates[0].cards.map(c=>c.id)).toEqual(['one','two']);
 expect(result.candidates[0].mentions).toEqual([{name:'Полет',spellIds:['fly'],effectIndexes:[0,2]}]);
 expect(entry.spells).toEqual([spells.light]);
});
test('Омонимы остаются кандидатами, а не автоматическими связями',()=>{
 const result=spellMentionReview([{section:'items',id:'a',descriptionId:'a'}],
  [{itemId:'a',effects:['«Сон»']}],{one:{name:'Сон'},two:{name:'сон'}});
 expect(result.candidates[0].mentions[0].spellIds).toEqual(['one','two']);
});

test('При изменении текста, появлении омонима или нового названия нужна повторная сверка',()=>{
 const rows=[{section:'items',id:'a',descriptionId:'a'}];
 const effects=['«Свет» длится час. «Тьма»'];
 const decisions={a:{hash:spellReviewHash(effects),rules:{light:'inline'}}};
 const run=(lines,extra={})=>spellMentionReview(rows,[{itemId:'a',effects:lines}],{light:{name:'Свет'},darkness:{name:'Тьма'},...extra},decisions);
 expect(run(effects).reviewed[0].mentions[0].disposition).toBe('inline');
 expect(run(effects).candidates[0].mentions.map(m=>m.name)).toEqual(['Тьма']);
 expect(run(['«Свет»']).reviewed).toEqual([]);
 expect(run(['«Свет»']).candidates[0].mentions[0].name).toBe('Свет');
 expect(run(effects,{other:{name:'Свет'}}).reviewed).toEqual([]);
});
