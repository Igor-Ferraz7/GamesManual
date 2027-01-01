// Abre o site como as pessoas: node testes/aparelhos.mjs [endereço] [telas|partida|livre|aovivo|semrede]
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'
import { preview } from 'vite'

const [endereco, qual] = process.argv.slice(2)
const servidor = endereco ? null : await preview({ preview: { port: 0, open: false }, logLevel: 'silent' })
const base = endereco || servidor.resolvedUrls.local[0]
const b = await chromium.launch()
mkdirSync('fotos', { recursive: true })
let ok = 0
const falhas = []
const certo = (x, nome) => (x ? ok++ : falhas.push(nome))
const erros = []
const TELAS = { pequeno: [360, 640], celular: [390, 844], deitado: [844, 390], largo: [1280, 800] }

async function aparelho([width, height] = TELAS.celular, extra = {}) {
  const c = await b.newContext({ viewport: { width, height }, hasTouch: width < 900, permissions: ['clipboard-write', 'clipboard-read'], ...extra })
  const p = await c.newPage()
  p.on('pageerror', (e) => erros.push(e.message))
  p.setDefaultTimeout(8000)
  return p
}
const botao = (p, nome, exact = true) => p.getByRole('button', { name: nome, exact })
const total = async (p, equipe) => +(await p.getByLabel(`Total: ${equipe}`).innerText())
const espera = async (f, nome, ms = 20000) => {
  const fim = Date.now() + ms
  while (Date.now() < fim) {
    if (await f().catch(() => false)) return certo(true, nome)
    await new Promise((r) => setTimeout(r, 150))
  }
  certo(false, nome)
}
/** Nada escapa para o lado, nada pequeno demais para o dedo, nada cortado. */
async function conferir(p, nome, foto = true) {
  const r = await p.evaluate(() => {
    const ruins = []
    const larg = document.documentElement.clientWidth
    if (document.documentElement.scrollWidth > larg) ruins.push(`rola de lado ${document.documentElement.scrollWidth}`)
    for (const e of document.querySelectorAll('button, a, input, summary')) {
      const q = e.getBoundingClientRect()
      if (!q.width || e.closest('footer')) continue
      if (q.height < 43.5) ruins.push(`baixo: ${e.textContent} ${q.height}`)
      if (e.closest('.turno') && q.top < 0) ruins.push(`acima: ${e.textContent}`)
      if (q.left < -0.5 || q.right > larg + 0.5) ruins.push(`fora: ${e.textContent}`)
      if (e.scrollWidth > e.clientWidth + 1 && e.tagName !== 'INPUT') ruins.push(`cortado: ${e.textContent}`)
    }
    return ruins
  })
  certo(!r.length, `${nome}: ${r.join('; ')}`)
  if (foto) await p.screenshot({ path: `fotos/${nome}.png`, fullPage: true })
}

const cenas = {
  async telas() {
    await Promise.all(
      Object.entries(TELAS).map(async ([t, tam]) => {
        const p = await aparelho(tam)
        await p.goto(base)
        await conferir(p, `inicio-${t}`)
        for (const nome of ['Manual', 'Jogar contra bots', 'Placar da partida', 'Abrir um placar']) certo(await p.getByRole('link', { name: nome }).first().isVisible(), `${t}: link ${nome}`)
        await p.goto(base + 'say-my-name/')
        await conferir(p, `manual-${t}`)
        await botao(p, 'Mais uma pessoa').click()
        certo((await p.locator('#preparar').innerText()).includes('35 cartas'), 'conta do baralho')
        for (let i = 0; i < 11; i++) {
          await p.locator('#treino').getByRole('button', { name: i % 2 ? 'Não pode' : 'Pode', exact: true }).click()
          await p.locator('#treino').getByRole('button', { name: /Próxima|Ver o resultado/ }).click()
        }
        certo(/\d+ de 11 certas/.test(await p.locator('#treino').innerText()), 'treino termina')
        await botao(p, 'Placar').click()
        await conferir(p, `nova-${t}`)
        await botao(p, 'Todos contra todos').click()
        await botao(p, '8').click()
        await botao(p, 'Começar').click()
        await p.getByLabel('Total: Pessoa 8').waitFor()
        await conferir(p, `todos-${t}`)
        await botao(p, /Vez de Pessoa 1/).click()
        await botao(p, 'Já!').click()
        await p.waitForTimeout(700)
        await conferir(p, `todos-turno-${t}`)
        await botao(p, 'Pessoa 5').click()
        await botao(p, 'Passou').click()
        certo((await p.getByLabel('Total: Pessoa 1').textContent()) === '1' && (await p.getByLabel('Total: Pessoa 5').textContent()) === '1', 'todos: 1 para quem deu e 1 para quem acertou')
        await p.goto(base)
        await p.locator('.jogo', { hasText: 'Hitster' }).getByRole('link', { name: 'Manual' }).click()
        await p.getByRole('heading', { name: 'Hitster', level: 1 }).waitFor()
        await conferir(p, `hitster-${t}`)
        certo(await p.evaluate(() => [...document.querySelectorAll('.atalhos a')].every((a) => document.querySelector(a.hash))), 'hitster: atalhos levam a algum lugar')
        const linha = p.locator('#treinar')
        // 1975 antes de 1999: certo. 2017 antes de tudo: errado, e a carta sai.
        await linha.getByRole('button', { name: 'Antes de 1999' }).click()
        certo((await linha.innerText()).includes('A carta é sua'), 'hitster: acerto')
        await linha.getByRole('button', { name: 'Próxima música' }).click()
        await linha.getByRole('button', { name: 'Antes de 1975' }).click()
        certo((await linha.innerText()).includes('vai para a caixa') && (await linha.locator('.cartao').count()) === 2, 'hitster: erro')
        await linha.getByRole('button', { name: 'Próxima música' }).click()
        await linha.getByRole('button', { name: 'Entre 1975 e 1999' }).click()
        await linha.getByRole('button', { name: 'Próxima música' }).click()
        await linha.getByRole('button', { name: 'Depois de 1999' }).click()
        certo((await linha.innerText()).includes('Mesmo ano'), 'hitster: mesmo ano')
        await linha.getByRole('button', { name: 'Próxima música' }).click()
        await linha.getByRole('button', { name: 'Depois de 1999' }).click()
        await conferir(p, `hitster-linha-${t}`)
        await linha.getByRole('button', { name: 'Ver o resultado' }).click()
        certo((await linha.innerText()).includes('5 cartas na linha'), 'hitster: resultado')
        await p.goto(base + 'placar/')
        await conferir(p, `livre-nova-${t}`)
        await p.close()
      }),
    )
  },

  async partida() {
    const p = await aparelho()
    await p.clock.install({ time: 1e12 })
    await p.clock.pauseAt(1e12 + 1000) // o tempo só anda com runFor
    await p.goto(base + 'say-my-name/#placar')
    await botao(p, 'Menos: Cartas de cada uma').click()
    await botao(p, 'Menos: Cartas de cada uma').click() // 3 x 4 = 12 cartas
    await botao(p, 'Começar').click()
    await conferir(p, 'partida')
    // Um turno inteiro, com o relógio adiantado.
    await botao(p, /Vez de Equipe 1/).click()
    await conferir(p, 'turno-antes')
    await botao(p, 'Já!').click()
    await botao(p, /^Acertou/).click()
    certo((await total(p, 'Equipe 1')) === 0, 'toque duplo em Já! não dá ponto')
    await p.clock.runFor(1000)
    for (let i = 0; i < 4; i++) await botao(p, /^Acertou/).click()
    await botao(p, 'Desfazer').click()
    await conferir(p, 'turno')
    await p.clock.runFor(25000)
    certo((await p.locator('.relogio').getAttribute('data-pouco')) === 'true', 'aviso nos últimos segundos')
    await p.clock.runFor(4200)
    await botao(p, 'Pronto').click({ timeout: 2000 })
    certo(await botao(p, 'Pronto').isVisible(), 'toque na virada não fecha o turno')
    await p.clock.runFor(1000)
    await conferir(p, 'turno-fim')
    await botao(p, 'Faltou marcar 1').click()
    await botao(p, 'Pronto').click()
    certo((await total(p, 'Equipe 1')) === 4, 'turno rendeu 4')
    certo(await botao(p, /Vez de Equipe 2/).isVisible(), 'a vez passou')
    // Quebrar a regra na rodada 1 tira a vez.
    await botao(p, /Vez de Equipe 2/).click()
    await botao(p, 'Já!').click()
    await p.clock.runFor(1000)
    await botao(p, 'Quebrou a regra').click()
    await p.clock.runFor(500)
    await botao(p, 'Perde a vez?').click()
    await p.clock.runFor(1000)
    certo((await p.locator('.turno').innerText()).includes('Perdeu a vez'), 'perde a vez')
    await botao(p, 'Pronto').click()
    // Fecha as 12 cartas.
    for (let i = 0; i < 8; i++) await botao(p, i % 2 ? 'Mais 1: Equipe 1' : 'Mais 1: Equipe 2').click()
    certo((await p.locator('.progresso').innerText()).includes('acabou a rodada'), 'percebe o fim da rodada')
    await botao(p, 'Ir para a rodada 2').click()
    // Acabar as cartas encerra o turno antes do tempo.
    for (let i = 0; i < 11; i++) await botao(p, 'Mais 1: Equipe 2').click()
    await botao(p, /Vez de/).click()
    await botao(p, 'Já!').click()
    await p.clock.runFor(1000)
    await botao(p, 'Passou ou errou').click()
    await botao(p, /^Acertou/).click()
    await p.clock.runFor(1000)
    certo((await p.locator('.turno').innerText()).includes('Acabaram as cartas'), 'acabaram as cartas')
    await botao(p, 'Pronto').click()
    await botao(p, 'Ir para a rodada relâmpago').click()
    certo(!(await botao(p, /Vez de/).count()), 'relâmpago não tem cronômetro de equipe')
    await botao(p, 'Mais 1: Equipe 2').click()
    await conferir(p, 'relampago')
    await botao(p, 'Ir para a rodada 3').click()
    await botao(p, 'Mais 1: Equipe 2').click()
    await p.reload()
    certo((await total(p, 'Equipe 1')) + (await total(p, 'Equipe 2')) === 26, 'recarregar não perde nada')
    await botao(p, 'Nomes').click()
    await p.getByLabel('Nome: Equipe 2').fill('Os Tagarelas')
    await botao(p, '+ Equipe').click()
    await conferir(p, 'nomes')
    await botao(p, 'Fechar').click()
    certo((await p.getByLabel(/^Total/).count()) === 3, 'equipe a mais no meio da partida')
    await botao(p, 'Manual').click()
    await botao(p, 'Placar').click()
    await botao(p, 'Terminar e ver quem venceu').click()
    certo((await p.locator('h1').innerText()) === 'Os Tagarelas venceu!', 'vencedor')
    await conferir(p, 'fim')
    await botao(p, 'Jogar outra, com as mesmas equipes').click()
    certo((await total(p, 'Os Tagarelas')) === 0 && (await p.locator('.cartoes').innerText()).includes('1 vitória'), 'nova partida guarda a vitória')
    await p.getByRole('link', { name: '← Jogos' }).click()
    await p.getByRole('link', { name: 'Placar da partida' }).click()
    await espera(() => botao(p, /Continuar de onde parou/).isVisible(), 'continuar', 5000)
  },

  async livre() {
    const p = await aparelho()
    await p.goto(base + 'placar/')
    await botao(p, '3').click()
    await botao(p, 'Menos pontos').click()
    await botao(p, 'Começar').click()
    await botao(p, 'Mais 5: Equipe 1').click()
    await botao(p, 'Mais 1: Equipe 2').click()
    await botao(p, 'Digitar os pontos da rodada: Equipe 3').click()
    await p.getByLabel('Pontos', { exact: true }).fill('-12')
    await botao(p, 'Guardar').click()
    certo((await total(p, 'Equipe 3')) === -12, 'ponto digitado')
    await botao(p, 'Rodada 2 ›').click()
    await botao(p, 'Mais 5: Equipe 3').click()
    certo((await total(p, 'Equipe 3')) === -7, 'soma das rodadas')
    certo((await p.locator('.cartoes li[data-frente=true] h2').innerText()).startsWith('Equipe 3'), 'menos pontos lidera')
    await conferir(p, 'livre')
    await botao(p, 'Convidar outro aparelho').click()
    await conferir(p, 'convite')
    await p.keyboard.press('Escape')
    await botao(p, 'Nova partida').click()
    await botao(p, 'Zerar os pontos?').click({ delay: 500 })
    certo((await total(p, 'Equipe 3')) === 0 && (await p.locator('.cartoes').innerText()).includes('1 vitória'), 'nova partida')
  },

  /** Três aparelhos de verdade, pelos serviços públicos. */
  async aovivo() {
    const [a, c, d] = await Promise.all([aparelho(), aparelho(), aparelho(TELAS.largo)])
    await a.goto(base + 'say-my-name/#placar')
    await botao(a, '3').click()
    await botao(a, 'Começar').click()
    await botao(a, 'Mais 1: Equipe 1').click()
    await botao(a, 'Convidar outro aparelho').click()
    const codigo = await a.locator('.codigo b').innerText()
    await espera(async () => (await a.locator('.situacao').innerText()).includes('Ao vivo'), 'A conectou')
    await botao(a, 'Fechar').click()
    // Um entra pelo link, o outro digita o código na tela inicial.
    await c.goto(a.url())
    await d.goto(base)
    await d.getByLabel('Já tem um código?').fill(codigo.toLowerCase())
    await botao(d, 'Entrar').click()
    const todos = [a, c, d]
    for (const p of todos) await espera(async () => (await total(p, 'Equipe 1')) === 1 && (await p.locator('.ao-vivo').innerText()).includes('Ao vivo'), 'todos na mesma sala')
    // Todos marcam ao mesmo tempo, até na mesma equipe.
    const t = Date.now()
    await Promise.all(todos.flatMap((p, i) => [(async () => {
      for (let k = 0; k < 6; k++) {
        await botao(p, `Mais 1: Equipe ${(k % 2 ? i : 0) + 1}`).click()
        await p.waitForTimeout(70)
      }
    })()]))
    const quer = [1 + 9 + 3, 3, 3]
    for (const p of todos) await espera(async () => (await Promise.all([1, 2, 3].map((n) => total(p, `Equipe ${n}`)))).join() === quer.join(), 'nenhum ponto perdido')
    console.log(`  igual nos três ${Date.now() - t} ms depois do primeiro toque`)
    // O cronômetro de um aparece no outro.
    await botao(a, /Vez de Equipe 1/).click()
    await botao(a, 'Já!').click()
    await c.getByText('Equipe 1 está jogando').waitFor()
    certo(true, 'cronômetro visto de fora')
    await c.screenshot({ path: 'fotos/assistindo.png' })
    // Sem internet, marca; quando volta, junta.
    await d.context().setOffline(true)
    await botao(d, 'Mais 1: Equipe 3').click()
    await botao(c, 'Mais 1: Equipe 3').click()
    certo((await total(d, 'Equipe 3')) === 4, 'marca sem internet')
    await d.waitForTimeout(1500)
    await d.context().setOffline(false)
    for (const p of [a, c, d]) await espera(async () => (await p.getByLabel('Total: Equipe 3').textContent()) === '5', 'junta quando a internet volta', 30000)
    // Todos fecham; quem chega depois ainda acha o placar.
    await a.waitForTimeout(2000) // o tempo de a cópia juntada sair
    await Promise.all(todos.map((p) => p.context().close()))
    const e = await aparelho()
    await e.goto(`${base}say-my-name/#sala=${codigo.replace(' ', '')}`)
    await espera(async () => (await total(e, 'Equipe 3')) === 5, 'placar guardado para quem chega depois')
    await e.goto(base + 'placar/#sala=PZZZZZZ2')
    certo(await e.getByText('Procurando o placar').isVisible(), 'código sem placar explica')
    await e.screenshot({ path: 'fotos/procurando.png' })
  },

  async semrede() {
    const p = await aparelho()
    await p.goto(base)
    await p.evaluate(() => navigator.serviceWorker.ready)
    await p.waitForFunction(async () => (await caches.keys()).some((k) => k.startsWith('jogos-')))
    await p.context().setOffline(true)
    for (const [onde, texto] of [['', 'O que vamos jogar?'], ['say-my-name/', 'Say My Name'], ['hitster/', 'Hitster'], ['placar/', 'Placar']]) {
      await p.goto(base + onde)
      certo((await p.locator('h1').first().innerText()) === texto, `sem internet: ${onde}`)
    }
  },
}

const rodar = qual ? qual.split(',') : Object.keys(cenas)
await Promise.all(rodar.map((n) => cenas[n]().catch((e) => falhas.push(`${n}: ${e.message.split('\n').slice(0, 4).join(' ')}`))))
await b.close()
await servidor?.close()
falhas.push(...erros.map((e) => 'erro na página: ' + e))
console.log(`${ok} ok, ${falhas.length} falhas`)
falhas.forEach((f) => console.log('  FALHOU', f))
process.exit(falhas.length ? 1 : 0)
