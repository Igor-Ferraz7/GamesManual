// Lê a cor das quatro bordas de cada slide e grava src/guia/bordas.json.
// O guia usa isso para continuar o fundo do slide até o fim da tela.
// Rode de novo se os slides mudarem: node ferramentas/bordas.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'

const base = new URL('../war2-base/slides/', import.meta.url)
const slides = JSON.parse(readFileSync(new URL('indice.json', base), 'utf8'))
// Trechos menores que isto (títulos, faixas, pontas do mapa) não se prolongam.
const MINIMO = 45
const ESCURO = '#0f2430'
const MAR = '#b9d9de'
const FUNDO = '#dce8eb'

const navegador = await chromium.launch()
const saida = {}
const fila = [...slides]
async function trabalhar() {
  const pagina = await navegador.newPage({ viewport: { width: 1260, height: 600 } })
  for (let s; (s = fila.shift()); ) {
    await pagina.setContent(
      `<style>${readFileSync(new URL('estilo.css', base), 'utf8')}</style>${readFileSync(new URL(s.arquivo, base), 'utf8')}`,
    )
    const foto = (await pagina.screenshot()).toString('base64')
    saida[s.id] = await pagina.evaluate(
      async ([foto, MINIMO, ESCURO, MAR, FUNDO]) => {
        const img = new Image()
        img.src = `data:image/png;base64,${foto}`
        await img.decode()
        const c = new OffscreenCanvas(1260, 600).getContext('2d')
        c.drawImage(img, 0, 0)
        const ler = (x, y, w, h) => {
          const d = c.getImageData(x, y, w, h).data
          const trechos = []
          for (let i = 0; i < d.length; i += 4) {
            const cor = [d[i], d[i + 1], d[i + 2]]
            const u = trechos.at(-1)
            if (u && cor.every((v, k) => Math.abs(v - u.cor[k]) < 5)) u.n++
            else trechos.push({ de: i / 4, n: 1, cor })
          }
          const hex = (t) => '#' + t.cor.map((v) => v.toString(16).padStart(2, '0')).join('')
          const mar = [0xb9, 0xd9, 0xde]
          const juntos = []
          let fim = 0
          for (const t of trechos) {
            let cor = hex(t)
            if (t.n < (cor === ESCURO ? 20 : MINIMO)) continue
            // Terra cinza e anéis de costa viram mar: o mapa não se prolonga em listras.
            if (cor !== FUNDO && t.cor.reduce((s, v, k) => s + Math.abs(v - mar[k]), 0) < 63) cor = MAR
            if (juntos.at(-1)?.[1] !== cor) juntos.push([fim, cor])
            fim = t.de + t.n
          }
          return juntos
        }
        // A trilha do topo continua escura para cima, sem esticar a aba colorida.
        const topo = document.querySelector('.tri') ? [[0, ESCURO]] : ler(0, 1, 1260, 1)
        return { topo, base: ler(0, 598, 1260, 1), esquerda: ler(1, 0, 1, 600), direita: ler(1258, 0, 1, 600) }
      },
      [foto, MINIMO, ESCURO, MAR, FUNDO],
    )
  }
}
await Promise.all([1, 2, 3, 4].map(trabalhar))
await navegador.close()

const linhas = slides.map((s) => `  ${JSON.stringify(s.id)}: ${JSON.stringify(saida[s.id])}`)
writeFileSync(new URL('../src/guia/bordas.json', import.meta.url), `{\n${linhas.join(',\n')}\n}\n`)
