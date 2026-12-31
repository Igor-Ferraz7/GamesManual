import { DADO_BOMBA, rolarTerra, type Sorteador } from '../../comum/regras'
import { territorio } from '../../comum/tabuleiro'
import { atual, casa, comecarOcupacao, dele, embaralhar, jogador, MAO, objetivoPorId, podemSair, sortear, TRES_CENTROS } from './estado'
import { porQueNao, valorDasCartas } from './porQueNao'
import type { Acao, Estado, Evento } from './tipos'
import { comecarPartida, conferirVitoria, passarVez, todosOcupados } from './vez'

/** Devolve um estado novo e o que aconteceu. Nunca altera o recebido. */
export function aplicar(estado: Estado, a: Acao, sorteador?: Sorteador): { estado: Estado; eventos: Evento[] } {
  const erro = porQueNao(estado, a)
  if (erro) throw new Error(`${erro.codigo}: ${erro.texto}`)
  const e = structuredClone(estado)
  const s = sorteador ?? (() => sortear(e))
  const eventos: Evento[] = []
  fazer(e, a, s, eventos)
  conferirVitoria(e, eventos)
  return { estado: e, eventos }
}

function fazer(e: Estado, a: Acao, s: Sorteador, eventos: Evento[]) {
  const j = atual(e)
  const { cor } = j
  switch (a.tipo) {
    // Preparação
    case 'escolherCentro':
    case 'escolherPar': {
      const ids = a.tipo === 'escolherCentro' ? [a.territorio] : a.territorios
      const exercitos = a.tipo === 'escolherCentro' ? 2 : 1
      for (const id of ids) Object.assign(casa(e, id), { dono: cor, exercitos })
      if (a.tipo === 'escolherPar') e.escolheramPar++
      eventos.push({ tipo: 'ocupou', cor, territorios: [...ids], exercitos })
      e.vez = (e.vez + 1) % e.jogadores.length
      // Os Centros são 12: 10 já tinham dono e 2 jogadores ficam com os que sobraram.
      const escolheram = e.escolheramPar + Object.keys(e.casas).filter((id) => territorio(id).centro && e.casas[id].dono).length - 10
      if (escolheram === e.jogadores.length) comecarOcupacao(e, s, eventos)
      return
    }
    case 'ocupar':
      Object.assign(casa(e, a.territorio), { dono: cor, exercitos: 1 })
      eventos.push({ tipo: 'ocupou', cor, territorios: [a.territorio], exercitos: 1 })
      e.vez = (e.vez + 1) % e.jogadores.length
      if (todosOcupados(e)) comecarPartida(e, eventos)
      return

    // Receber: gasta primeiro o que só entra aqui (EX-3, EX-2) e por último o livre.
    case 'colocar': {
      let falta = a.quantidade
      const gastar = (r: Record<string, number>, chave: string) => {
        const usa = Math.min(falta, r[chave] ?? 0)
        if (!usa) return
        r[chave] -= usa
        falta -= usa
      }
      gastar(e.aColocar.centros, a.territorio)
      gastar(e.aColocar.continentes, territorio(a.territorio).continente)
      e.aColocar.livre -= falta
      casa(e, a.territorio).exercitos += a.quantidade
      eventos.push({ tipo: 'colocou', cor, territorio: a.territorio, quantidade: a.quantidade })
      return
    }

    // Terra
    case 'atacar': {
      const de = casa(e, a.de)
      const para = casa(e, a.para)
      const contra = para.dono!
      const dados = rolarTerra(a.dados + 1, para.exercitos, s)
      de.exercitos -= dados.ataquePerde
      para.exercitos -= dados.defesaPerde
      eventos.push({ tipo: 'atacou', cor, contra, de: a.de, para: a.para, dados })
      if (para.exercitos) return
      // TE-6: um entra na hora. Se puderem entrar mais, a pessoa escolhe.
      const max = Math.min(a.dados, de.exercitos - 1)
      const parado = !e.opcoes.conquistadorPodeDeslocar
      de.exercitos--
      Object.assign(para, { dono: cor, exercitos: 1, andaram: parado ? 1 : 0, voaram: 0 })
      e.conquistou = true
      eventos.push({ tipo: 'conquistou', cor, contra, de: a.de, para: a.para })
      if (max > 1) e.conquista = { de: a.de, para: a.para, max }
      else eventos.push({ tipo: 'entraram', cor, de: a.de, para: a.para, quantidade: 1 })
      perdeuTerritorio(e, contra, cor, s, eventos)
      return
    }
    case 'moverConquista': {
      const c = e.conquista!
      casa(e, c.de).exercitos -= a.quantidade - 1
      casa(e, c.para).exercitos += a.quantidade - 1
      if (!e.opcoes.conquistadorPodeDeslocar) casa(e, c.para).andaram += a.quantidade - 1
      e.conquista = null
      eventos.push({ tipo: 'entraram', cor, de: c.de, para: c.para, quantidade: a.quantidade })
      return
    }
    case 'herdar': {
      const h = e.heranca!
      e.heranca = null
      j.cartas.push(...a.cartas)
      descartar(e, h.cartas.filter((c) => !a.cartas.includes(c)), s, eventos)
      return
    }

    // Ar
    case 'bombardear':
      j.base -= a.avioes
      e.bombardeio = { alvo: a.alvo, avioes: a.avioes, origem: 'base', rodadas: 0 }
      return rodadaAerea(e, s, eventos)
    case 'cartaAviao': {
      const total = valorDasCartas(a.numericas)
      gastarCartas(e, [a.carta, ...a.numericas], s, eventos, () =>
        eventos.push({ tipo: 'usouCarta', cor, carta: a.carta, territorio: a.territorio, numericas: a.numericas, como: 'aviao', total }),
      )
      e.bombardeio = { alvo: a.territorio, avioes: total, origem: 'caixa', rodadas: 0 }
      return rodadaAerea(e, s, eventos)
    }
    case 'continuarBombardeio':
      return rodadaAerea(e, s, eventos)
    case 'pararBombardeio':
      return acabarBombardeio(e, eventos)

    // Deslocar
    case 'deslocar':
    case 'voar': {
      casa(e, a.de).exercitos -= a.quantidade
      const para = casa(e, a.para)
      para.exercitos += a.quantidade
      if (a.tipo === 'voar') para.voaram += a.quantidade
      else para.andaram += a.quantidade
      eventos.push({ tipo: a.tipo === 'voar' ? 'voou' : 'deslocou', cor, de: a.de, para: a.para, quantidade: a.quantidade })
      return
    }

    // Cartas
    case 'cartaExercito': {
      const total = valorDasCartas(a.numericas)
      casa(e, a.territorio).exercitos += total
      gastarCartas(e, [a.carta, ...a.numericas], s, eventos, () =>
        eventos.push({ tipo: 'usouCarta', cor, carta: a.carta, territorio: a.territorio, numericas: a.numericas, como: 'exercito', total }),
      )
      return
    }
    case 'transportar': {
      const de = casa(e, a.de)
      const para = casa(e, a.para)
      // Vão primeiro os que ainda não se moveram. Quem já tinha andado continua sem poder andar de novo.
      const parados = Math.max(0, podemSair(e, a.de))
      const andou = Math.min(de.andaram, Math.max(0, a.quantidade - parados))
      const voou = Math.max(0, a.quantidade - parados - andou)
      de.andaram -= andou
      de.voaram -= voou
      para.andaram += andou
      para.voaram += voou
      if (e.opcoes.transportePorCartaContaComoMovimento) para.voaram += a.quantidade
      de.exercitos -= a.quantidade
      para.exercitos += a.quantidade
      gastarCartas(e, a.cartas, s, eventos, () =>
        eventos.push({ tipo: 'transportou', cor, de: a.de, para: a.para, quantidade: a.quantidade, cartas: a.cartas }),
      )
      return
    }
    case 'descartar':
      gastarCartas(e, [a.carta], s, eventos, () => eventos.push({ tipo: 'descartou', cor, carta: a.carta }))
      return

    // Fim de fase e de vez
    case 'encerrarFase':
      if (e.fase === 'receber' && e.etapa === 'volta1') return passarVez(e, eventos)
      e.fase = e.fase === 'receber' ? 'atacar' : 'deslocar'
      eventos.push({ tipo: 'fase', cor, fase: e.fase })
      return
    case 'pegarCartas':
      pegar(e, s, eventos)
      return passarVez(e, eventos)
    case 'encerrarVez':
      if (e.conquistou && j.cartas.length < MAO) {
        // CA-10: regra da casa. Sem ela, o jogo lembra pela pessoa.
        if (e.opcoes.esqueceuPerdeu) eventos.push({ tipo: 'esqueceuCartas', cor })
        else pegar(e, s, eventos)
      }
      return passarVez(e, eventos)
  }
}

/** AR-3: antiaérea primeiro, bombas depois, 1 dado de cada lado. */
function rodadaAerea(e: Estado, s: Sorteador, eventos: Evento[]) {
  const b = e.bombardeio!
  const alvo = casa(e, b.alvo)
  const face = () => Math.floor(s() * 6)
  const antiaereo = e.opcoes.dadoAntiaereo[face()]
  const abatidos = Math.min(antiaereo, b.avioes)
  b.avioes -= abatidos
  const bombas = b.avioes ? DADO_BOMBA[face()] : null
  const destruidos = Math.min(bombas ?? 0, alvo.exercitos - 1) // AR-5
  alvo.exercitos -= destruidos
  b.rodadas++
  eventos.push({
    tipo: 'bombardeou',
    cor: atual(e).cor,
    contra: alvo.dono!,
    alvo: b.alvo,
    rodada: b.rodadas,
    antiaereo,
    abatidos,
    bombas,
    destruidos,
    avioes: b.avioes,
    defesa: alvo.exercitos,
  })
  if (!b.avioes || alvo.exercitos === 1) acabarBombardeio(e, eventos) // AR-8
}

function acabarBombardeio(e: Estado, eventos: Evento[]) {
  const { alvo, avioes } = e.bombardeio!
  const para = e.opcoes.avioesVoltamPara // AR-9
  if (para === 'base') atual(e).base += avioes
  e.bombardeio = null
  eventos.push({ tipo: 'bombardeioAcabou', cor: atual(e).cor, alvo, sobraram: avioes, para })
}

/** EL-1, OB-2 e OB-4: o que muda para quem perdeu um território. */
function perdeuTerritorio(e: Estado, quem: string, autor: string, s: Sorteador, eventos: Evento[]) {
  const vitima = jogador(e, quem)
  const restam = dele(e, quem).length
  if (restam === 1 && e.opcoes.umTerritorioMudaObjetivo && vitima.objetivo !== TRES_CENTROS.id) {
    vitima.objetivo = TRES_CENTROS.id
    eventos.push({ tipo: 'objetivoMudou', cor: quem, motivo: 'umTerritorio' })
  }
  if (restam) return
  const herda = vitima.cartas
  Object.assign(vitima, { vivo: false, eliminadoPor: autor, cartas: [], base: 0 })
  eventos.push({ tipo: 'eliminou', cor: autor, quem, cartas: herda.length })
  for (const j of e.jogadores) {
    const o = objetivoPorId(j.objetivo)
    if (j.vivo && j.cor !== autor && o.tipo === 'destruir' && o.cor === quem) eventos.push({ tipo: 'objetivoMudou', cor: j.cor, motivo: 'eliminada' })
  }
  const mao = atual(e).cartas
  const cabem = MAO - mao.length
  if (herda.length <= cabem) mao.push(...herda)
  else if (cabem && e.opcoes.excessoNaEliminacao === 'escolha') e.heranca = { cartas: herda, quantas: cabem }
  else {
    const sorteadas = embaralhar(herda, s)
    mao.push(...sorteadas.slice(0, cabem))
    descartar(e, sorteadas.slice(cabem), s, eventos)
  }
}

// Baralho
function gastarCartas(e: Estado, ids: string[], s: Sorteador, eventos: Evento[], contar: () => void) {
  const j = atual(e)
  j.cartas = j.cartas.filter((c) => !ids.includes(c))
  contar()
  descartar(e, ids, s, eventos)
}

/** CA-9 */
function descartar(e: Estado, ids: string[], s: Sorteador, eventos: Evento[]) {
  e.descarte.push(...ids)
  if (e.descarte.length >= 10) reembaralhar(e, s, eventos)
}

function reembaralhar(e: Estado, s: Sorteador, eventos: Evento[]) {
  e.monte = embaralhar([...e.monte, ...e.descarte], s)
  e.descarte = []
  eventos.push({ tipo: 'embaralhou' })
}

/** CA-1 e CA-2: 3 cartas, com teto de 5 na mão. */
function pegar(e: Estado, s: Sorteador, eventos: Evento[]) {
  const j = atual(e)
  const novas: string[] = []
  while (novas.length < 3 && j.cartas.length < MAO) {
    if (!e.monte.length && e.descarte.length) reembaralhar(e, s, eventos)
    const c = e.monte.pop()
    if (!c) break
    novas.push(c)
    j.cartas.push(c)
  }
  eventos.push({ tipo: 'pegouCartas', cor: j.cor, quantas: novas.length, cartas: novas })
}

