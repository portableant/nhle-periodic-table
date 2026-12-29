import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    outDir: 'docs',
    emptyOutDir: true,
    sourcemap: false,
    assetsDir: 'assets',
    rollupOptions: {
      output: {
        manualChunks: {
          leaflet: ['leaflet'],
          'nhle-packs': [
            './src/data/packs/national-atlas.json',
            './src/data/packs/childrens-favourites.json',
            './src/data/packs/books-film-tv.json',
            './src/data/packs/holidaymakers-travels.json',
            './src/data/packs/spooky-mysterious.json',
            './src/data/packs/hidden-gems-risk.json',
          ],
        },
      },
    },
  },
});
