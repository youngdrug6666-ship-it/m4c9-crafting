import {describe,it,expect,beforeEach} from 'vitest';
import {IDBFactory} from 'fake-indexeddb';
import {validatePrivateRuntime,readPrivateRuntime,savePrivateRuntime,privateTable} from '../src/privateRuntime/tables';
import {playerText} from '../src/player/text';
beforeEach(()=>{globalThis.indexedDB=new IDBFactory();});
describe('Private library boundary',()=>{
 it('does not invent default rule tables',()=>{expect(()=>privateTable('unknown')).toThrow();});
 it('rejects a missing payload',async()=>{await expect(validatePrivateRuntime(undefined)).rejects.toThrow();});
 it('rejects unknown format',async()=>{await expect(validatePrivateRuntime({version:2,tables:{}})).rejects.toThrow();});
 it('rejects an incomplete library',async()=>{await expect(validatePrivateRuntime({version:1,tables:{}})).rejects.toThrow();});
 it('starts with no stored private data',async()=>{expect(await readPrivateRuntime()).toBeUndefined();});
 it('does not save damaged data',async()=>{await expect(savePrivateRuntime({version:1,tables:{}})).rejects.toThrow();expect(await readPrivateRuntime()).toBeUndefined();});
 it('rejects arrays in place of the table registry',async()=>{await expect(validatePrivateRuntime({version:1,tables:[]})).rejects.toThrow();});
 it('keeps gameplay numbers when cleaning citations',()=>{expect(playerText('Цена 500 зм · PDF 15')).toContain('500 зм');});
});
