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
  { w: 1404, h: 646 }, // sobra 1260 × 600 para o slide: tamanho original, para comparar com o PDF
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
  await pagina.getByRole('heading', { name: 'Manual' }).waitFor()
  await pagina.evaluate(() => document.fonts.ready)
  await pagina.screenshot({ path: `${fotos}${nome}/00-inicio.png` })
  const vaza = await pagina.evaluate(() => {
    const m = document.querySelector('.inicio')
    return m.scrollWidth > m.clientWidth + 1 || m.scrollHeight > document.querySelector('.camada-inicio').clientHeight + 1
  })
  if (vaza) erros.push(`${nome}: a tela inicial não coube`)
  await pagina.addStyleTag({ content: '.aviso-girar{display:none!important}' })

  const gira = w < h && w < 600
  for (const s of slides) {
    await pagina.evaluate((id) => (location.hash = `#/s/${id}`), s.id)
    const alvo = pagina.locator(`section#${s.id}`)
    await alvo.waitFor()
    await pagina.evaluate(() => document.fonts.ready)
    const c = await alvo.boundingBox()
    const [largura, altura] = gira ? [c.height, c.width] : [c.width, c.height]
    if (Math.abs(largura / altura - 2.1) > 0.02) erros.push(`${nome} ${s.id}: slide deformado ${largura} × ${altura}`)
    // O slide usa toda a altura ou toda a largura que sobra dos botões.
    const [telaL, telaA] = gira ? [h, w] : [w, h]
    const lado = telaL >= 1000 ? 72 : 54
    if (Math.abs(largura - Math.min(telaL - 2 * lado, (telaA - 46) * 2.1)) > 1.5)
      erros.push(`${nome} ${s.id}: slide com largura ${largura}`)
    // Nada sai da tela e nenhum controle cobre o slide.
    for (const [q, b] of [['slide', c], ...(await Promise.all(['.voltar', '.avancar', '.barra'].map(async (q) => [q, await pagina.locator(q).boundingBox()])))]) {
      if (b.x < -0.5 || b.y < -0.5 || b.x + b.width > w + 0.5 || b.y + b.height > h + 0.5) erros.push(`${nome} ${s.id}: ${q} fora da tela`)
      if (q !== 'slide' && b.x < c.x + c.width - 0.5 && c.x < b.x + b.width - 0.5 && b.y < c.y + c.height - 0.5 && c.y < b.y + b.height - 0.5)
        erros.push(`${nome} ${s.id}: ${q} cobre o slide`)
    }
    const path = `${fotos}${nome}/${String(s.pagina).padStart(2, '0')}.png`
    await pagina.screenshot(w === 1404 ? { path, clip: c } : { path })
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
