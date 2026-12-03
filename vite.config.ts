import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
export default defineConfig({ base: '/m4c9-crafting/', plugins: [react({jsxImportSource:'#player'}), tailwindcss()], test: { environment: 'node' } });
