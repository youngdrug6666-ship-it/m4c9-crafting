import { execFileSync } from 'node:child_process';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
function quickDirectory(): Plugin {
  const name='virtual:m4c9-directory';
  return {
    name:'m4c9-directory',
    resolveId(id){if(id===name)return '\0'+name},
    load(id){
      if(id!=='\0'+name)return;
      const json=execFileSync(process.execPath,['scripts/quick-index.mjs'],{encoding:'utf8',maxBuffer:4*1024*1024});
      return 'export default JSON.parse('+JSON.stringify(json)+')';
    },
  };
}
export default defineConfig({ base: '/m4c9-crafting/', plugins: [quickDirectory(),react({jsxImportSource:'#player'}), tailwindcss()], test: { environment: 'node' } });
