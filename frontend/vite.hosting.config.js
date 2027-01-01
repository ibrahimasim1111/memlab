// Build for Firebase Hosting (npm run build:hosting). Same screens, but the API and login files are
// swapped for the ones in ../hosting, which run the C core in the browser. See hosting/README.md.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const hosting = (f) => path.join(path.dirname(fileURLToPath(import.meta.url)), '../hosting', f);
const swap = {
  name: 'memlab-hosting',
  enforce: 'pre',
  resolveId(id, from = '') {
    if (from.includes('/frontend/src/')) {
      if (/^\.\.?\/api$/.test(id)) return hosting('api.js');
      if (/^\.\.?\/auth$/.test(id)) return hosting('auth.jsx');
    }
    if (from.includes('/backend/src/') && /^(node:(child_process|path|crypto)|\.\/(auth|store))$/.test(id)) return hosting('empty.cjs');
    return null;
  },
};

export default defineConfig({
  plugins: [swap, react()],
  define: { 'require.main': 'null', 'process.env.CORE_BIN': '"wasm"' },
  build: {
    outDir: hosting('dist'),
    emptyOutDir: true,
    commonjsOptions: { include: [/node_modules/, /backend\/src/, /empty\.cjs/], transformMixedEsModules: true },
  },
});
