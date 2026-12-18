import {expect, test} from 'vitest';
import data from '../src/encyclopedia/creatureMetadata.json';
import {findCreatureMetadata} from '../src/encyclopedia/creatures';

test('Точный ID важнее англоязычного названия и возраста другого варианта',()=>{
  expect(findCreatureMetadata('hamund-v1-young-red-dragon','Vampire Spawn')).toMatchObject({
    englishName:'Young Red Dragon',size:'large',challenge:'10',creatureType:'dragon'
  });
  expect(findCreatureMetadata('hamund-v1-wyrmling-red-dragon')).toMatchObject({
    englishName:'Red Dragon Wyrmling',size:'medium',challenge:'4'
  });
  expect(findCreatureMetadata('hamund-v1-wyrmling-shadow-dragon')).toBeUndefined();
  expect(findCreatureMetadata('other','  HELL HOUND ')).toMatchObject({challenge:'3',creatureType:'fiend'});
});
test('Записи бестиария имеют уникальные ключи и проверяемые ссылки',()=>{
  const keys=data.flatMap(row=>row.recordIds);
  expect(new Set(keys).size).toBe(keys.length);
  expect(new Set(data.map(row=>row.englishName.toLowerCase())).size).toBe(data.length);
  for(const row of data){
    expect(row.references.length).toBeGreaterThan(0);
    expect(row.challenge).toMatch(/^(\d+|1\/[248])$/);
    for(const id of row.recordIds)expect(findCreatureMetadata(id)).toBe(row);
  }
});
