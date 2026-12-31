// Joga pela interface: toca no mapa e nos botões, como uma pessoa, e confere com o estado guardado.
// Uso: npm run jogar [endereço]. Sem endereço, usa o site já montado (npm run build antes).
import { abrir, dados, espera, rodar, territorios, tocarNo } from './pessoa.mjs'

const porId = Object.fromEntries(territorios.map((t) => [t.id, t]))

async function partida(w, h, toque, { rodadas = 3, semente = '7', jogadores = 4 } = {}) {
  const u = await abrir(w, h, { toque, hash: 'jogar/' })
  const { pagina } = u
  const botao = (name, exact = true) => pagina.getByRole('button', { name, exact })
  const foto = (n) => u.foto(`jogo-${w}x${h}-${n}`)
  const estado = () => pagina.evaluate(() => JSON.parse(localStorage.getItem('war2:partida') || 'null')?.estado)
  const eu = (e) => e.jogadores.find((j) => j.humano)
  const minha = (e) => e && (e.fase === 'fim' || e.jogadores[e.vez].humano)
  const toco = (id) => tocarNo(u, id, toque)
  const aviso = () => pagina.locator('.por-que-nao').innerText()
  const vistas = new Set()
  /** Peças que não dá para tocar: fora da tela, embaixo do cartão ou de um botão. */
  const tapadas = (ids) =>
    pagina.evaluate((ts) => {
      const m = document.querySelector('.mapa svg > g').getScreenCTM()
      return ts
        .filter((t) => {
          const r = new DOMPoint(...t.ficha).matrixTransform(m)
          return !document.elementFromPoint(r.x, r.y)?.closest('.mapa svg')
        })
        .map((t) => t.id)
        .join(', ')
    }, ids.map((id) => ({ id, ficha: porId[id].ficha })))

  await foto('00-config')
  await pagina.getByText('Regras que mudam conforme a edição').click()
  await espera(100)
  await foto('01-regras')
  await pagina.getByLabel('Semente').fill(semente)
  for (const cor of ['Verde', 'Amarelo'].slice(0, jogadores - 4)) await botao(`Próximo: ${cor}`).click()
  await botao('Começar').click()
  await pagina.locator('.mapa svg > g').waitFor()
  await u.certo('gira só em pé', u.girada, w < 600)
  await pagina.locator('.aviso-girar').waitFor({ state: 'detached' })

  const ateMinha = async () => {
    for (let i = 0; i < 40; i++) {
      const e = await estado()
      if (minha(e)) return e
      const pular = botao('Pular').or(botao('Ir ao fim'))
      if (await pular.count()) await pular.click({ timeout: 1000 }).catch(() => {})
      await espera(60)
    }
    throw new Error('a vez não voltou')
  }
  const donos = (e, cor) => territorios.filter((t) => e.casas[t.id].dono === cor).map((t) => t.id)

  async function receber(e) {
    const cor = eu(e).cor
    await u.certo('receber: nenhuma peça tapada', () => tapadas(territorios.map((t) => t.id)), '')
    const inimigo = territorios.find((t) => e.casas[t.id].dono !== cor).id
    await toco(inimigo)
    await u.certo('colocar em inimigo explica', async () => /Coloque em um território seu/.test(await aviso()), true)
    await botao('Ir atacar').or(botao('Passar a vez')).click()
    await u.certo('encerrar com exércitos na mão explica', async () => /ainda tem \d+ exércitos? para colocar/.test(await aviso()), true)
    await foto(`${e.rodada}-${e.etapa}-receber`)
    const meus = donos(e, cor)
    // Um toque, desfazer, e de novo
    const melhor = meus.filter((id) => porId[id].vizinhos.some((v) => e.casas[v].dono !== cor)).sort((a, b) => e.casas[b].exercitos - e.casas[a].exercitos)[0]
    if (e.aColocar.livre) {
      await toco(melhor)
      await u.certo('um toque põe 1', async () => (await estado()).casas[melhor].exercitos, e.casas[melhor].exercitos + 1)
      await botao('Desfazer').click()
      await u.certo('desfazer tira', async () => (await estado()).casas[melhor].exercitos, e.casas[melhor].exercitos)
    }
    if (await botao('Pôr').count()) await botao('Pôr').click()
    for (const [c, n] of Object.entries(e.aColocar.continentes)) {
      const la = meus.find((id) => porId[id].continente === c)
      for (let i = 0; i < n; i++) await toco(la)
    }
    for (let i = 0; i < 60; i++) {
      const x = await estado()
      if (!x.aColocar.livre) break
      await toco(melhor)
    }
    await u.certo('colocou tudo', async () => {
      const a = (await estado()).aColocar
      return a.livre + [...Object.values(a.continentes), ...Object.values(a.centros)].reduce((s, n) => s + n, 0)
    }, 0)
    await foto(`${e.rodada}-${e.etapa}-colocado`)
    await botao('Ir atacar').or(botao('Passar a vez')).click()
  }

  async function atacar() {
    let e = await estado()
    const cor = eu(e).cor
    if (eu(e).base) {
      const alvo = territorios.filter((t) => e.casas[t.id].dono !== cor && e.casas[t.id].exercitos > 1).sort((a, b) => e.casas[b.id].exercitos - e.casas[a.id].exercitos)[0]
      if (alvo) {
        vistas.add('ar')
        await botao(`Usar aviões (${eu(e).base})`).click()
        await toco(alvo.id)
        await botao('Bombardear').waitFor()
        await foto(`${e.rodada}-ar-mira`)
        await botao('Bombardear').click()
        await pagina.locator('.dados-do-ar').waitFor()
        await foto(`${e.rodada}-ar-resultado`)
        for (let i = 0; i < 60 && (await estado()).bombardeio; i++) {
          await botao('Mais uma').click()
          await pagina.locator('.dados-do-ar').waitFor()
        }
        const x = await estado()
        await u.certo('bombardeio não zera', x.casas[alvo.id].exercitos >= 1 && x.casas[alvo.id].dono !== cor, true)
        if (await botao('Certo').count()) await botao('Certo').click()
        for (const n of ['Voltar para terra', 'Terra']) if (await botao(n).count()) await botao(n).click()
      }
    }
    for (let i = 0; i < 4; i++) {
      e = await estado()
      if (e.fase !== 'atacar') return
      const pares = donos(e, cor)
        .filter((id) => e.casas[id].exercitos > 1)
        .flatMap((de) => porId[de].vizinhos.filter((v) => e.casas[v].dono !== cor).map((para) => ({ de, para, n: e.casas[de].exercitos - e.casas[para].exercitos })))
        .sort((a, b) => b.n - a.n)
      if (!pares.length) break
      const { de, para } = pares[0]
      await botaoMundo()
      if (!i) await u.certo('atacar: nenhuma origem tapada', () => tapadas(donos(e, cor)), '')
      await toco(de)
      await espera(330) // pode aproximar sozinho
      await u.certo(`alvos de ${de} à vista`, () => tapadas([de, ...porId[de].vizinhos.filter((v) => e.casas[v].dono !== cor)]), '')
      if (!i) {
        await foto(`${e.rodada}-origem`)
        const longe = territorios.find((t) => e.casas[t.id].dono !== cor && !porId[de].vizinhos.includes(t.id) && t.id !== de)
        await botaoMundo()
        await toco(longe.id)
        await u.certo('alvo longe mostra o caminho', async () => /não encosta .*(passe|caminho mais curto)/.test(await aviso()), true)
        await foto(`${e.rodada}-por-que-nao`)
        await toco(de)
        await espera(400)
        await toco(de)
        await espera(400)
      }
      await toco(para)
      await botao('Atacar 1 vez').waitFor({ timeout: 1500 }).catch(async (erro) => {
        await foto('falha')
        throw new Error(`${de} (${e.casas[de].exercitos}) → ${para}: ${erro.message}`)
      })
      if (!i) await foto(`${e.rodada}-alvo`)
      await botao('Atacar 1 vez').click()
      await pagina.locator('.dados-do-ataque:not([data-rolando])').waitFor()
      if (!i) await foto(`${e.rodada}-dados`)
      await u.certo('botões do cartão livres', () => pagina.evaluate(() =>
        [...document.querySelectorAll('.cartao button')].filter((b) => {
          const r = b.getBoundingClientRect()
          return [0.12, 0.5, 0.88].some((f) => !b.contains(document.elementFromPoint(r.x + r.width * f, r.y + r.height / 2)))
        }).map((b) => b.innerText).join(', ')), '')
      let x = await estado()
      const perdas = e.casas[de].exercitos - x.casas[de].exercitos + (x.casas[para].dono === cor ? e.casas[para].exercitos - 1 : e.casas[para].exercitos - x.casas[para].exercitos)
      await u.certo('cada par tira 1', perdas, Math.min(3, e.casas[de].exercitos - 1, e.casas[para].exercitos))
      if (x.fase === 'fim') return
      if (await botao('Até o fim').count()) {
        vistas.add('fim')
        await botao('Até o fim').click()
        await pagina.locator('.dados-do-ataque:not([data-rolando])').waitFor()
        x = await estado()
      }
      if (x.conquista) {
        vistas.add('conquista')
        await foto(`${e.rodada}-conquista`)
        await botao('Mover').click()
        await u.certo('entraram', async () => (await estado()).conquista, null)
      }
      if (await botao('Certo').count()) await botao('Certo').click()
      if ((await estado()).fase === 'fim') return
    }
  }
  async function botaoMundo() {
    // Ao mudar de fase o mapa volta sozinho, e o botão pode sumir antes do toque.
    if (await botao('Ver tudo').count()) await botao('Ver tudo').click({ timeout: 600 }).catch(() => {})
    await u.certo('mundo inteiro à vista', () => botao('Ver tudo').count(), 0)
    await espera(330)
  }

  async function remanejar() {
    const e = await estado()
    const cor = eu(e).cor
    const sair = (id) => Math.min(e.casas[id].exercitos - 1, e.casas[id].exercitos - e.casas[id].andaram - e.casas[id].voaram)
    const meus = donos(e, cor)
    const par = meus.filter((id) => sair(id) > 0).flatMap((de) => porId[de].vizinhos.filter((v) => e.casas[v].dono === cor).map((para) => [de, para]))[0]
    if (par) {
      vistas.add('andar')
      await botaoMundo()
      await toco(par[0])
      await espera(330)
      await toco(par[1])
      await foto(`${e.rodada}-remanejar`)
      await botao('Mover').click()
      await u.certo('andou', async () => (await estado()).casas[par[1]].exercitos, e.casas[par[1]].exercitos + sair(par[0]))
    }
    const mao = eu(e).cartas.length
    if (e.conquistou && mao < 5) {
      vistas.add('cartas')
      await botao(/^Pegar \d cartas?$/, false).click()
      await u.certo('pegou cartas', async () => eu(await estado()).cartas.length, Math.min(5, mao + 3))
    } else await botao('Encerrar a vez').click()
  }

  async function cartas() {
    const e = await estado()
    if (!eu(e).cartas.length) return
    await botao(/^Cartas/, false).click()
    await espera(120)
    const terra = pagina.locator('.mao button[data-tipo="territorio"]').first()
    if (await terra.count()) {
      await terra.click()
      const numero = pagina.locator('.mao button[data-tipo="numero"]').first()
      if (await numero.count()) await numero.click()
      await foto(`${e.rodada}-cartas`)
      const meuUso = pagina.locator('.usos button').filter({ hasText: 'É seu' })
      if (await meuUso.count()) {
        vistas.add('carta')
        const soma = (x) => Object.values(x.casas).reduce((s, c) => s + c.exercitos, 0)
        await meuUso.first().click()
        await u.certo('carta virou exército', async () => soma(await estado()) > soma(e), true)
      }
    } else await foto(`${e.rodada}-cartas`)
    if (await botao('Fechar').count()) await botao('Fechar').click()
  }

  let e = await ateMinha()
  for (let i = 0; i < 12 && e.fase !== 'fim' && e.rodada <= rodadas; i++) {
    if (e.fase === 'receber') {
      if (e.etapa === 'normal') await cartas()
      await receber(await estado())
    }
    e = await estado()
    if (minha(e) && e.fase === 'atacar') {
      await atacar()
      e = await estado()
      if (e.fase === 'fim') break
      await botao('Ir remanejar').click()
      await remanejar()
    }
    await u.certo('nada saiu do lugar', u.inteira, 'nada deslocado')
    e = await ateMinha()
  }

  // Com os lugares sorteados, às vezes dá para vencer antes: a janela cobre os botões até escolher "Ver o mapa".
  const venceu = await botao('Ver o mapa').count()
  if (venceu) {
    vistas.add('vitória')
    await botao('Ver o mapa').click()
  }

  // Gavetas
  for (const n of ['Objetivo', 'Diário', 'Partida']) {
    await botao(n).click()
    await espera(120)
    await foto(`gaveta-${n}`)
    await u.certo(`${n} cabe`, () => pagina.locator('.gaveta .rolagem').evaluate((x) => x.scrollWidth <= x.clientWidth), true)
  }
  if (venceu) return u.fechar().then(() => vistas)
  const antes = JSON.stringify(await estado())
  await pagina.reload()
  await botao(/^Continuar a partida/, false).click()
  await pagina.locator('.mapa svg > g').waitFor()
  await u.certo('recarregar continua de onde parou', async () => JSON.stringify(await estado()) === antes, true)
  await u.certo('barra cabe', () => pagina.locator('.barra-do-jogo').evaluate((x) => {
    const r = [...x.children].map((f) => [f.offsetLeft - (getComputedStyle(f).transform === 'none' ? 0 : f.offsetWidth / 2), f.offsetWidth]).sort((a, b) => a[0] - b[0])
    return r[0][0] >= 0 && r.every(([l, w], i) => l + w <= (r[i + 1]?.[0] ?? x.clientWidth))
  }), true)
  await u.fechar()
  return vistas
}

/** Uma partida inteira contra os bots, do sorteio até alguém vencer. Vê os bots jogarem na velocidade normal uma vez. */
async function ateOFim(w, h, semente) {
  const u = await abrir(w, h, { hash: 'jogar/' })
  const { pagina } = u
  const botao = (name, exact = true) => pagina.getByRole('button', { name, exact })
  const estado = () => pagina.evaluate(() => JSON.parse(localStorage.getItem('war2:partida') || 'null')?.estado)
  await pagina.getByText('Regras que mudam conforme a edição').click()
  await pagina.getByLabel('Semente').fill(semente)
  await botao('Começar').click()
  await pagina.locator('.mapa svg > g').waitFor()
  let setas = 0
  let vezes = 0
  let olhou = false
  const acabou = () => pagina.getByRole('dialog', { name: 'Fim da partida' }).count()
  for (let i = 0; i < 400 && !(await acabou()); i++) {
    const e = await estado()
    if (!e) continue
    if (!e.jogadores[e.vez].humano) {
      if (!olhou && e.etapa === 'volta2') {
        olhou = true
        for (let k = 0; k < 50 && !setas; k++) {
          await espera(200)
          setas = await pagina.locator('.seta').count()
          if (setas) await u.foto(`jogo-${w}x${h}-bot-atacando`)
        }
      }
      await botao('Pular').or(botao('Ir ao fim')).click({ timeout: 800 }).catch(() => {})
      continue
    }
    vezes++
    const cor = e.jogadores[e.vez].cor
    const frente = territorios
      .filter((t) => e.casas[t.id].dono === cor && t.vizinhos.some((v) => e.casas[v].dono !== cor))
      .sort((a, b) => e.casas[b.id].exercitos - e.casas[a.id].exercitos)
    if (e.fase === 'receber') {
      if (await botao('Pôr').count()) await botao('Pôr').click()
      for (const [c, n] of Object.entries(e.aColocar.continentes)) for (let k = 0; k < n; k++) await tocarNo(u, territorios.find((t) => t.continente === c && e.casas[t.id].dono === cor).id, true)
      for (let k = 0; k < e.aColocar.livre; k++) await tocarNo(u, frente[0].id, true)
      await botao('Ir atacar').or(botao('Passar a vez')).click()
    } else if (e.fase === 'atacar') {
      const de = frente[0]
      const para = de?.vizinhos.filter((v) => e.casas[v].dono !== cor).sort((a, b) => e.casas[a].exercitos - e.casas[b].exercitos)[0]
      if (de && e.casas[de.id].exercitos > e.casas[para].exercitos + 1) {
        await tocarNo(u, de.id, true)
        await espera(350)
        await tocarNo(u, para, true)
        await botao('Até o fim').click()
        await pagina.locator('.dados-do-ataque:not([data-rolando])').waitFor()
        if (await botao('Mover').count()) await botao('Mover').click()
      }
      if (await botao('Ir remanejar').count()) await botao('Ir remanejar').click()
    } else await botao(/^(Pegar|Encerrar a vez)/, false).click()
  }
  await u.certo(`partida acabou (${vezes} passos meus)`, acabou, 1)
  await u.certo('a jogada do bot aparece com seta', setas > 0, true)
  await u.foto(`jogo-${w}x${h}-fim-de-partida`)
  await u.fechar()
  return new Set(['partida inteira'])
}

/** O professor: cartão da primeira vez, página do guia por cima, linha do diário, lista do que já aconteceu. */
async function professor(w, h) {
  const u = await abrir(w, h, { hash: 'jogar/', professor: true })
  const { pagina } = u
  const botao = (name, exact = true) => pagina.getByRole('button', { name, exact })
  const foto = (n) => u.foto(`jogo-${w}x${h}-professor-${n}`)
  const estado = () => pagina.evaluate(() => JSON.parse(localStorage.getItem('war2:partida') || 'null')?.estado)
  const aula = pagina.getByRole('dialog', { name: 'Primeira vez' })
  await pagina.getByText('Regras que mudam conforme a edição').click()
  await pagina.getByLabel('Semente').fill('7')
  await botao('Começar').click()
  await pagina.locator('.mapa svg > g').waitFor()
  for (let i = 0; i < 30 && !(await aula.count()); i++) {
    await botao('Pular').click({ timeout: 500 }).catch(() => {})
    await espera(60)
  }
  await u.certo('primeira vez aparece', () => aula.count(), 1)
  await foto('1a-vez')
  await espera(400)
  await botao('Ver no guia').click()
  await u.certo('abre a página certa', () => pagina.locator('[data-slide]').getAttribute('data-slide'), 'rodada1')
  await espera(200)
  await foto('guia')
  await botao('Voltar ao jogo').click()
  let paginas = 1
  while (await botao('Próxima').count()) {
    await botao('Próxima').click()
    paginas++
  }
  await u.certo(`uma página por novidade (${paginas})`, paginas >= 3, true)
  await botao('Entendi').click()
  await u.certo('fecha', () => aula.count(), 0)
  // Diário explica
  await botao('Diário').click()
  await pagina.locator('.diario button').filter({ hasText: '÷ 2' }).first().click()
  await u.certo('linha explica a regra', () => pagina.locator('.diario .explicacao').innerText().then((t) => /divida por 2/.test(t)), true)
  await foto('diario')
  await pagina.locator('.diario .explicacao button').click()
  await u.certo('linha abre o guia', () => pagina.locator('[data-slide]').getAttribute('data-slide'), 'ex-terr')
  await botao('Voltar ao jogo').click()
  // Mecânicas vistas
  await botao('Partida').click()
  await botao(/^Mecânicas vistas/, false).click()
  await u.certo('lista marca as vistas', () => pagina.locator('.vistas [data-ok="true"]').count(), paginas)
  await foto('vistas')
  await botao('Fechar').click()
  // Limites explicam: dados demais
  const e = await estado()
  const eu = e.jogadores.find((j) => j.humano).cor
  await pagina.evaluate((eu) => {
    const p = JSON.parse(localStorage.getItem('war2:partida'))
    Object.assign(p.estado, { fase: 'atacar', etapa: 'normal', aColocar: { livre: 0, continentes: {}, centros: {} } })
    p.estado.casas.argentina = { dono: eu, exercitos: 3, andaram: 0, voaram: 0 }
    p.estado.casas.brasil = { dono: p.estado.jogadores.find((j) => !j.humano).cor, exercitos: 2, andaram: 0, voaram: 0 }
    localStorage.setItem('war2:partida', JSON.stringify(p))
  }, eu)
  await pagina.reload()
  await botao(/^Continuar a partida/, false).click()
  await pagina.locator('.mapa svg > g').waitFor()
  await espera(200)
  await tocarNo(u, 'argentina', true)
  await espera(400)
  await tocarNo(u, 'brasil', true)
  await pagina.locator('.quantos-dados button').nth(2).click({ force: true })
  await u.certo('3º dado explica', () => pagina.locator('.por-que-nao').innerText().then((t) => /pode atacar com até 2/.test(t)), true)
  await botao('Atacar 1 vez').click()
  await u.certo('primeiro ataque ensina os dados', () => aula.innerText().then((t) => /Como ler os dados/i.test(t)), true)
  await foto('dados')
  await u.fechar()
  return new Set(['professor'])
}

/** Os 8 cenários do laboratório, do jeito que a tarefa manda. */
async function laboratorio(w, h, quais) {
  const u = await abrir(w, h, { hash: 'jogar/' })
  const { pagina } = u
  const botao = (name, exact = true) => pagina.getByRole('button', { name, exact })
  const foto = (n) => u.foto(`jogo-${w}x${h}-lab-${n}`)
  const toco = async (id) => {
    await tocarNo(u, id, true)
    await espera(380)
  }
  const tarefa = pagina.getByRole('dialog', { name: 'Tarefa' })
  const dado = () => pagina.locator('.dados-do-ataque:not([data-rolando])').waitFor()
  const atacar = async (de, para, como) => {
    if (await botao('Ver tudo').count()) await botao('Ver tudo').click({ timeout: 600 }).catch(() => {})
    await espera(330)
    await toco(de)
    await toco(para)
    await botao(como).click()
    await dado()
    if (await botao('Mover').count()) await botao('Mover').click()
    if (await botao('Certo').count()) await botao('Certo').click()
  }
  const acabarVez = async () => {
    if (await botao('Ir remanejar').count()) await botao('Ir remanejar').click()
    await botao(/^(Pegar \d|Encerrar a vez)/, false).click()
  }
  const usar = async (cartas, uso) => {
    await botao(/^Cartas/, false).click()
    for (const c of cartas) await pagina.locator('.mao button').filter({ hasText: c }).first().click()
    await pagina.locator('.usos button').filter({ hasText: uso }).first().click()
  }
  const fechar = async () => (await botao('Fechar').count()) && botao('Fechar').click()
  const bombas = async () => {
    for (let i = 0; i < 40; i++) {
      await espera(120)
      await pagina.locator('.dados-do-ar').first().waitFor()
      if (!(await botao('Mais uma').count())) break
      await botao('Mais uma').click()
    }
  }
  const FAZER = [
    ['Primeira vez do Azul', async () => {
      for (let i = 0; i < 3; i++) await tocarNo(u, 'peru', true)
      await foto('passo')
      await botao('Pôr').click()
      await botao('Passar a vez').click()
    }],
    ['Quase maioria', async () => {
      await atacar('brasil', 'venezuela', 'Até o fim')
      await acabarVez()
      await botao('Pular').click()
    }],
    ['Pilha na China', async () => {
      await atacar('india', 'china', 'Até o fim')
      await foto('china-terra')
      while ((await botao('Desfazer').getAttribute('aria-disabled')) !== 'true') await botao('Desfazer').click()
      await botao('Usar aviões (4)').click()
      await toco('china')
      await botao('Bombardear').click()
      await bombas()
      await foto('china-ar')
      for (const n of ['Certo', 'Voltar para terra', 'Terra']) if (await botao(n).count()) await botao(n).click()
      await atacar('india', 'china', 'Até o fim')
    }],
    ['Mão cheia', async () => {
      await usar(['Brasil'], 'É seu')
      await fechar()
      await usar(['China', '+3'], 'contra a China')
      await bombas()
      if (await botao('Certo').count()) await botao('Certo').click()
      await usar(['África do Sul', 'Japão'], 'África do Sul → Japão')
      await botao('Transportar').click()
    }],
    ['Ponte aérea', async () => {
      await toco('brasil')
      await toco('africadosul')
      await botao('Voar').click()
      await espera(330)
      await toco('africadosul')
      await toco('congo')
      await pagina.getByLabel(/^Mais: /).click({ force: true })
      await foto('voou-nao-anda')
    }],
    ['Mediterrâneo', async () => {
      await toco('polonia')
      await toco('argelia')
      await foto('mediterraneo')
      await toco('polonia')
      await atacar('franca', 'egito', 'Atacar 1 vez')
      await atacar('polonia', 'egito', 'Atacar 1 vez')
    }],
    ['Último exército', async () => {
      await atacar('africadosul', 'madagascar', 'Até o fim')
      await botao(/^Cartas/, false).click()
      await pagina.locator('.mao button').first().click()
      await botao('Descartar esta carta').click()
      await fechar()
      await acabarVez()
    }],
    ['A cor do meu objetivo caiu', async () => {
      await acabarVez()
      await espera(900)
      await foto('bot-eliminando')
      await botao('Pular').click()
    }],
  ]
  await botao('Laboratório').click()
  await foto('lista')
  for (const i of quais) {
    const [nome, fazer] = FAZER[i]
    await pagina.locator('.cenarios button').nth(i).click()
    await u.certo('abre com a tarefa', () => tarefa.locator('h2').innerText().then((t) => t.toLowerCase()), nome.toLowerCase())
    if (i === quais[0]) await foto('tarefa')
    await espera(400)
    await botao('Começar').last().click()
    for (let vez = 0; vez < 4; vez++) {
      try {
        await fazer()
        await tarefa.waitFor({ timeout: 2500 })
        break
      } catch (erro) {
        if (vez === 3) {
          await foto('falha-' + i)
          throw new Error(`${nome}: ${erro.message.split('\n')[0]}`)
        }
        // Dado ruim: uma pessoa também recomeçaria.
        await fechar()
        await botao('Recomeçar').click()
        await espera(300)
      }
    }
    await u.certo(`${nome}: conseguiu`, () => tarefa.locator('h2').innerText().then((t) => /conseguiu/i.test(t)), true)
    if (i === quais[0]) await foto('conseguiu')
    await espera(400)
    await botao('Ver todos os cenários').click()
    await u.certo(`${nome}: marcado na lista`, () => pagina.locator('.cenarios b').nth(i).innerText(), '✓')
  }
  await u.certo('laboratório não mexe na partida guardada', () => pagina.evaluate(() => localStorage.getItem('war2:partida')), null)
  await u.fechar()
  return new Set(['laboratório'])
}

/** Caminhos que uma partida comum quase não visita. O estado guardado é mexido para chegar lá logo. */
async function cantos(w, h) {
  const u = await abrir(w, h, { hash: 'jogar/' })
  const { pagina } = u
  const botao = (name, exact = true) => pagina.getByRole('button', { name, exact })
  const estado = () => pagina.evaluate(() => JSON.parse(localStorage.getItem('war2:partida') || 'null')?.estado)
  const foto = (n) => u.foto(`jogo-${w}x${h}-${n}`)
  const mexer = async (f, arg) => {
    await pagina.evaluate(([corpo, arg]) => {
      const p = JSON.parse(localStorage.getItem('war2:partida'))
      new Function('e', 'arg', `(${corpo})(e, arg)`)(p.estado, arg)
      localStorage.setItem('war2:partida', JSON.stringify(p))
    }, [f.toString(), arg])
    await pagina.reload()
    await botao(/^Continuar a partida/, false).click()
    await pagina.locator('.mapa svg > g').waitFor()
    await espera(150)
  }
  const pular = async () => {
    for (let i = 0; i < 30; i++) {
      const e = await estado()
      if (e.jogadores[e.vez].humano) return e
      await botao('Pular').click({ timeout: 800 }).catch(() => {})
      await espera(40)
    }
    throw new Error('a vez não voltou')
  }

  // Cada um escolhe o seu território
  await pagina.getByText('Regras que mudam conforme a edição').click()
  await pagina.getByLabel('Territórios sem Centro').selectOption({ label: 'Cada um escolhe' })
  await pagina.getByLabel('Semente').fill('5')
  await botao('Começar').click()
  await pagina.locator('.mapa svg > g').waitFor()
  let e = await pular()
  await u.certo('começa escolhendo', ['ocupar', 'distribuir'].includes(e.fase), true)
  await foto('cantos-escolher')
  for (let i = 0; i < 25; i++) {
    e = await pular()
    if (e.etapa !== 'preparacao') break
    const vagos = territorios.filter((t) => !e.casas[t.id].dono)
    if (e.fase === 'ocupar') await tocarNo(u, vagos[0].id, true)
    else {
      const centro = vagos.find((t) => t.centro)
      if (centro) await tocarNo(u, centro.id, true)
      else {
        await tocarNo(u, vagos[0].id, true)
        await tocarNo(u, vagos.find((t) => t.continente !== vagos[0].continente).id, true)
      }
    }
    await espera(30)
  }
  e = await pular()
  await u.certo('todos ocupados', territorios.every((t) => e.casas[t.id].dono), true)
  await u.certo('recebendo', e.fase, 'receber')

  // Segurar o dedo repete
  const eu = e.jogadores.find((j) => j.humano).cor
  const meu = territorios.find((t) => e.casas[t.id].dono === eu)
  const p = await pagina.evaluate(([x, y]) => {
    const r = new DOMPoint(x, y).matrixTransform(document.querySelector('.mapa svg > g').getScreenCTM())
    return [r.x, r.y]
  }, meu.ficha)
  await mexer((e) => (e.aColocar = { livre: 12, continentes: {}, centros: {} }))
  await pagina.mouse.move(...p)
  await pagina.mouse.down()
  await espera(1000)
  await pagina.mouse.up()
  const n = (await estado()).casas[meu.id].exercitos - e.casas[meu.id].exercitos
  await u.certo(`segurar repete (${n})`, n >= 3, true)

  // Transporte por carta
  const [c1, c2] = cartasDeTerritorio
  await mexer((e, { c1, c2, eu }) => {
    e.etapa = 'normal'
    e.fase = 'atacar'
    e.aColocar = { livre: 0, continentes: {}, centros: {} }
    const j = e.jogadores.find((x) => x.humano)
    const de = [c1, c2].map((c) => c.id)
    e.monte = e.monte.filter((c) => !de.includes(c))
    j.cartas = de
    for (const c of [c1, c2]) e.casas[c.territorios[0]] = { dono: eu, exercitos: 5, andaram: 0, voaram: 0 }
  }, { c1, c2, eu })
  await botao(/^Cartas/, false).click()
  await pagina.locator('.mao button').nth(0).click()
  await pagina.locator('.mao button').nth(1).click()
  await foto('cantos-transporte')
  await pagina.locator('.usos button').filter({ hasText: `${porId[c1.territorios[0]].nome} → ${porId[c2.territorios[0]].nome}` }).click()
  await botao('Transportar').click()
  await u.certo('transportou', async () => (await estado()).casas[c2.territorios[0]].exercitos, 9)

  // Encerrar sem pegar as cartas
  await mexer((e) => {
    e.fase = 'deslocar'
    e.conquistou = true
  })
  await botao('Encerrar sem pegar cartas').click()
  await foto('cantos-sem-cartas')
  await botao('Encerrar sem').click()
  await u.certo('passou a vez sem cartas', async () => (await estado()).jogadores.find((j) => j.humano).cartas.length, 0)

  // Vencer
  await mexer((e, eu) => {
    e.vez = e.jogadores.findIndex((j) => j.humano)
    e.fase = 'atacar'
    e.conquistou = false
    for (const id in e.casas) if (id !== 'brasil') e.casas[id] = { dono: eu, exercitos: 9, andaram: 0, voaram: 0 }
    e.casas.brasil = { dono: e.jogadores.find((j) => !j.humano).cor, exercitos: 1, andaram: 0, voaram: 0 }
    for (const j of e.jogadores) j.vivo = j.cor === eu || j.cor === e.casas.brasil.dono
  }, eu)
  await tocarNo(u, 'argentina', true)
  await espera(400)
  await tocarNo(u, 'brasil', true)
  await botao('Até o fim').click()
  await pagina.getByRole('dialog').waitFor().catch(async () => {
    if (await botao('Mover').count()) await botao('Mover').click()
    if (await botao('Ir remanejar').count()) await botao('Ir remanejar').click()
    await pagina.getByRole('dialog').waitFor()
  })
  await foto('cantos-fim')
  await u.certo('venceu', () => pagina.getByRole('dialog').innerText().then((t) => /você venceu!/i.test(t)), true)
  await botao('Ver o mapa').click()
  await botao('Objetivo').click()
  await u.certo('depois do fim dá para olhar tudo', () => pagina.locator('.gaveta').count(), 1)
  await botao('Fechar').click()
  await botao('Nova partida').click()
  await u.certo('volta para a configuração, sem partida velha', async () => (await botao('Começar').count()) + (await botao(/^Continuar/, false).count()), 1)
  await u.fechar()
  return new Set()
}
const cartasDeTerritorio = (() => {
  const l = dados('cartas')
  const todas = (Array.isArray(l) ? l : Object.values(l).flat()).filter((c) => c.territorios)
  return [todas[0], todas.find((c) => c.territorios.every((t) => !todas[0].territorios.includes(t)))]
})()

const todas = new Set()
const juntar = (f) => () => f().then((v) => v.forEach((x) => todas.add(x)))
const cenas = [
  juntar(() => partida(844, 390, true)),
  juntar(() => partida(740, 360, true, { semente: '21', jogadores: 6 })),
  juntar(() => partida(390, 844, true, { semente: '3', rodadas: 2 })),
  juntar(() => cantos(844, 390)),
  juntar(() => partida(1366, 768, false, { semente: '11', rodadas: 2 })),
  juntar(() => ateOFim(844, 390, '4')),
  juntar(() => professor(740, 360)),
  juntar(() => professor(390, 844)),
  juntar(() => laboratorio(740, 360, [0, 1, 2, 3])),
  juntar(() => laboratorio(844, 390, [4, 5, 6, 7])),
]
// Um número depois do endereço roda só aquela partida. Todas juntas passam de um minuto: rode em grupos.
const so = process.argv[3]
process.on('exit', () => todas.size && console.log('Passou por:', [...todas].join(', ')))
await rodar(4210, so ? [cenas[+so]] : cenas)
