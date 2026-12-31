import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import { semInternet } from './ferramentas/semInternet.ts'

const caminho = (p: string) => fileURLToPath(new URL(p, import.meta.url))

export default defineConfig({
  // O site fica em github.io/GamesManual/war/. Se o repositório mudar de nome, mude aqui.
  base: '/GamesManual/war/',
  plugins: [react(), semInternet()],
  // Sem isto o Vitest devolve vazio para qualquer .css, até com ?raw.
  test: { css: true, include: ['testes/*.test.ts'] },
  build: {
    rollupOptions: {
      input: { guia: caminho('index.html'), jogar: caminho('jogar/index.html') },
    },
  },
})
