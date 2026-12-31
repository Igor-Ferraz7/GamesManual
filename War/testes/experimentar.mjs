// Usa as ferramentas do botão "Experimentar", o roteiro, o "esconder rápido" e o site sem internet.
// Uso: npm run experimentar [endereço]. Sem endereço, usa o site já montado (npm run build antes).
import { existsSync, readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { abrir, espera, rodar } from './pessoa.mjs'

const dados = (n) => JSON.parse(readFileSync(new URL(`../war2-base/dados/${n}.json`, import.meta.url), 'utf8'))
const territorios = dados('territorios')
const nome = (id) => territorios.find((t) => t.id === id).nome
const slides = JSON.parse(readFileSync(new URL('../war2-base/slides/indice.json', import.meta.url), 'utf8'))

/** Toca no lugar da ficha do território, onde quer que ele esteja na tela. */
async function tocarNo(u, id, toque) {
  const [fx, fy] = territorios.find((t) => t.id === id).ficha
  const p = await u.pagina.evaluate(([x, y]) => {
    const r = new DOMPoint(x, y).matrixTransform(document.querySelector('.mapa svg > g').getScreenCTM())
    return [r.x, r.y]
  }, [fx, fy])
  if (toque) await u.pagina.touchscreen.tap(...p)
  else await u.pagina.mouse.click(...p)
}

async function fronteiras(w, h, toque) {
  const u = await abrir(w, h, { toque, hash: '#/s/vizinho' })
  const titulo = () => u.pagina.locator('.painel h2').innerText()
  const veredito = () => u.pagina.locator('.veredito').innerText()
  await espera(300)
  await u.foto(`botao-experimentar-${w}x${h}`)
  await u.pagina.getByRole('button', { name: 'Experimentar' }).click()
  await u.pagina.locator('.mapa svg > g').waitFor()
  await u.certo('gira só em pé', u.girada, w < 600)

  // Os 43, com o mundo inteiro na tela
  for (const t of territorios) {
    await tocarNo(u, t.id, toque)
    await u.certo(`tocar em ${t.nome}`, titulo, t.nome)
    await u.certo(`${t.nome}: vizinhos acesos`, async () => (await u.pagina.locator('.fichas button').allInnerTexts()).sort().join(), t.vizinhos.map(nome).sort().join())
    await u.certo(`${t.nome}: Centro`, () => u.pagina.locator('.centro-sim').count(), t.centro ? 1 : 0)
    await tocarNo(u, t.id, toque)
    await u.certo('tocar de novo limpa', titulo, 'Quem é vizinho?')
  }
  for (const [a, b, certo, texto] of [
    ['alasca', 'vladivostok', true, 'De ponta a ponta'],
    ['brasil', 'argelia', true, 'linha pontilhada'],
    ['omsk', 'china', true, 'Confira esta no seu tabuleiro'],
    ['dudinka', 'china', false, 'Passe por'],
    ['orientemedio', 'china', false, 'Passe por'],
    ['congo', 'madagascar', false, 'Sudão'],
    ['australia', 'islandia', false, 'no menor caminho'],
  ]) {
    await tocarNo(u, a, toque)
    await u.certo(a, titulo, nome(a))
    await tocarNo(u, b, toque)
    await u.certo(`${a} e ${b}`, veredito, certo ? 'É vizinho' : 'Não é vizinho')
    await u.certo(`${a} e ${b}: explica`, async () => (await u.pagina.locator('.painel').innerText()).includes(texto), true)
    if (b === 'islandia' || b === 'china') await espera(200).then(() => u.foto(`fronteira-${a}-${w}x${h}`))
    await u.pagina.getByRole('button', { name: 'Limpar' }).click()
  }

  // Zoom
  const escala = () => u.pagina.locator('.mapa svg > g').evaluate((e) => +e.getAttribute('transform').match(/matrix\(([\d.]+)/)[1])
  const inteiro = await escala()
  await u.pagina.getByRole('button', { name: 'Europa', exact: true }).click()
  await u.certo('Europa aproxima', async () => (await escala()) > inteiro * 1.8, true)
  await espera(350)
  await tocarNo(u, 'alemanha', toque)
  await u.certo('tocar com zoom', titulo, 'Alemanha')
  await u.pagina.getByRole('button', { name: 'Mundo' }).click()
  await u.certo('Mundo volta', async () => Math.abs((await escala()) - inteiro) < 0.01, true)
  await espera(350)
  if (toque) {
    await u.arrastar([[0.3, 0.5], [0.15, 0.5]], [[0.4, 0.5], [0.55, 0.5]])
    await u.certo('pinça no mapa', async () => (await escala()) > inteiro * 1.8, true)
    await u.certo('pinça não escolhe território', titulo, 'Alemanha')
  }
  await u.certo('nada saiu do lugar', u.inteira, 'nada deslocado')
  await u.pagina.goBack()
  await u.certo('voltar do celular fecha', () => u.pagina.locator('.ferramenta').count(), 0)
  await u.certo('e fica no slide', u.slide, 'vizinho')
  await u.fechar()
}

async function contas() {
  const u = await abrir(844, 390, { hash: '#/s/ex-soma/experimentar' })
  const total = () => u.pagina.locator('.total b').innerText()
  const limpar = () => u.pagina.getByRole('button', { name: /^Limpar/ }).click()
  await u.certo('conta do Azul, igual ao slide', total, '5')
  await limpar()
  // 19 territórios: América do Sul inteira, 3 da Oceania, 3 Centros
  for (const id of ['brasil', 'peru', 'argentina', 'venezuela', 'sumatra', 'borneu', 'novaguine', 'china', 'egito', 'alasca', 'mackenzie', 'groenlandia', 'vancouver', 'islandia', 'suecia', 'franca', 'argelia', 'aral', 'omsk'])
    if (territorios.some((t) => t.id === id)) await tocarNo(u, id, true)
    else throw new Error(`não existe: ${id}`)
  await u.certo('19 territórios dão 17', total, '17')
  await espera(200)
  await u.foto('conta-17')
  const guardado = await u.pagina.evaluate(() => JSON.stringify(localStorage) + location.href)
  await u.certo('marcas não ficam guardadas nem no endereço', /argentina|islandia/.test(guardado), false)

  // Objetivos usam as mesmas marcas
  await u.pagina.evaluate(() => (location.hash = '#/s/c-obj1/experimentar'))
  await u.pagina.getByRole('button', { name: 'Limpar o mapa (19)' }).waitFor()
  await u.pagina.getByRole('button', { name: 'América do Norte e Oceania inteiras.' }).click()
  await u.foto('objetivo')
  const an = territorios.filter((t) => t.continente === 'AN').length
  await u.certo('quanto falta', () => u.pagina.locator('.veredito').innerText(), `Faltam ${an - 4 + 1} territórios`)

  // Esconder rápido
  await u.pagina.locator('.ferramenta').getByRole('button', { name: 'Esconder rápido' }).click()
  await u.certo('esconde na hora', u.slide, 'mapa')
  await u.certo('sem ferramenta à vista', () => u.pagina.locator('.ferramenta').count(), 0)
  await u.certo('nem no título', () => u.pagina.title().then((t) => /bjetivo/.test(t)), false)
  await u.pagina.getByRole('button', { name: 'Esconder rápido' }).click()
  await u.certo('volta ao objetivo', () => u.pagina.locator('.veredito').isVisible(), true)
  await u.pagina.getByRole('button', { name: 'Voltar ao slide' }).click()
  await u.certo('fecha', () => u.pagina.locator('.ferramenta').count(), 0)
  await u.fechar()

  const v = await abrir(844, 390, { hash: '#/s/c-obj2' })
  await v.pagina.getByRole('button', { name: 'Esconder rápido' }).click()
  await v.certo('esconde o slide secreto', v.slide, 'mapa')
  await v.pagina.getByRole('button', { name: 'Esconder rápido' }).click()
  await v.certo('volta ao slide secreto', v.slide, 'c-obj2')
  await v.pagina.evaluate(() => (location.hash = '#/s/dados'))
  await v.certo('fora da colinha não aparece', () => v.pagina.getByRole('button', { name: 'Esconder rápido' }).count(), 0)
  await v.fechar()
}

async function dadosEChances() {
  const u = await abrir(844, 390, { hash: '#/s/dados/experimentar' })
  const numeros = async () => (await u.pagina.locator('.ferramenta output').allInnerTexts()).map(Number)
  await u.pagina.getByRole('button', { name: 'Rolar os dados' }).waitFor()
  let antes = await numeros()
  for (let i = 0; i < 12 && antes[0] > 1 && antes[1] > 0; i++) {
    await u.pagina.getByRole('button', { name: 'Rolar os dados' }).click()
    await u.pagina.locator('.duelo[data-vence]').first().waitFor()
    const agora = await numeros()
    const perdas = antes[0] - agora[0] + antes[1] - agora[1]
    await u.certo('cada par tira 1', perdas, Math.min(3, antes[0] - 1, antes[1]))
    await u.certo('pares mostrados', () => u.pagina.locator('.duelo[data-vence]').count(), perdas)
    antes = agora
  }
  await u.certo('termina', () => u.pagina.getByRole('button', { name: 'Recomeçar' }).isVisible(), true)

  await u.pagina.evaluate(() => (location.hash = '#/s/ex-ar/experimentar'))
  await u.pagina.getByRole('button', { name: 'Bombardear' }).click()
  for (let i = 0; i < 300 && !(await u.pagina.getByRole('button', { name: 'Recomeçar' }).count()); i++) {
    // Toca sem parar no mesmo lugar, como quem está com pressa.
    await u.pagina.locator('.acao.forte').tap({ force: true })
    await espera(120)
    const [, alvo] = await numeros()
    if (alvo < 1) await u.certo('alvo nunca zera', alvo, '1 ou mais')
  }
  await u.pagina.locator('.acao.forte').tap({ force: true })
  await u.certo('tocar rápido não apaga o resultado', () => u.pagina.locator('.diario li').count().then((n) => n > 0), true)
  await u.certo('bombardeio termina', () => u.pagina.getByRole('button', { name: 'Recomeçar' }).isVisible(), true)
  await u.foto('bombardeio-fim')

  await u.pagina.evaluate(() => (location.hash = '#/s/p-conquista/experimentar'))
  const ref = dados('referencia-de-chances').conquistarAtacandoAteOFim
  const p = (a, d) => Math.round(ref.find((r) => r.noTerritorioDeAtaque === a && r.defesa === d).prob * 100) + '%'
  await u.certo('6 contra 3', () => u.pagina.locator('.numero').innerText(), p(6, 3))
  // Até a próxima combinação que a referência traz com a mesma defesa
  const maior = ref.filter((r) => r.defesa === 3 && r.noTerritorioDeAtaque > 6)[0].noTerritorioDeAtaque
  for (let i = 6; i < maior; i++) await u.pagina.getByRole('button', { name: 'Mais: No seu território' }).click()
  await u.certo(`${maior} contra 3`, () => u.pagina.locator('.numero').innerText(), p(maior, 3))

  await u.pagina.evaluate(() => (location.hash = '#/s/usar/experimentar'))
  await u.pagina.getByRole('button', { name: 'É inimigo' }).click()
  await u.certo('duas cartas suas liberam transporte', () => u.pagina.getByText(/Transporte entre/).count(), 1)
  await u.pagina.getByRole('button', { name: '+5', exact: true }).click()
  await u.pagina.getByRole('button', { name: '+2', exact: true }).click()
  await u.certo('mão cheia não aceita mais', () => u.pagina.getByRole('button', { name: '+4', exact: true }).isDisabled(), true)
  await u.certo('soma dos números', () => u.pagina.getByText('Brasil recebe 11 exércitos').count(), 1)
  await u.foto('cartas-cheia')
  await u.pagina.evaluate(() => (location.hash = '#/s/nossotab/experimentar'))
  await u.pagina.getByRole('button', { name: 'Azul' }).click()
  await u.certo('territórios do Azul', () => u.pagina.locator('.linhas-lista li').count(), dados('sorteio-6-jogadores').territorios.azul.length)
  await u.foto('nosso-tabuleiro-azul')
  await u.fechar()
}

/** Em cada tela, nenhum texto ou botão das ferramentas pode vazar para os lados. */
async function cabe(w, h, toque) {
  const u = await abrir(w, h, { toque, hash: '#/s/capa' })
  for (const s of ['c-EU', 'nossotab', 'ex-soma', 'dados', 'dados-ar', 'usar', 'c-obj1', 'c-obj3', 'p-conquista', 'p-batalha', 'p-avioes']) {
    await u.pagina.evaluate((s) => (location.hash = `#/s/${s}/experimentar`), s)
    await u.pagina.locator('.ferramenta').waitFor()
    await espera(120)
    await u.certo(`${s} cabe`, () =>
      u.pagina.evaluate(() => {
        const vaza = [...document.querySelectorAll('.painel, .painel *, .mesa, .mesa *')].filter((e) => !e.closest('svg') && e.scrollWidth > e.clientWidth + 1 && e.clientWidth && getComputedStyle(e).display !== 'inline')
        return vaza.map((e) => `${e.tagName}.${e.className}`).slice(0, 3).join() || 'cabe'
      }), 'cabe')
    await u.foto(`ferramenta-${w}x${h}-${s}`)
  }
  await u.fechar()
}

async function roteiro() {
  const u = await abrir(390, 844)
  await u.pagina.getByRole('button', { name: 'Roteiro do apresentador' }).tap()
  await u.certo('roteiro não gira', u.girada, false)
  const falas = slides.filter((s) => s.roteiro)
  await u.certo('primeira fala, igual ao original', () => u.pagina.locator('.fale').innerText(), falas[0].roteiro.fale)
  await u.pagina.locator('.proximo').tap()
  await u.certo('segunda fala', () => u.pagina.locator('.fale').innerText(), falas[1].roteiro.fale)
  await u.certo('o que fazer na mesa', () => u.pagina.locator('.mesa-texto').innerText(), falas[1].roteiro.mesa)
  await u.foto('roteiro')
  await u.pagina.reload()
  await u.certo('recarregar mantém o lugar', () => u.pagina.locator('.fale').innerText(), falas[1].roteiro.fale)
  await u.pagina.getByRole('button', { name: 'Início' }).tap()
  await u.pagina.getByRole('button', { name: /[íÍ]ndice/ }).first().tap()
  await u.certo('roteiro fora do índice', () => u.pagina.getByRole('dialog').getByText(/oteiro/).count(), 0)
  await u.fechar()
}

const pronto = (u) => u.pagina.evaluate(() => navigator.serviceWorker.ready.then(() => true))

async function semInternet() {
  const u = await abrir(844, 390)
  await pronto(u)
  await u.contexto.setOffline(true)
  await u.pagina.reload()
  await u.certo('abre sem internet', () => u.pagina.locator('.inicio').isVisible(), true)
  for (const s of slides) {
    await u.pagina.evaluate((id) => (location.hash = `#/s/${id}`), s.id)
    await u.certo(`${s.id} sem internet`, u.slide, s.id)
  }
  await u.pagina.evaluate(() => (location.hash = '#/s/vizinho/experimentar'))
  await u.certo('mapa sem internet', () => u.pagina.locator('.mapa svg > g').isVisible(), true)
  await u.certo('fontes sem internet', () => u.pagina.evaluate(() => document.fonts.ready.then(() => document.fonts.check("700 20px 'Barlow Semi Condensed'"))), true)
  await u.fechar()
}

/** Serve o site montado por conta própria e "publica" outra versão no meio. */
async function versaoNova() {
  const dist = fileURLToPath(new URL('../dist/', import.meta.url))
  const base = '/GamesManual/war/'
  let versao = 1
  const tipos = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml' }
  const servidor = createServer((q, r) => {
    let f = join(dist, decodeURIComponent(q.url.split(/[?#]/)[0]).slice(base.length))
    if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html')
    if (!existsSync(f)) return r.writeHead(404).end()
    r.setHeader('content-type', tipos[extname(f)] ?? 'application/octet-stream')
    let c = readFileSync(f)
    if (f.endsWith('sw.js')) c = c.toString().replace(/'war2-\w+'/, `'war2-teste${versao}'`)
    r.end(c)
  })
  await new Promise((ok) => servidor.listen(0, '127.0.0.1', ok))
  const u = await abrir(844, 390, { base: `http://127.0.0.1:${servidor.address().port}${base}` })
  const aviso = u.pagina.getByRole('button', { name: 'Nova versão, toque para atualizar' })
  await pronto(u)
  await u.pagina.reload()
  await espera(400)
  await u.certo('sem versão nova, sem aviso', () => aviso.count(), 0)
  versao = 2
  await u.pagina.reload()
  await u.pagina.locator('.inicio').waitFor()
  await aviso.waitFor()
  await u.foto('versao-nova')
  await Promise.all([u.pagina.waitForNavigation(), aviso.tap()])
  await u.certo('atualizou', () => u.pagina.evaluate(() => caches.keys().then((k) => k.join())), 'war2-teste2')
  await espera(300)
  await u.certo('aviso some', () => aviso.count(), 0)
  await u.fechar()
  servidor.close()
}

await rodar(4200, [
  () => fronteiras(844, 390, true),
  () => fronteiras(390, 844, true),
  () => fronteiras(1366, 768, false),
  contas,
  dadosEChances,
  () => cabe(740, 360, true),
  () => cabe(390, 844, true),
  () => cabe(1366, 768, false),
  () => cabe(1180, 820, true),
  roteiro,
  semInternet,
  ...(existsSync(new URL('../dist/sw.js', import.meta.url)) ? [versaoNova] : []),
])
