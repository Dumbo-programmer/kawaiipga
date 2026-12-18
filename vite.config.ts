import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import {config as loadEnvFile} from 'dotenv';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {createSeoPlugin, resolveSiteUrl} from './vite/seoPlugin.ts';

export default defineConfig(() => {
  // APP_URL drives canonical URLs, OpenGraph URLs, robots.txt, and sitemap.xml.
  loadEnvFile();
  const siteUrl = resolveSiteUrl(process.env.APP_URL);

  return {
    plugins: [
      react(),
      tailwindcss(),
      createSeoPlugin(siteUrl),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." still resolve in production builds.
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
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react', 'framer-motion', 'gsap', 'three'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // Respect DISABLE_HMR env var when running in managed preview environments.
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
