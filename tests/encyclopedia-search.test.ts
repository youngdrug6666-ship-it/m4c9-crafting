import {it,expect} from 'vitest';
import {createCatalogSearch,searchTextMatches} from '../src/encyclopedia/search';
import type {PlayerRecord} from '../src/player/catalog';
it('matches bilingual words, inflections, yo and bounded typing errors',()=>{
 for(const query of ['черный жемчуг','чёрный жемчуг','жемчуга','black pearl','жемчгу','жемчкг'])
  expect(searchTextMatches('Чёрный жемчуг Black Pearl',query),query).toBe(true);
 expect(searchTextMatches('Чёрный жемчуг','рубин')).toBe(false);
 expect(searchTextMatches('меч','мяч')).toBe(false);
 expect(searchTextMatches('Латы +2','латы +1')).toBe(false);
});
it('expands only existing graph links and preserves same-id recipe/item sections',()=>{
 const records:PlayerRecord[]=[
  {id:'spawn',section:'monsters',name:'Порождение вампира',aliases:'Vampire Spawn',source:'hamund'},
  {id:'fang',section:'materials',name:'Клык',source:'hamund',related:['spawn']},
  {id:'dagger',section:'recipes',name:'Кинжал кражи жизни',source:'hamund',ingredients:[{id:'fang',name:'Клык',quantity:2}]},
  {id:'dagger',section:'items',name:'Кинжал кражи жизни',source:'hamund',related:['dagger']},
  {id:'foreign',section:'materials',name:'Клык',source:'heliana'},
 ];
 const search=createCatalogSearch(records);
 const found=search('вампира');
 expect(found.map(row=>row.record.id)).toEqual(['spawn','fang','dagger']);
 expect(found.map(row=>row.distance)).toEqual([0,1,2]);
 expect(search('вампира',{maxDepth:3}).filter(row=>row.record.id==='dagger')).toHaveLength(2);
 expect(search('вампира',{related:false})).toHaveLength(1);
 expect(search('вампира',{maxDepth:3}).some(row=>row.record.id==='foreign')).toBe(false);
 expect(search('')).toHaveLength(5);
});
it('searches official and preserved alternative translations through the common description layer',()=>{
 const search=createCatalogSearch([{id:'luck-blade',section:'items',name:'Клинок удачи',source:'heliana'}]);
 for(const query of ['Luck Blade','Меч удачи','Клинок удачи'])expect(search(query)).toHaveLength(1);
});

it('finds verified property variants through their family card in both languages',()=>{
 const records:PlayerRecord[]=[{id:'bag-of-tricks-any',section:'items',name:'Сумка фокусов',source:'heliana-en-v2'},{id:'crystal-ball',section:'items',name:'Хрустальный шар',source:'heliana-en-v2'}];
 const search=createCatalogSearch(records);
 expect(search('Bag of Tricks gray',{related:false}).map(row=>row.record.id)).toEqual(['bag-of-tricks-any']);
 expect(search('Crystal Ball of Mind Reading',{related:false}).map(row=>row.record.id)).toEqual(['crystal-ball']);
 expect(search('шар чтения мыслей',{related:false}).map(row=>row.record.id)).toEqual(['crystal-ball']);
});

it('finds recipes through exact material references in held variants',()=>{
 const search=createCatalogSearch([
  {id:'ingot',section:'materials',name:'Адамантиновый слиток',source:'heliana-en-v2'},
  {id:'armour',section:'recipes',name:'Доспех',source:'heliana-en-v2',referenceVariants:[
   {id:'held',label:'Версия',status:'blocked',ingredients:[{id:'ingot',name:'Адамантин'}],facts:[],conditions:[],references:[]},
  ]},
 ]);
 expect(search('слиток').map(({record,distance})=>[record.id,distance])).toEqual([['ingot',0],['armour',1]]);
});

it('finds a material through a verified use absent from its name',()=>{
 const search=createCatalogSearch([{id:'hamund-v1-aarakocra-heart',section:'materials',name:'Сердце ааракокры',source:'hamund-v1-ru'}]);
 expect(search('воздушный элементаль',{related:false}).map(row=>row.record.id)).toEqual(['hamund-v1-aarakocra-heart']);
});

it('ranks a name match ahead of a material whose use mentions that name',()=>{
 const search=createCatalogSearch([
  {id:'hamund-v1-aarakocra-heart',section:'materials',name:'Сердце ааракокры',source:'hamund-v1-ru'},
  {id:'elemental',section:'monsters',name:'Воздушный элементаль',source:'hamund-v1-ru'},
 ]);
 expect(search('воздушный элементаль').map(row=>row.record.id)).toEqual(['elemental','hamund-v1-aarakocra-heart']);
});
