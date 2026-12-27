import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      // Auto-discovers permanent character .glb/.gltf files placed in public/models/
      // so startup only fetches files that actually exist (zero 404 requests).
      {
        name: 'discover-public-models',
        resolveId(id: string) {
          if (id === 'virtual:bundled-models') {
            return '\0virtual:bundled-models';
          }
          return null;
        },
        load(id: string) {
          if (id !== '\0virtual:bundled-models') return null;
          const validSlots = new Set([
            'ironman',
            'captain',
            'thor',
            'vision',
            'loki',
            'ultron',
            'thanos',
            'doom',
            'gojira',
            'hela',
            'surtur',
          ]);
          const modelsDir = path.resolve(__dirname, 'public/models');
          const subdirs = ['heroes', 'villains', 'special', ''];
          const entries: Array<{
            slotId: string;
            variant: 'base' | 'alt';
            url: string;
            fileName: string;
          }> = [];
          const seenKeys = new Set<string>();

          for (const sub of subdirs) {
            const dir = sub ? path.join(modelsDir, sub) : modelsDir;
            if (!fs.existsSync(dir)) continue;
            const files = fs.readdirSync(dir).sort();
            for (const file of files) {
              const fullPath = path.join(dir, file);
              if (!fs.statSync(fullPath).isFile()) continue;
              const match = /^([a-z0-9_-]+)\.(glb|gltf)$/i.exec(file);
              if (!match) continue;
              const rawName = match[1].toLowerCase();
              const isAlt = rawName.endsWith('_alt');
              const slotId = isAlt ? rawName.slice(0, -4) : rawName;
              const variant: 'base' | 'alt' = isAlt ? 'alt' : 'base';
              const key = `${slotId}:${variant}`;
              if (!validSlots.has(slotId) || seenKeys.has(key)) continue;
              seenKeys.add(key);
              const urlPrefix = sub ? `/models/${sub}` : '/models';
              entries.push({
                slotId,
                variant,
                url: `${urlPrefix}/${file}`,
                fileName: file,
              });
            }
          }
          return `export const BUNDLED_MODELS = ${JSON.stringify(entries)};`;
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
