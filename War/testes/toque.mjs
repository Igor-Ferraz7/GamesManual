// Usa o guia como uma pessoa usaria: desliza, toca, dá zoom, abre o índice.
// Uso: npm run toque [endereço]. Sem endereço, sobe o site já montado (npm run build antes).
import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { preview } from 'vite'

const fotos = fileURLToPath(new URL('../fotos/uso/', import.meta.url))
mkdirSync(fotos, { recursive: true })
const servidor = process.argv[2] ? null : await preview({ logLevel: 'error', preview: { port: 4190 } })
const endereco = process.argv[2] ?? servidor.resolvedUrls.local[0]
const navegador = await chromium.launch()
const falhas = []
let feitos = 0

const espera = (ms) => new Promise((r) => setTimeout(r, ms))

async function abrir(w, h, { toque = true, hash = '', iphone = false } = {}) {
  const contexto = await navegador.newContext({ viewport: { width: w, height: h }, hasTouch: toque, isMobile: toque })
  if (iphone)
    await contexto.addInitScript(() =>
      Object.defineProperty(Document.prototype, 'fullscreenEnabled', { get: () => undefined }),
    )
  const pagina = await contexto.newPage()
  const nome = `${w}x${h}${iphone ? ' sem tela cheia' : ''}`
  pagina.on('pageerror', (e) => falhas.push(`${nome}: ${e.message}`))
  await pagina.goto(endereco + hash)
  await pagina.locator('[data-slide]').waitFor()
  const cdp = await contexto.newCDPSession(pagina)
  const girada = () => pagina.locator('.tela').getAttribute('data-girada').then((v) => v === 'true')

  /** Pontos em fração da página, do ponto de vista de quem lê. */
  const fisico = async ([x, y]) => ((await girada()) ? { x: (1 - y) * w, y: x * h } : { x: x * w, y: y * h })
  const dedos = async (tipo, pontos) =>
    cdp.send('Input.dispatchTouchEvent', {
      type: tipo,
      touchPoints: await Promise.all(pontos.map(async (p, id) => ({ ...(await fisico(p)), id }))),
    })
  const passo = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
  const u = {
    pagina,
    girada,
    slide: () => pagina.locator('[data-slide]').getAttribute('data-slide'),
    async arrastar(...trajetos) {
      await dedos('touchStart', trajetos.map(([a]) => a))
      for (let i = 1; i <= 6; i++) {
        await dedos('touchMove', trajetos.map(([a, b]) => passo(a, b, i / 6)))
        await espera(16)
      }
      await dedos('touchEnd', [])
    },
    async tocar(p) {
      await dedos('touchStart', [p])
      await dedos('touchEnd', [])
    },
    foto: (n) => pagina.screenshot({ path: `${fotos}${n}.png` }),
    async certo(o_que, valor, esperado) {
      feitos++
      const f = typeof valor === 'function' ? valor : () => valor
      let v
      for (let i = 0; i < 20; i++) {
        v = await f()
        if (v === esperado) return
        await espera(50)
      }
      falhas.push(`${nome}: ${o_que}: esperava ${esperado}, veio ${v}`)
    },
    fechar: () => contexto.close(),
  }
  return u
}

async function celular(w, h) {
  const u = await abrir(w, h)
  const emPe = w < h
  await u.certo('gira só em pé', u.girada, emPe)
  if (emPe) {
    await u.certo('avisa para virar', () => u.pagina.locator('.aviso-girar').isVisible(), true)
    await u.foto('em-pe-aviso')
    await espera(3100)
    await u.certo('aviso some em 3 s', () => u.pagina.locator('.aviso-girar').isVisible(), false)
  } else await u.foto('deitado-capa')

  await u.arrastar([[0.7, 0.5], [0.3, 0.52]])
  await u.certo('deslizar para a esquerda avança', u.slide, 'objetivo')
  await u.arrastar([[0.7, 0.5], [0.3, 0.52]])
  await u.certo('de novo', u.slide, 'tipos')
  await u.arrastar([[0.3, 0.5], [0.7, 0.5]])
  await u.certo('deslizar para a direita volta', u.slide, 'objetivo')
  await u.arrastar([[0.5, 0.2], [0.52, 0.8]])
  await espera(250)
  await u.certo('deslize vertical não troca', u.slide, 'objetivo')
  await u.tocar([0.97, 0.5])
  await u.certo('borda direita avança', u.slide, 'tipos')
  await u.tocar([0.03, 0.5])
  await u.certo('borda esquerda volta', u.slide, 'objetivo')

  // Pinça
  const zoom = () => u.pagina.locator('.camada').evaluate((e) => +(e.style.transform.match(/scale\((.+)\)/)?.[1] ?? 1) > 1.5)
  await u.arrastar([[0.45, 0.5], [0.3, 0.5]], [[0.55, 0.5], [0.7, 0.5]])
  await u.certo('pinça dá zoom', zoom, true)
  await u.certo('pinça não troca', u.slide, 'objetivo')
  await u.foto(`zoom-${w}x${h}`)
  await u.arrastar([[0.7, 0.5], [0.3, 0.5]])
  await espera(250)
  await u.certo('arrastar com zoom não troca', u.slide, 'objetivo')
  await espera(350)
  await u.tocar([0.5, 0.5])
  await u.tocar([0.5, 0.5])
  await u.certo('toque duplo tira o zoom', zoom, false)

  // Menu e índice
  const barra = () => u.pagina.locator('.barra').getAttribute('data-visivel')
  await u.certo('menu escondido', barra, 'false')
  await u.tocar([0.5, 0.5])
  await u.certo('toque no meio abre o menu', barra, 'true')
  await espera(250)
  await u.foto(`menu-${w}x${h}`)
  await u.pagina.getByRole('button', { name: 'Índice', exact: true }).tap()
  await u.certo('índice abre', () => u.pagina.getByRole('dialog').isVisible(), true)
  await u.foto(`indice-${w}x${h}`)
  const rolou = () => u.pagina.locator('.rolagem').evaluate((e) => e.scrollTop > 60)
  await u.arrastar([[0.5, 0.8], [0.5, 0.3]])
  await u.certo('índice rola com o dedo', rolou, true)
  await u.pagina.getByRole('button', { name: /^Mediterr|Mediterrâneo/ }).tap()
  await u.certo('índice leva ao slide', u.slide, 'medit')

  // Links de dentro do slide: ≡ fica em 1190,26 no palco de 1260 × 600
  await u.pagina.locator('.tri a').tap()
  await u.certo('≡ leva à colinha', u.slide, 'colinha')
  await u.pagina.goBack()
  await u.certo('voltar desfaz o salto', u.slide, 'medit')
  await u.pagina.reload()
  await u.certo('recarregar mantém o slide', u.slide, 'medit')
  await u.pagina.goto('about:blank')
  await u.pagina.goto(endereco)
  await u.certo('abrir sem # lembra o último', u.slide, 'medit')

  if (emPe) {
    await u.pagina.locator('.aviso-girar button').tap()
    await u.certo('"Não girar" desgira', u.girada, false)
    await espera(300)
    await u.foto('em-pe-sem-girar')
    await u.arrastar([[0.7, 0.5], [0.3, 0.5]])
    await u.certo('desliza sem girar', u.slide, 'meioasia')
    await u.pagina.reload()
    await u.certo('lembra a escolha', u.girada, false)
  }
  await u.fechar()
}

async function notebook() {
  const u = await abrir(1366, 768, { toque: false, hash: '#/s/dados' })
  await u.certo('link direto', u.slide, 'dados')
  for (const [tecla, id] of [['ArrowRight', 'ex-terra'], ['ArrowLeft', 'dados'], ['Space', 'ex-terra'], ['Shift+Space', 'dados'], ['PageDown', 'ex-terra'], ['PageUp', 'dados'], ['End', 'p-avioes'], ['PageDown', 'p-avioes'], ['Home', 'capa'], ['PageUp', 'capa']]) {
    await u.pagina.keyboard.press(tecla)
    await u.certo(tecla, u.slide, id)
  }
  const cheia = () => u.pagina.evaluate(() => !!document.fullscreenElement)
  await u.pagina.keyboard.press('f')
  await u.certo('F entra em tela cheia', cheia, true)
  await u.pagina.keyboard.press('f')
  await u.certo('F sai', cheia, false)
  await u.pagina.mouse.move(600, 300)
  await u.pagina.mouse.move(620, 320)
  await espera(250)
  await u.foto('notebook-menu')
  await u.pagina.getByRole('button', { name: 'Tela cheia' }).click()
  await u.certo('botão entra em tela cheia, mesmo sem trava de orientação', cheia, true)
  await u.fechar()
}

async function links() {
  const u = await abrir(844, 390, { hash: '#/s/colinha' })
  await u.pagina.locator('a[href="#p-batalha"]').tap()
  await u.certo('link da colinha', u.slide, 'p-batalha')
  await u.pagina.locator('.rail a, .home, .tri a').first().tap()
  await u.certo('≡ volta à colinha', u.slide, 'colinha')
  await espera(200)
  await u.pagina.locator('.rail a, .home, .tri a').first().tap()
  await u.certo('≡ na colinha abre o índice', () => u.pagina.getByRole('dialog').isVisible(), true)
  await u.fechar()
}

async function semTelaCheia() {
  const u = await abrir(390, 844, { iphone: true })
  await u.certo('sem botão que não funciona', () => u.pagina.getByRole('button', { name: 'Tela cheia' }).count(), 0)
  await u.pagina.getByRole('button', { name: 'Tela de Início' }).tap()
  await u.certo('mostra os passos', () => u.pagina.getByRole('dialog').isVisible(), true)
  await espera(3100)
  await u.foto('iphone-passos')
  await u.pagina.getByRole('button', { name: 'Entendi' }).tap()
  await u.certo('fecha os passos', () => u.pagina.getByRole('dialog').count(), 0)
  await u.fechar()
}

try {
  await Promise.all([celular(390, 844), celular(844, 390), notebook(), links(), semTelaCheia()].map((p) => p.catch((e) => falhas.push(e.message))))
} finally {
  await navegador.close()
  await servidor?.close()
}
console.log(falhas.length ? falhas.join('\n') : `Tudo certo: ${feitos} conferências, ${endereco}`)
process.exit(falhas.length ? 1 : 0)
