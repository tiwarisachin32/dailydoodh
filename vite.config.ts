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
      // in production builds, and strips workspace-only attachments from dist/.
      {
        name: 'prepare-production-dist-assets',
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

          // Exclude AI Studio prompt attachments & temporary workspace artifacts from dist/
          // while preserving original workspace files intact on disk.
          const excludedDistDirs = [
            path.resolve(distDir, 'assets/aistudio'),
            path.resolve(distDir, 'src/assets/aistudio'),
          ];
          for (const target of excludedDistDirs) {
            if (fs.existsSync(target)) {
              fs.rmSync(target, {recursive: true, force: true});
            }
          }

          if (fs.existsSync(distDir)) {
            for (const entry of fs.readdirSync(distDir)) {
              if (
                entry.startsWith('.env') ||
                entry.endsWith('.log') ||
                entry === '.DS_Store'
              ) {
                fs.rmSync(path.resolve(distDir, entry), {
                  recursive: true,
                  force: true,
                });
              }
            }
          }
        },
      },
    ],
    resolve: {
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
