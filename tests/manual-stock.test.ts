import {describe,it,expect} from 'vitest';
import {adjustManualStock} from '../src/features/manualStock';
import type {InventoryLine, WorkspaceState} from '../src/types/catalog';
const line: InventoryLine = {materialId:'ore',materialName:'Руда',ruleSetId:'kibbles',sourceBookId:'kibbles-ru',unit:'фнт.',quantity:2};
const now='2026-12-04T08:00:00Z';
const initial = (): WorkspaceState => ({version:1,campaigns:[{id:'one',name:'Один',entries:[],history:[]},{id:'two',name:'Два',entries:[],history:[]}]});
describe('manual inventory history',()=>{
 it('records additions, fractional changes and removal without touching other campaigns',()=>{
  const original=initial();let state=adjustManualStock(original,'one',line,'add',now);
  state=adjustManualStock(state,'one',{...line,quantity:1/3},'edit',now);
  state=adjustManualStock(state,'one',{...line,quantity:0},'delete',now);
  expect(state.campaigns[0].entries).toEqual([]);
  expect(state.campaigns[0].history.map(row=>row.changes[0].quantity)).toEqual([-1/3,1/3-2,2]);
  expect(state.campaigns[1]).toBe(original.campaigns[1]);
  expect(original.campaigns[0].history).toEqual([]);
 });
 it('does not apply the same adjustment twice, rejects invalid quantities and skips no-op changes',()=>{
  const state=adjustManualStock(initial(),'one',line,'add',now);
  expect(adjustManualStock(state,'one',{...line,quantity:4},'add',now)).toBe(state);
  expect(adjustManualStock(state,'one',line,'same',now)).toBe(state);
  expect(()=>adjustManualStock(state,'one',{...line,quantity:NaN},'bad',now)).toThrow();
  expect(()=>adjustManualStock(state,'missing',line,'bad',now)).toThrow();
 });
});
