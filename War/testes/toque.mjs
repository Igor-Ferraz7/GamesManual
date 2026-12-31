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
  pagina.setDefaultTimeout(5000)
  const nome = `${w}x${h}${iphone ? ' sem tela cheia' : ''}`
  pagina.on('pageerror', (e) => falhas.push(`${nome}: ${e.message}`))
  await pagina.goto(endereco + hash)
  await pagina.locator('[data-slide], .inicio').first().waitFor()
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
    async arrastarAteFoto([a, b], nome) {
      await dedos('touchStart', [a])
      for (let i = 1; i <= 8; i++) {
        await dedos('touchMove', [passo(a, b, i / 8)])
        await espera(16)
      }
      await espera(100)
      await u.foto(nome)
      await dedos('touchEnd', [])
    },
    async tocar(p) {
      await dedos('touchStart', [p])
      await dedos('touchEnd', [])
    },
    inteira: () =>
      pagina.evaluate(() => {
        const fora = [...document.querySelectorAll('html, body, #raiz, .moldura, .tela, .leitura, .area')].filter((e) => e.scrollTop || e.scrollLeft)
        return fora.map((e) => e.className || e.tagName).join() || 'nada deslocado'
      }),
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
  const botao = (name) => u.pagina.getByRole('button', { name, exact: true })
  const indiceAberto = () => u.pagina.getByRole('dialog').isVisible()

  await u.certo('tela inicial não gira', u.girada, false)
  await u.foto(`inicio-${w}x${h}`)
  await botao('Abrir o manual').tap()
  await u.certo('manual abre na capa', u.slide, 'capa')
  await u.certo('gira só em pé', u.girada, emPe)
  if (emPe) {
    await u.certo('avisa para virar', () => u.pagina.locator('.aviso-girar').isVisible(), true)
    await u.foto('em-pe-aviso')
    await espera(3100)
    await u.certo('aviso some em 3 s', () => u.pagina.locator('.aviso-girar').isVisible(), false)
  }

  // Botões sempre à vista
  await botao('Avançar').tap()
  await u.certo('Avançar', u.slide, 'objetivo')
  await botao('Avançar').tap()
  await u.certo('Avançar de novo', u.slide, 'tipos')
  await botao('Voltar').tap()
  await u.certo('Voltar', u.slide, 'objetivo')
  await espera(200)
  await u.foto(`slide-${w}x${h}`)

  // Deslizar
  await u.arrastar([[0.7, 0.4], [0.3, 0.42]])
  await u.certo('deslizar para a esquerda avança', u.slide, 'tipos')
  await u.arrastar([[0.3, 0.4], [0.7, 0.4]])
  await u.certo('deslizar para a direita volta', u.slide, 'objetivo')
  await u.arrastar([[0.5, 0.15], [0.52, 0.75]])
  await u.tocar([0.5, 0.4])
  await espera(250)
  await u.certo('deslize vertical e toque no slide não trocam', u.slide, 'objetivo')

  // Pinça
  const zoom = () => u.pagina.locator('.camada').evaluate((e) => +(e.style.transform.match(/scale\((.+)\)/)?.[1] ?? 1) > 1.5)
  await espera(350)
  await u.arrastar([[0.45, 0.4], [0.3, 0.4]], [[0.55, 0.4], [0.7, 0.4]])
  await u.certo('pinça dá zoom', zoom, true)
  await u.foto(`zoom-${w}x${h}`)
  await u.arrastar([[0.7, 0.4], [0.3, 0.4]])
  await espera(250)
  await u.certo('pinça e arrasto com zoom não trocam', u.slide, 'objetivo')
  await espera(350)
  await u.tocar([0.5, 0.4])
  await u.tocar([0.5, 0.4])
  await u.certo('toque duplo tira o zoom', zoom, false)

  // Pular arrastando
  const faixa = u.pagina.locator('.pular input')
  const c = await faixa.boundingBox()
  const naFaixa = (t) => (emPe ? [(c.y + c.height * t) / h, 1 - (c.x + c.width / 2) / w] : [(c.x + c.width * t) / w, (c.y + c.height / 2) / h])
  await u.arrastarAteFoto([naFaixa(0.03), naFaixa(0.6)], `pular-${w}x${h}`)
  await u.certo('pular para o meio do guia', async () => {
    const n = parseInt(await u.pagina.locator('.pular output').innerText())
    return n > 28 && n < 38 && (await u.slide()) !== 'objetivo'
  }, true)

  // Índice: pelo ≡ da Colinha e por páginas do fim da lista, onde a tela saía do lugar
  await botao('Índice').tap()
  await u.certo('índice abre', indiceAberto, true)
  await u.pagina.getByRole('button', { name: /Colinha secreta/ }).tap()
  await u.certo('índice leva à colinha', u.slide, 'colinha')
  await u.certo('depois do índice', u.inteira, 'nada deslocado')
  await espera(200)
  await u.pagina.locator('.rail a').tap()
  await u.certo('≡ na colinha abre o índice', indiceAberto, true)
  await u.certo('com o índice aberto', u.inteira, 'nada deslocado')
  await u.foto(`indice-${w}x${h}`)
  const topo = () => u.pagina.locator('.rolagem').evaluate((e) => e.scrollTop)
  const antes = await topo()
  await u.arrastar([[0.5, 0.4], [0.5, 0.85]])
  await u.certo('índice rola com o dedo', async () => (await topo()) < antes - 40, true)
  await u.certo('rolando o índice', u.inteira, 'nada deslocado')
  // Durante o embalo da rolagem, o navegador gasta o toque só para parar a lista.
  for (let y = -1; y !== (y = await topo()); ) await espera(150)
  await botao('Fechar o índice').tap()
  await u.certo('índice fecha', () => u.pagina.getByRole('dialog').count(), 0)
  await u.certo('fechado', u.inteira, 'nada deslocado')
  await botao('Índice').tap()
  await u.pagina.getByRole('button', { name: /Estrago dos aviões/ }).tap()
  await u.certo('última página pelo índice', u.slide, 'p-avioes')
  await u.certo('Avançar some no fim', () => u.pagina.locator('.avancar').isVisible(), false)
  await u.certo('no fim', u.inteira, 'nada deslocado')
  await espera(200)
  await u.foto(`fim-${w}x${h}`)
  await u.pagina.goBack()
  await u.certo('voltar do celular desfaz o salto', u.slide, 'colinha')
  await u.pagina.reload()
  await u.certo('recarregar mantém o slide', u.slide, 'colinha')

  // Início e continuar
  await botao('Início').tap()
  await u.certo('volta à tela inicial', () => u.pagina.locator('.inicio').isVisible(), true)
  await u.certo('início com continuar cabe', () => u.pagina.locator('.camada-inicio').evaluate((e) => e.scrollHeight <= e.clientHeight + 1), true)
  await u.foto(`inicio-continuar-${w}x${h}`)
  await botao('Continuar na página 35').tap()
  await u.certo('continua de onde parou', u.slide, 'colinha')

  if (emPe) {
    await u.pagina.locator('.aviso-girar button').tap()
    await u.certo('"Não girar" desgira', u.girada, false)
    await u.certo('sem girar', u.inteira, 'nada deslocado')
    await espera(200)
    await u.foto('em-pe-sem-girar')
    await botao('Avançar').tap()
    await u.certo('avança sem girar', u.slide, 'c-obj1')
    await u.pagina.reload()
    await u.certo('lembra a escolha', u.girada, false)
    await botao('Girar').tap()
    await u.certo('gira de novo', u.girada, true)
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
  const f = await u.pagina.locator('.faixa').boundingBox()
  await u.pagina.mouse.click(f.x + f.width - 13, f.y + 20)
  await u.certo('clicar na faixa pula', u.slide, 'p-avioes')
  await u.pagina.keyboard.press('Home')
  await u.certo('Home', u.slide, 'capa')
  await u.pagina.getByRole('button', { name: 'Avançar' }).click()
  await u.certo('clique em Avançar', u.slide, 'objetivo')
  await u.pagina.keyboard.press('Space')
  await u.certo('espaço continua avançando depois do clique', u.slide, 'tipos')
  await espera(200)
  await u.foto('notebook')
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
  await u.fechar()
}

async function semTelaCheia() {
  const u = await abrir(390, 844, { iphone: true })
  await u.certo('sem botão que não funciona', () => u.pagina.getByRole('button', { name: 'Tela cheia' }).count(), 0)
  await u.pagina.getByRole('button', { name: 'Instalar' }).tap()
  await u.certo('mostra os passos', () => u.pagina.getByRole('dialog').isVisible(), true)
  await u.foto('iphone-passos')
  await u.pagina.getByRole('button', { name: 'Entendi' }).tap()
  await u.certo('fecha os passos', () => u.pagina.getByRole('dialog').count(), 0)
  await u.fechar()
}

try {
  await Promise.all([celular(390, 844), celular(844, 390), celular(740, 360), notebook(), links(), semTelaCheia()].map((p) => p.catch((e) => falhas.push(e.stack.replace(/Call log[\s\S]*?(?=\n    at)/, "")))))
} finally {
  await navegador.close()
  await servidor?.close()
}
console.log(falhas.length ? falhas.join('\n') : `Tudo certo: ${feitos} conferências, ${endereco}`)
process.exit(falhas.length ? 1 : 0)
