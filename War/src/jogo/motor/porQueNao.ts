// O coração do jogo: diz se uma ação vale e, se não vale, qual regra impede e o caminho certo.
import { avioes, de, em, exercitos, o as artigo, O_, ouPor, para } from '../../comum/artigos'
import { carta } from '../../comum/cartas'
import { caminho, continente, entre, fronteira, nome, territorio } from '../../comum/tabuleiro'
import { atual, cabemEm, caixa, casa, faltaColocar, MAO, meu, nomeDaCor, podemSair } from './estado'
import type { Acao, Estado, Nao } from './tipos'

const nao = (codigo: string, texto: string): Nao => ({ codigo, texto })
const inteiro = (n: number) => Number.isInteger(n) && n > 0

/** "Para chegar lá por terra, passe pela França." */
export function rota(a: string, b: string) {
  const meio = entre(a, b)
  const passos = caminho(a, b).slice(1, -1)
  return meio.length ? `passe ${ouPor(meio)}` : `o caminho mais curto é ${passos.map(nome).join(', ')}`
}

export function porQueNao(e: Estado, a: Acao): Nao | null {
  if (e.fase === 'fim') return nao('OB-3', 'A partida acabou.')
  // Coisas abertas que precisam terminar antes.
  if (e.conquista && a.tipo !== 'moverConquista')
    return nao('TE-6', `Primeiro diga quantos exércitos entram ${em(e.conquista.para)}.`)
  if (!e.conquista && e.heranca && a.tipo !== 'herdar')
    return nao('EL-1', `Primeiro escolha ${e.heranca.quantas} das cartas de quem você eliminou.`)
  if (e.bombardeio && a.tipo !== 'continuarBombardeio' && a.tipo !== 'pararBombardeio')
    return nao('AR-3', `O bombardeio ${de(e.bombardeio.alvo)} ainda não terminou.`)
  if (e.etapa === 'preparacao') return naPreparacao(e, a)

  switch (a.tipo) {
    case 'escolherCentro':
    case 'escolherPar':
    case 'ocupar':
      return nao('PR-5', 'Os territórios já foram todos ocupados.')
    case 'colocar':
      return colocar(e, a.territorio, a.quantidade)
    case 'atacar':
      return faseDeAtaque(e) ?? atacar(e, a.de, a.para, a.dados)
    case 'moverConquista':
      if (!e.conquista) return nao('TE-6', 'Isso só vale logo depois de conquistar um território.')
      return inteiro(a.quantidade) && a.quantidade <= e.conquista.max
        ? null
        : nao('TE-6', `Entram de 1 a ${e.conquista.max}: só os que lutaram na última jogada, deixando 1 na origem.`)
    case 'herdar': {
      const h = e.heranca
      if (!h) return nao('EL-1', 'Só quem elimina um jogador fica com as cartas dele.')
      return a.cartas.length === h.quantas && new Set(a.cartas).size === h.quantas && a.cartas.every((c) => h.cartas.includes(c))
        ? null
        : nao('EL-1', `Escolha ${h.quantas}: o máximo é ${MAO} cartas na mão.`)
    }
    case 'bombardear':
      return faseDeAtaque(e) ?? bombardear(e, a.alvo, a.avioes)
    case 'continuarBombardeio':
      return e.bombardeio ? null : nao('AR-3', 'Não há bombardeio em andamento.')
    case 'pararBombardeio':
      if (!e.bombardeio) return nao('AR-3', 'Não há bombardeio em andamento.')
      return e.opcoes.podePararBombardeio
        ? null
        : nao('AR-8', 'Nesta partida, o bombardeio só acaba quando caem todos os aviões ou resta 1 exército.')
    case 'deslocar':
    case 'voar':
      return faseDeDeslocar(e) ?? mover(e, a.tipo, a.de, a.para, a.quantidade)
    case 'cartaExercito':
      return (
        cartaDeTerritorio(e, a.carta, a.territorio, a.numericas) ??
        (meu(e, a.territorio)
          ? null
          : nao('CA-4', `${O_(a.territorio)} não é seu. Contra um território inimigo, a carta vira avião.`))
      )
    case 'cartaAviao': {
      const errado = cartaDeTerritorio(e, a.carta, a.territorio, a.numericas)
      if (errado) return errado
      if (meu(e, a.territorio)) return nao('CA-5', `${O_(a.territorio)} já é seu. Em território seu, a carta vira exército.`)
      const total = valorDasCartas(a.numericas)
      const tem = caixa(e, atual(e).cor)
      if (total > tem)
        return nao(
          'CA-5',
          `Seriam ${avioes(total)}, mas a sua caixa tem ${tem}. ${tem ? 'Junte menos números.' : 'Os seus 10 já estão na base.'}`,
        )
      return alvoAereo(e, a.territorio)
    }
    case 'transportar':
      return transportar(e, a.cartas, a.de, a.para, a.quantidade)
    case 'descartar':
      return naMao(e, a.carta)
    case 'encerrarFase': {
      if (e.fase === 'receber') {
        const falta = faltaColocar(e)
        return falta ? nao('EX-1', `Você ainda tem ${exercitos(falta)} para colocar.`) : null
      }
      return e.fase === 'atacar' ? null : nao('VZ-3', 'Esta é a última fase. Pegue as cartas ou encerre a vez.')
    }
    case 'pegarCartas':
      if (e.fase === 'receber') return nao('VZ-3', 'As cartas são a última coisa da vez.')
      if (!e.conquistou) return nao('CA-1', 'Só pega cartas quem conquistou pelo menos 1 território nesta vez.')
      return atual(e).cartas.length >= MAO
        ? nao('CA-2', `Você já tem ${MAO} cartas, que é o máximo. Use ou descarte alguma antes.`)
        : null
    case 'encerrarVez': {
      if (e.fase !== 'receber') return null
      const falta = faltaColocar(e)
      return falta
        ? nao('EX-1', `Você ainda tem ${exercitos(falta)} para colocar.`)
        : e.etapa === 'volta1'
          ? null
          : nao('VZ-1', 'Encerre a fase de receber primeiro.')
    }
  }
}

function naPreparacao(e: Estado, a: Acao): Nao | null {
  if (e.fase === 'ocupar') {
    if (a.tipo !== 'ocupar') return nao('PR-5', 'Primeiro os territórios vagos são ocupados, um de cada vez.')
    return casa(e, a.territorio).dono ? nao('PR-5', `${O_(a.territorio)} já tem dono. Escolha um território vago.`) : null
  }
  // PR-4, com 5 jogadores
  const sobraCentro = Object.keys(e.casas).some((id) => territorio(id).centro && !e.casas[id].dono)
  if (a.tipo === 'escolherCentro') {
    if (!sobraCentro) return nao('PR-4', 'Não sobrou Centro. Escolha dois territórios vagos.')
    if (!territorio(a.territorio).centro) return nao('PR-4', `${O_(a.territorio)} não é Centro Estratégico.`)
    return casa(e, a.territorio).dono ? nao('PR-4', `${O_(a.territorio)} já tem dono.`) : null
  }
  if (a.tipo === 'escolherPar') {
    const [x, y] = a.territorios
    if (e.escolheramPar >= 3) return nao('PR-4', 'Três jogadores já ficaram com dois territórios. Resta um Centro para você.')
    for (const id of a.territorios) {
      if (casa(e, id).dono) return nao('PR-4', `${O_(id)} já tem dono.`)
      if (territorio(id).centro) return nao('PR-4', `${O_(id)} é Centro. Os dois territórios não podem ser Centro.`)
    }
    return territorio(x).continente === territorio(y).continente
      ? nao('PR-4', 'Os dois territórios precisam ser de continentes diferentes.')
      : null
  }
  return nao('PR-4', 'Escolha um Centro que sobrou ou dois territórios vagos.')
}

function colocar(e: Estado, id: string, q: number): Nao | null {
  if (e.etapa === 'volta2') return nao('R1-2', 'Na 2ª volta ninguém recebe de novo. É hora de atacar.')
  if (e.fase !== 'receber') return nao('EX-1', 'Exércitos entram só no começo da vez. Agora, só com cartas.')
  if (!meu(e, id)) return nao('EX-1', `${O_(id)} é do ${nomeDaCor(casa(e, id).dono!)}. Coloque em um território seu.`)
  const falta = faltaColocar(e)
  if (!falta) return nao('EX-1', 'Você já colocou todos.')
  const cabem = cabemEm(e, id)
  if (inteiro(q) && q <= cabem) return null
  if (cabem) return nao('EX-1', `Aqui cabem no máximo ${cabem} dos que faltam.`)
  const conts = Object.entries(e.aColocar.continentes).filter(([, n]) => n)
  if (conts.length)
    return nao('EX-2', `Os que faltam são do bônus de continente. Só entram aqui: ${conts.map(([c, n]) => `${continente(c).nome} (${n})`).join(', ')}.`)
  const ces = Object.entries(e.aColocar.centros).filter(([, n]) => n)
  return nao('EX-3', `Os que faltam são dos Centros, 1 em cada: ${ces.map(([c]) => nome(c)).join(', ')}.`)
}

function faseDeAtaque(e: Estado): Nao | null {
  if (e.etapa === 'volta1') return nao('R1-1', 'Na 1ª volta ninguém ataca. Todos só colocam exércitos.')
  if (e.fase === 'receber') return nao('VZ-1', 'Primeiro coloque os exércitos que recebeu. Depois ataque.')
  if (e.fase === 'deslocar')
    return nao('VZ-1', 'Você já passou para Remanejar e não ataca mais nesta vez. Bombardear, só com carta.')
  return null
}

function atacar(e: Estado, a: string, b: string, dados: number): Nao | null {
  if (!meu(e, a)) return nao('TE-1', `${O_(a)} não é seu. O ataque sai de um território seu.`)
  if (casa(e, a).exercitos < 2) return nao('TE-1', `${O_(a)} tem só 1 exército. Ele sempre fica e nunca ataca.`)
  if (meu(e, b)) return nao('TE-2', `${O_(b)} também é seu. Ataque um território inimigo.`)
  if (!fronteira(a, b)) return nao('TE-2', `${O_(a)} não encosta ${em(b)}. Para chegar lá por terra, ${rota(a, b)}.`)
  const max = Math.min(3, casa(e, a).exercitos - 1)
  return inteiro(dados) && dados <= max
    ? null
    : nao('TE-3', `${O_(a)} pode atacar com até ${max}: são no máximo 3 dados, e 1 exército fica.`)
}

function alvoAereo(e: Estado, id: string): Nao | null {
  return casa(e, id).exercitos < 2
    ? nao('AR-1', `${O_(id)} tem só 1 exército. Avião não tira o último: conquiste por terra.`)
    : null
}

function bombardear(e: Estado, alvo: string, q: number): Nao | null {
  if (meu(e, alvo)) return nao('AR-1', `${O_(alvo)} é seu. Escolha um território inimigo.`)
  const { base } = atual(e)
  if (!base) return nao('AR-2', 'A sua base está vazia. Cada Centro seu traz 1 avião no começo da vez.')
  if (!inteiro(q) || q > base) return nao('AR-2', `Você tem ${avioes(base)} na base.`)
  return alvoAereo(e, alvo)
}

function faseDeDeslocar(e: Estado): Nao | null {
  if (e.etapa === 'volta1') return nao('R1-1', 'Na 1ª volta todos só colocam exércitos.')
  if (e.fase === 'receber') return nao('VZ-1', 'Primeiro coloque os exércitos que recebeu.')
  if (e.fase === 'atacar') return nao('VZ-1', 'Encerre os ataques antes. Quem começa a deslocar não ataca mais.')
  return null
}

function mover(e: Estado, tipo: 'deslocar' | 'voar', a: string, b: string, q: number): Nao | null {
  if (a === b) return nao('DE-1', 'Escolha um destino diferente.')
  if (!meu(e, a)) return nao('DE-1', `${O_(a)} não é seu.`)
  if (!meu(e, b)) return nao('DE-1', `${O_(b)} não é seu. Aqui você só anda entre territórios seus.`)
  const centros = [a, b].filter((id) => territorio(id).centro)
  if (tipo === 'deslocar' && !fronteira(a, b))
    return nao(
      'DE-1',
      `${O_(a)} não encosta ${em(b)}, e cada exército anda só 1 vizinho por vez.${
        centros.length === 2 ? ' Mas os dois são Centros: dá para voar.' : ' Voar, só de um Centro seu para outro.'
      }`,
    )
  if (tipo === 'voar' && centros.length < 2) {
    const sem = territorio(a).centro ? b : a
    return nao('DE-3', `${O_(sem)} não é Centro. Só dá para voar de um Centro seu para outro.`)
  }
  const c = casa(e, a)
  const podem = podemSair(e, a)
  if (inteiro(q) && q <= podem) return null
  if (c.exercitos < 2) return nao('DE-1', `${O_(a)} tem só 1 exército, e 1 sempre fica.`)
  if (podem && tipo === 'deslocar' && c.voaram)
    return nao('DE-4', `Daqui só ${podem === 1 ? 'pode andar 1' : `podem andar ${podem}`}. Os que chegaram voando não andam na mesma vez.`)
  if (podem) return nao('DE-1', `Daqui podem sair até ${podem}.${c.andaram + c.voaram ? ' Os outros já se moveram.' : ' 1 sempre fica.'}`)
  if (tipo === 'deslocar' && c.voaram) return nao('DE-4', `Estes chegaram voando ${em(a)}. Quem voou não anda na mesma vez.`)
  if (tipo === 'voar' && c.andaram) return nao('DE-4', `Estes já andaram até ${artigo(a)}. Quem andou não voa na mesma vez.`)
  return nao('DE-2', 'Estes exércitos já se moveram. Cada um se move uma vez só por vez de jogar.')
}

// Cartas (VZ-2: a qualquer momento da própria vez)
export const valorDasCartas = (numericas: string[]) => 1 + numericas.reduce((s, id) => s + (carta(id).valor ?? 0), 0)

function naMao(e: Estado, id: string): Nao | null {
  return atual(e).cartas.includes(id) ? null : nao('CA-3', 'Esta carta não está na sua mão. Cada carta serve para 1 uso.')
}

function cartaDeTerritorio(e: Estado, id: string, t: string, numericas: string[]): Nao | null {
  for (const c of [id, ...numericas]) {
    const falta = naMao(e, c)
    if (falta) return falta
  }
  const c = carta(id)
  if (c.tipo === 'numero') return nao('CA-7', 'Número sozinho não vale. Junte com uma carta de território.')
  if (!c.territorios!.includes(t)) return nao('CA-3', `Esta carta não vale ${para(t)}.`)
  return new Set(numericas).size === numericas.length && numericas.every((x) => carta(x).tipo === 'numero')
    ? null
    : nao('CA-7', 'Só dá para juntar números, cada carta uma vez.')
}

function transportar(e: Estado, [x, y]: [string, string], a: string, b: string, q: number): Nao | null {
  if (x === y) return nao('CA-6', 'O transporte gasta 2 cartas de territórios seus.')
  const falta = naMao(e, x) ?? naMao(e, y)
  if (falta) return falta
  const serve = (c: string, t: string) => !!carta(c).territorios?.includes(t)
  if (a === b) return nao('CA-6', 'Escolha dois territórios diferentes.')
  if (!((serve(x, a) && serve(y, b)) || (serve(x, b) && serve(y, a))))
    return nao('CA-6', `Precisa de uma carta que valha ${para(a)} e outra ${para(b)}.`)
  for (const t of [a, b])
    if (!meu(e, t)) return nao('CA-6', `${O_(t)} não é seu. O transporte é entre dois territórios seus.`)
  const conta = e.opcoes.transportePorCartaContaComoMovimento
  const podem = conta ? podemSair(e, a) : casa(e, a).exercitos - 1
  if (inteiro(q) && q <= podem) return null
  if (casa(e, a).exercitos < 2) return nao('CA-6', `${O_(a)} tem só 1 exército, e 1 sempre fica.`)
  return podem ? nao('CA-6', `Daqui podem sair até ${podem}.`) : nao('DE-2', 'Estes exércitos já se moveram nesta vez.')
}
