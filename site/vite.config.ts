import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import { semInternet } from '../War/ferramentas/semInternet.ts'

const caminho = (p: string) => fileURLToPath(new URL(p, import.meta.url))

export default defineConfig({
  // A raiz do site. O War fica em /GamesManual/war/, montado à parte.
  base: '/GamesManual/',
  plugins: [react(), semInternet('jogos')],
  // Peças emprestadas do War não podem trazer um segundo React.
  resolve: { dedupe: ['react', 'react-dom'] },
  server: { fs: { allow: ['..'] } },
  test: { include: ['testes/*.test.ts'] },
  build: {
    rollupOptions: {
      input: {
        inicio: caminho('index.html'),
        smn: caminho('say-my-name/index.html'),
        hitster: caminho('hitster/index.html'),
        placar: caminho('placar/index.html'),
      },
    },
  },
})
