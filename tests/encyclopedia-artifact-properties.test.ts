import {expect,test} from 'vitest';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {artifactBands,artifactTables,type ArtifactKey} from '../src/encyclopedia/artifactProperties';
import {itemDescriptions} from '../src/encyclopedia/descriptions';
import ItemPropertyDetails from '../src/components/ItemPropertyDetails';
const keys=Object.keys(artifactTables) as ArtifactKey[];
test('Свойства артефактов покрывают каждое значение к100 один раз',()=>{
 expect(keys.map(key=>artifactBands(key).length)).toEqual([9,9,18,19]);
 for(const key of keys){
  const bands=artifactBands(key);
  for(let n=1;n<=100;n++)expect(bands.filter(b=>b.from<=n&&b.to>=n)).toHaveLength(1);
  expect(bands.every(b=>b.effect.length>10&&b.from<=b.to)).toBe(true);
 }
 expect(artifactBands('majorDetriment').find(b=>b.from===51)?.to).toBe(60);
 expect(artifactBands('minorDetriment').find(b=>b.from===71)?.to).toBe(80);
});
test('Восемь артефактов сохраняют числа свойств, исключения и источники',()=>{
 const rows=itemDescriptions.filter(x=>x.artifactCounts&&x.itemId.startsWith('hamund-v3-item-artifact-'));
 expect(rows).toHaveLength(8);
 const patterns={minorBenefit:/([1-4]) мал[а-я]+ положитель/,majorBenefit:/([1-4]) основн[а-я]+ положитель/,minorDetriment:/([1-4]) мал[а-я]+ отрицатель/,majorDetriment:/([1-4]) основн[а-я]+ отрицатель/};
 for(const row of rows){
  const text=row.effects.find(e=>e.startsWith('Случайные свойства'))!;
  const html=renderToStaticMarkup(createElement(ItemPropertyDetails,{id:row.itemId}));
  expect(html).toContain('таблицы к100');
  expect(html).not.toContain('пока не подключены');
  for(const key of keys){
   const count=row.artifactCounts![key]??0;
   const match=text.match(patterns[key]);
   expect(count,row.itemId+key).toBe(Number(match?.[1]??match?.[2]??0));
   expect(html.includes(artifactTables[key].label+' · ')).toBe(count>0);
   if(count)for(const page of artifactTables[key].pages)
    expect(row.references.some(r=>r.bookId==='dmg-2014'&&r.printedPage===page&&r.pdfPage===page+1)).toBe(true);
  }
  const demon=row.itemId.split('artifact-')[1].split('-')[0];
  const page=142+2*['baphomet','grazzt','demogorgon','juiblex','zuggtmoy','yeenoghu','orcus','fraz'].indexOf(demon);
  expect(row.references.some(r=>r.bookId==='mtof-2018'&&r.pdfPage===page&&r.printedPage===page-2)).toBe(true);
  const table=row.effects.find(line=>line.startsWith('Безумие ')&&line.includes('(к100)'))!;
  expect(table.match(/\d\d–\d\d/g)).toEqual(['01–20','21–40','41–60','61–80',...(demon==='grazzt'?['81–90','91–00']:['81–00'])]);
  if(demon==='juiblex')expect(row.creatures?.[0].monsterId).toBe('hamund-v1-gray-ooze');
  expect(row.verificationStatus).toBe(['yeenoghu','baphomet','juiblex','orcus','demogorgon','zuggtmoy','fraz'].includes(demon)?'confirmed':'partial');
 }
});

test('Сфера драконов показывает только три нужных таблицы и не получает безумие князей',()=>{
 const rows=itemDescriptions.filter(x=>x.artifactCounts);
 expect(rows).toHaveLength(9);
 const row=rows.find(x=>x.itemId==='orb-of-dragonkind')!;
 expect(row.artifactCounts).toEqual({minorBenefit:2,minorDetriment:1,majorDetriment:1});
 const html=renderToStaticMarkup(createElement(ItemPropertyDetails,{id:row.itemId}));
 for(const key of keys){
  expect(html.includes(artifactTables[key].label+' · ')).toBe(key!=='majorBenefit');
  if(key!=='majorBenefit')for(const page of artifactTables[key].pages)
   expect(row.references.some(r=>r.bookId==='dmg-2014'&&r.printedPage===page&&r.pdfPage===page+1)).toBe(true);
 }
 expect(row.effects.some(line=>line.startsWith('Безумие '))).toBe(false);
});
