// Fotografa os 55 slides nos tamanhos do plano, todos os tamanhos ao mesmo tempo.
// Uso: npm run telas [endereço]. Sem endereço, sobe o site já montado (npm run build antes).
import { mkdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { preview } from 'vite'

const TELAS = [
  { w: 844, h: 390, toque: true },
  { w: 390, h: 844, toque: true }, // em pé: o palco tem que girar
  { w: 740, h: 360, toque: true },
  { w: 1366, h: 768 },
  { w: 1180, h: 820, toque: true },
  { w: 1260, h: 600 }, // tamanho original, para comparar com o PDF
]
const fotos = fileURLToPath(new URL('../fotos/', import.meta.url))
const slides = JSON.parse(readFileSync(new URL('../war2-base/slides/indice.json', import.meta.url), 'utf8'))

const servidor = process.argv[2] ? null : await preview({ logLevel: 'error', preview: { port: 4180 } })
const endereco = process.argv[2] ?? servidor.resolvedUrls.local[0]
const navegador = await chromium.launch()
const erros = []

async function conferir({ w, h, toque = false }) {
  const nome = `${w}x${h}`
  mkdirSync(`${fotos}${nome}`, { recursive: true })
  const contexto = await navegador.newContext({
    viewport: { width: w, height: h },
    hasTouch: toque,
    isMobile: toque,
    reducedMotion: 'reduce',
  })
  const pagina = await contexto.newPage()
  pagina.on('pageerror', (e) => erros.push(`${nome}: ${e.message}`))
  pagina.on('response', (r) => r.status() >= 400 && erros.push(`${nome}: ${r.status()} ${r.url()}`))

  await pagina.goto(endereco)
  await pagina.locator('section#capa').waitFor()
  await pagina.evaluate(() => document.fonts.ready)
  await pagina.addStyleTag({ content: '.barra,.aviso-girar,.progresso{display:none!important}' })

  const gira = w < h && w < 600
  const escala = gira ? Math.min(h / 1260, w / 600) : Math.min(w / 1260, h / 600)
  for (const s of slides) {
    await pagina.evaluate((id) => (location.hash = `#/s/${id}`), s.id)
    const alvo = pagina.locator(`section#${s.id}`)
    await alvo.waitFor()
    await pagina.evaluate(() => document.fonts.ready)
    const c = await alvo.boundingBox()
    const esperado = gira ? [600 * escala, 1260 * escala] : [1260 * escala, 600 * escala]
    const certo =
      Math.abs(c.width - esperado[0]) < 1 &&
      Math.abs(c.height - esperado[1]) < 1 &&
      Math.abs(c.x - (w - c.width) / 2) < 1 &&
      Math.abs(c.y - (h - c.height) / 2) < 1
    if (!certo) erros.push(`${nome} ${s.id}: palco fora do lugar ${JSON.stringify(c)}`)
    await pagina.screenshot({ path: `${fotos}${nome}/${String(s.pagina).padStart(2, '0')}.png` })
  }
  await contexto.close()
}

try {
  await Promise.all(TELAS.map(conferir))
} finally {
  await navegador.close()
  await servidor?.close()
}
console.log(erros.length ? erros.join('\n') : `Tudo certo: ${slides.length} slides em ${TELAS.length} telas, ${endereco}`)
process.exit(erros.length ? 1 : 0)
