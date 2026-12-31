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
  { w: 1404, h: 634 }, // slide no tamanho original, 1260 × 600, para comparar com o PDF
]
const fotos = fileURLToPath(new URL('../fotos/', import.meta.url))
const slides = JSON.parse(readFileSync(new URL('../war2-base/slides/indice.json', import.meta.url), 'utf8'))

const servidor = process.argv[2] ? null : await preview({ logLevel: 'error', preview: { port: 4180 } })
const endereco = process.argv[2] ?? servidor.resolvedUrls.local[0]
const navegador = await chromium.launch()
const erros = []

const bordas = JSON.parse(readFileSync(new URL('../src/guia/bordas.json', import.meta.url), 'utf8'))
const controles = (pagina, sim) =>
  pagina.evaluate((sim) => document.querySelectorAll('.passar, .barra').forEach((e) => (e.style.opacity = sim ? '' : '0')), sim)

/** Tira os botões da frente e confere se embaixo deles só há fundo liso, sem cartão nem texto. */
async function embaixo(pagina, id, w, h) {
  const alvos = await pagina.evaluate(() =>
    [...document.querySelectorAll('.passar:not(:disabled) svg, .barra > *')].map((e) => {
      const r = e.getBoundingClientRect()
      return [e.parentElement.innerText.trim().slice(0, 12) || e.className, r.x, r.y, r.width, r.height]
    }),
  )
  await controles(pagina, false)
  const foto = (await pagina.screenshot()).toString('base64')
  await controles(pagina, true)
  const cores = [...new Set(Object.values(bordas[id]).flat().map(([, c]) => c))]
  return pagina.evaluate(
    async ([foto, alvos, cores, w, h]) => {
      const img = new Image()
      img.src = 'data:image/png;base64,' + foto
      await img.decode()
      const c = new OffscreenCanvas(w, h).getContext('2d')
      c.drawImage(img, 0, 0, w, h)
      const lisas = cores.map((x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16)))
      return alvos.flatMap(([nome, x, y, l, a]) => {
        const d = c.getImageData(x, y, l, a).data
        let sujo = 0
        for (let i = 0; i < d.length; i += 4)
          if (!lisas.some((q) => Math.abs(q[0] - d[i]) + Math.abs(q[1] - d[i + 1]) + Math.abs(q[2] - d[i + 2]) < 40)) sujo++
        const parte = (sujo / (d.length / 4)) * 100
        return parte > 4 ? [`${nome} ${parte.toFixed(0)}%`] : []
      })
    },
    [foto, alvos, cores, w, h],
  )
}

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
    if (c.x < -0.5 || c.y < -0.5 || c.x + c.width > w + 0.5 || c.y + c.height > h + 0.5) erros.push(`${nome} ${s.id}: slide fora da tela`)
    const path = `${fotos}${nome}/${String(s.pagina).padStart(2, '0')}.png`
    if (w === 1404) {
      await controles(pagina, false)
      await pagina.screenshot({ path, clip: { x: c.x, y: c.y, width: 1260, height: 600 } })
      await controles(pagina, true)
      continue
    }
    await pagina.screenshot({ path })
    const sujos = await embaixo(pagina, s.id, w, h)
    if (sujos.length) erros.push(`${nome} ${s.id}: cobre conteúdo: ${sujos.join(', ')}`)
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
