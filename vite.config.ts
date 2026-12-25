import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: './',
  build: {
    chunkSizeWarningLimit: 650,
    rollupOptions: {
      output: {
        manualChunks: (id: string) => {
          if (id.includes('node_modules/three')) return 'three-vendor';
          if (
            id.includes('node_modules/react') ||
            id.includes('node_modules/react-dom') ||
            id.includes('node_modules/lucide-react')
          ) {
            return 'react-vendor';
          }
          if (id.includes('fabipediaQuiz')) return 'fabipedia-quiz';
          if (id.includes('/src/sim/profile')) return 'meta-profile';
          if (
            id.includes('/src/data/') ||
            id.includes('/src/sim/storyBeats') ||
            id.includes('/src/sim/expansions')
          ) {
            return 'game-data';
          }
          if (id.includes('/src/sim/')) return 'sim-engine';
          if (id.includes('/src/render/') || id.includes('/src/render3d/')) return 'render-engine';
          return undefined;
        },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
