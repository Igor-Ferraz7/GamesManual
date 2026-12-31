// Uma pessoa usando o site: abre, desliza, toca e confere. Serve a toque.mjs e experimentar.mjs.
import { mkdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { preview } from 'vite'

const fotos = fileURLToPath(new URL('../fotos/uso/', import.meta.url))
mkdirSync(fotos, { recursive: true })
const falhas = []
let feitos = 0
let navegador
let endereco
// No ar, a rede entra na conta.
const limite = process.argv[2] ? 100000 : 60000

export const dados = (n) => JSON.parse(readFileSync(new URL(`../war2-base/dados/${n}.json`, import.meta.url), 'utf8'))
export const territorios = dados('territorios')
export const espera = (ms) => new Promise((r) => setTimeout(r, ms))

/** Roda as partes ao mesmo tempo, no endereço passado ou no site já montado. */
export async function rodar(porta, partes) {
  const servidor = process.argv[2] ? null : await preview({ logLevel: 'error', preview: { port: porta } })
  endereco = process.argv[2] || servidor.resolvedUrls.local[0]
  navegador = await chromium.launch()
  try {
    await Promise.all(partes.map((f) => Promise.race([f(), espera(limite).then(() => { throw new Error(`mais de ${limite / 1000} s: ${`${f}`.slice(0, 60)}`) })]).catch((e) => falhas.push(e.stack.replace(/Call log[\s\S]*?(?=\n    at)/, '')))))
  } finally {
    await navegador.close()
    await servidor?.close()
  }
  console.log(falhas.length ? falhas.join('\n') : `Tudo certo: ${feitos} conferências, ${endereco}`)
  process.exit(falhas.length ? 1 : 0)
}

export async function abrir(w, h, { toque = true, hash = '', iphone = false, professor = false, base = endereco } = {}) {
  const contexto = await navegador.newContext({ viewport: { width: w, height: h }, hasTouch: toque, isMobile: toque })
  if (iphone)
    await contexto.addInitScript(() =>
      Object.defineProperty(Document.prototype, 'fullscreenEnabled', { get: () => undefined }),
    )
  // O cartão da primeira vez cobre o mapa: só a cena do professor quer ver.
  if (!professor) await contexto.addInitScript(() => { try { localStorage.setItem('war2:professor', 'nao') } catch {} })
  const pagina = await contexto.newPage()
  pagina.setDefaultTimeout(5000)
  const nome = `${w}x${h}${iphone ? ' sem tela cheia' : ''}`
  pagina.on('pageerror', (e) => falhas.push(`${nome}: ${e.message}`))
  await pagina.goto(base + hash, { timeout: 30000 })
  await pagina.locator('[data-slide], .inicio, .roteiro, .configurar').first().waitFor({ timeout: 30000 })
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
    contexto,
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

/** Toca no lugar da ficha do território, onde quer que ele esteja na tela. */
export async function tocarNo(u, id, toque) {
  const [fx, fy] = territorios.find((t) => t.id === id).ficha
  const p = await u.pagina.evaluate(([x, y]) => {
    const r = new DOMPoint(x, y).matrixTransform(document.querySelector('.mapa svg > g').getScreenCTM())
    return [r.x, r.y]
  }, [fx, fy])
  if (toque) await u.pagina.touchscreen.tap(...p)
  else await u.pagina.mouse.click(...p)
}
