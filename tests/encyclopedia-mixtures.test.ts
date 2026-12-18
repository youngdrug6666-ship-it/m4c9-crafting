import {test,expect} from 'vitest';
import {findItemDescription} from '../src/encyclopedia/descriptions';
import {hasCompleteDescription} from '../src/encyclopedia/types';

test('Три качества двух алхимических смесей не наследуют длительное горение',()=>{
 const groups=[['fbb0c7f6b7f5','96ad1dec8740','d1d112df8457'],['f4cbd73a43b8','a5cbeb96e516','a065ceaf3cf4']];
 groups.forEach((ids,g)=>ids.forEach((key,i)=>{
  const x=findItemDescription('kibbles-alchemy-'+key)!;
  expect(x.rarity).toMatchObject({status:'confirmed',value:['common','uncommon','rare'][i]});
  expect(x.summary).toContain(g ? (i+2)+'к10' : (4+2*i)+'к4');
  expect(x.effects.join(' ')).not.toContain('1к4 урона огнём');
  expect(x.references.map(r=>r.pdfPage)).toEqual([35,31]);
 }));
 expect(findItemDescription('kibbles-alchemy-4e3f8a7ef493')!.effects.join(' ')).toContain('1к4 урона огнём');
});
test('Рецепт Мантии Разума не подтверждает её свойства и настройку',()=>{
 const x=findItemDescription('kibbles-psionics-4c373be98b4d')!;
 expect(x.attunement.status).toBe('missing');
 expect(hasCompleteDescription(x)).toBe(false);
 expect(x.references.map(r=>r.pdfPage)).toEqual([72,61,64]);
 expect(x.effects.join(' ')).toContain('4 проверок СЛ 15');
});
test('Свойства предметов и ограничения сверяются по конкретным вариантам',()=>{
 for(const [id,page,value] of [
  ['kibbles-enchanting-bc24b0c78111',88,'максимум 2'],
  ['kibbles-enchanting-80ee8dcf41de',91,'Ошейник Шквала'],
  ['longspike',465,'Грибковую инфекцию'],
  ['gunnspier',489,'3к8'],
  ['kobold-wristbow',491,'бонусное действие'],
  ['kobbold-flaymefrower',490,'4к6'],
  ['caltrooze',443,'1к4'],
  ['bomboozler',442,'к10']
 ] as const){
  const card=findItemDescription('', '',[id])!;
  expect(card.references[0].pdfPage).toBe(page);
  expect(card.effects.join(' ')).toContain(value);
  expect(hasCompleteDescription(card)).toBe(true);
 }
});

test('показывает оба режима очень редкой разновидности и свойства огненного клинка',()=>{
 for(const [id,page,terms] of [
  ['bomboozler',443,['Ловкость рук','Скрытность','100 раундов','инициативы 20']],
  ['rod-of-lordly-might',223,['2к6 урона огнём','40 футов','СЛ 17']]
 ] as const){
  const card=findItemDescription('', '',[id])!;
  expect(hasCompleteDescription(card)).toBe(true);
  expect(card.references.map(r=>r.pdfPage)).toContain(page);
  for(const term of terms) expect(card.effects.join(' ')).toContain(term);
 }
});
