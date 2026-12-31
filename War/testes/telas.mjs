// Fotografa as páginas nos tamanhos do plano, todos ao mesmo tempo.
// Uso: npm run telas [endereço]. Sem endereço, sobe o site já montado (npm run build antes).
import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { preview } from 'vite'

const TELAS = [[844, 390], [390, 844], [740, 360], [1366, 768], [1180, 820]]
const fotos = fileURLToPath(new URL('../fotos/', import.meta.url))
mkdirSync(fotos, { recursive: true })

const servidor = process.argv[2] ? null : await preview({ logLevel: 'error' })
const endereco = process.argv[2] ?? servidor.resolvedUrls.local[0]
const navegador = await chromium.launch()
const erros = []

async function conferir([width, height]) {
  const nome = `${width}x${height}`
  const contexto = await navegador.newContext({ viewport: { width, height }, deviceScaleFactor: 2 })
  const pagina = await contexto.newPage()
  pagina.on('pageerror', (e) => erros.push(`${nome}: ${e.message}`))
  pagina.on('response', (r) => r.status() >= 400 && erros.push(`${nome}: ${r.status()} ${r.url()}`))

  await pagina.goto(endereco)
  await pagina.locator('section#capa').waitFor()
  await pagina.evaluate(() => document.fonts.ready)
  const c = await pagina.locator('section#capa').boundingBox()
  const cabe = c.x >= -0.5 && c.y >= -0.5 && c.x + c.width <= width + 0.5 && c.y + c.height <= height + 0.5
  const encosta = Math.abs(c.width - width) < 1 || Math.abs(c.height - height) < 1
  if (!cabe || !encosta) erros.push(`${nome}: palco fora do lugar ${JSON.stringify(c)}`)
  const fonte = await pagina.evaluate(() => document.fonts.check("40px 'Saira Stencil One'"))
  if (!fonte) erros.push(`${nome}: fonte do título não carregou`)
  await pagina.screenshot({ path: `${fotos}capa-${nome}.png` })

  await pagina.goto(new URL('jogar/', endereco).href)
  await pagina.getByText('Em breve.').waitFor()
  await pagina.screenshot({ path: `${fotos}jogar-${nome}.png` })
  await contexto.close()
}

try {
  await Promise.all(TELAS.map(conferir))
} finally {
  await navegador.close()
  await servidor?.close()
}
console.log(erros.length ? erros.join('\n') : `Tudo certo em ${TELAS.length} telas: ${endereco}`)
process.exit(erros.length ? 1 : 0)
