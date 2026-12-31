// Build a small name directory in a separate process, from the public tables only.
// No files or user stores are read for the workspace. IndexedDB is empty and in memory.
import {build} from 'esbuild';
import {IDBFactory} from 'fake-indexeddb';
globalThis.indexedDB = new IDBFactory();
const bundle = await build({
  bundle:true, write:false, platform:'node', format:'esm', target:'node22',
  stdin:{contents:`
    import {installPublicRuntime} from './src/privateRuntime/tables';
    installPublicRuntime();
    const {loadUnifiedCatalog} = await import('./src/player/catalog');
    const {buildDirectory} = await import('./src/player/directory');
    const {records,errors}=await loadUnifiedCatalog();
    if(errors.length || !records.length) throw Error('Cannot build public directory: '+errors.join(', '));
    export default buildDirectory(records);
  `,resolveDir:process.cwd()}
});
const {default:entries} = await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
process.stdout.write(JSON.stringify(entries));
