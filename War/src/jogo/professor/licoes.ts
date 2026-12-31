// Uma lição por mecânica. Serve ao cartão da primeira vez, à linha do diário e à lista do que já aconteceu.
import { jogador } from '../motor/estado'
import type { Estado, Evento } from '../motor/tipos'

export type Licao = {
  id: string
  titulo: string
  texto: string
  /** Página do guia que explica (indice.json). */
  slide: string
  /** Códigos de REGRAS.md que esta lição explica. */
  codigos: string[]
  /** Quando conta como vista: algo que aconteceu comigo. */
  vi?: (x: Evento, eu: string, e: Estado, todos: Evento[]) => boolean
}

const meu = (x: Evento, eu: string) => 'cor' in x && x.cor === eu

export const LICOES: Licao[] = [
  {
    id: 'primeira-volta',
    titulo: 'A 1ª volta é só para colocar',
    texto: 'Todos recebem e colocam exércitos, e ninguém ataca. Na 2ª volta todos atacam, sem receber de novo. Da 2ª rodada em diante, cada um faz a vez completa.',
    slide: 'rodada1',
    codigos: ['R1-1', 'R1-2', 'R1-3'],
    vi: (x, eu) => x.tipo === 'vez' && x.etapa === 'volta1' && meu(x, eu),
  },
  {
    id: 'receber',
    titulo: 'Exércitos por território',
    texto: 'Conte seus territórios no começo da vez, divida por 2 e arredonde para baixo. O mínimo é 3. Esses entram em qualquer território seu.',
    slide: 'ex-terr',
    codigos: ['EX-1'],
    vi: (x, eu) => x.tipo === 'recebeu' && meu(x, eu),
  },
  {
    id: 'centro',
    titulo: '+1 em cada Centro',
    texto: 'Cada Centro Estratégico seu dá mais 1 exército, e ele só entra no próprio Centro.',
    slide: 'ex-ce',
    codigos: ['EX-3'],
    vi: (x, eu) => x.tipo === 'recebeu' && meu(x, eu) && x.centros.length > 0,
  },
  {
    id: 'maioria',
    titulo: 'Maioria de um continente',
    texto: 'Ter mais da metade de um continente no começo da vez dá exércitos extras. Eles só entram naquele continente.',
    slide: 'ex-cont',
    codigos: ['EX-2'],
    vi: (x, eu) => x.tipo === 'recebeu' && meu(x, eu) && x.bonus.some((b) => b.tipo === 'maioria'),
  },
  {
    id: 'inteiro',
    titulo: 'Continente inteiro',
    texto: 'Continente inteiro vale mais que maioria, e os dois não se somam: conta só o maior.',
    slide: 'bonus',
    codigos: [],
    vi: (x, eu) => x.tipo === 'recebeu' && meu(x, eu) && x.bonus.some((b) => b.tipo === 'inteiro'),
  },
  {
    id: 'avioes',
    titulo: '+1 avião para cada Centro',
    texto: 'No começo da vez, cada Centro seu traz 1 avião da caixa para a base. São 10 por cor, somando base e caixa.',
    slide: 'avioes',
    codigos: ['AV-1'],
    vi: (x, eu) => x.tipo === 'avioes' && meu(x, eu) && x.quantos > 0,
  },
  {
    id: 'terra',
    titulo: 'Como ler os dados',
    texto: 'O maior do ataque enfrenta o maior da defesa, o segundo enfrenta o segundo, e assim por diante. Quem perde o par tira 1 exército. No empate, a defesa ganha.',
    slide: 'dados',
    codigos: ['TE-1', 'TE-2', 'TE-3', 'TE-4', 'TE-5'],
    vi: (x, eu) => x.tipo === 'atacou' && meu(x, eu),
  },
  {
    id: 'defesa',
    titulo: 'Atacaram você',
    texto: 'A defesa joga 1 dado por exército, até 3, e conta com todos os que estão no território. Quem defende ganha os empates.',
    slide: 'terra',
    codigos: [],
    vi: (x, eu) => x.tipo === 'atacou' && x.contra === eu,
  },
  {
    id: 'conquista',
    titulo: 'Conquistou, tem que ocupar',
    texto: 'Entram de 1 até o número de exércitos que lutaram na última jogada, e 1 sempre fica na origem. De lá você já pode atacar de novo.',
    slide: 'conquista',
    codigos: ['TE-6', 'TE-7'],
    vi: (x, eu) => x.tipo === 'conquistou' && meu(x, eu),
  },
  {
    id: 'ar-base',
    titulo: 'Ataque aéreo com a base',
    texto: 'A defesa atira primeiro: avião abatido volta para a caixa. Se sobrou avião, vêm as bombas. É 1 dado de cada lado, com qualquer número de aviões, e sempre sobra 1 exército no alvo.',
    slide: 'dados-ar',
    codigos: ['AR-1', 'AR-2', 'AR-3', 'AR-4', 'AR-5', 'AR-8', 'AR-9'],
    vi: (x, eu, _, todos) => x.tipo === 'bombardeou' && x.rodada === 1 && meu(x, eu) && !todos.some((y) => y.tipo === 'usouCarta'),
  },
  {
    id: 'carta-aviao',
    titulo: 'Carta que vira avião',
    texto: 'Carta de um território inimigo vale 1 avião contra ele, mais os números que você juntar. Os aviões saem da caixa, e dá para usar em qualquer fase da sua vez.',
    slide: 'usar',
    codigos: ['CA-5'],
    vi: (x, eu) => x.tipo === 'usouCarta' && x.como === 'aviao' && meu(x, eu),
  },
  {
    id: 'carta-exercito',
    titulo: 'Carta que vira exército',
    texto: 'Carta de um território seu vale 1 exército nele, mais os números que você juntar. Número sozinho não vale.',
    slide: 'usar',
    codigos: ['CA-3', 'CA-4', 'CA-7'],
    vi: (x, eu) => x.tipo === 'usouCarta' && x.como === 'exercito' && meu(x, eu),
  },
  {
    id: 'transporte',
    titulo: 'Transporte com 2 cartas',
    texto: 'Duas cartas de territórios seus levam quantos exércitos você quiser de um para o outro, a qualquer distância. Fica 1.',
    slide: 'usar',
    codigos: ['CA-6'],
    vi: (x, eu) => x.tipo === 'transportou' && meu(x, eu),
  },
  {
    id: 'andar',
    titulo: 'Mudar exércitos de lugar',
    texto: 'Cada exército anda 1 vizinho por vez, sempre entre territórios seus, e 1 fica. Quem começa a remanejar não ataca mais nesta vez.',
    slide: 'deslocar',
    codigos: ['DE-1', 'DE-2', 'DE-5', 'VZ-1'],
    vi: (x, eu) => x.tipo === 'deslocou' && meu(x, eu),
  },
  {
    id: 'voar',
    titulo: 'Exército também voa',
    texto: 'De um Centro seu para outro Centro seu, a qualquer distância, sem gastar carta nem avião. Quem voou não anda na mesma vez.',
    slide: 'voar',
    codigos: ['DE-3', 'DE-4'],
    vi: (x, eu) => x.tipo === 'voou' && meu(x, eu),
  },
  {
    id: 'cartas',
    titulo: 'Cartas no fim da vez',
    texto: 'Conquistou pelo menos 1 território: pega 3 cartas no fim. São 3 por vez, não por conquista.',
    slide: 'cartas',
    codigos: ['CA-1', 'VZ-2', 'VZ-3'],
    vi: (x, eu) => x.tipo === 'pegouCartas' && meu(x, eu),
  },
  {
    id: 'mao-cheia',
    titulo: '5 cartas na mão',
    texto: 'Cinco é o máximo. Com 5, você não pega cartas novas até usar ou descartar alguma.',
    slide: 'cartas',
    codigos: ['CA-2', 'CA-8', 'CA-9'],
    vi: (x, eu, e) => (x.tipo === 'pegouCartas' || x.tipo === 'eliminou') && meu(x, eu) && jogador(e, eu).cartas.length === 5,
  },
  {
    id: 'esqueceu',
    titulo: 'Esqueceu? Perdeu.',
    texto: 'Regra da casa: quem encerra a vez sem pegar as cartas fica sem elas. Dá para desligar ao começar uma partida.',
    slide: 'esqueceu',
    codigos: ['CA-10'],
    vi: (x, eu) => x.tipo === 'esqueceuCartas' && meu(x, eu),
  },
  {
    id: 'eliminou',
    titulo: 'Eliminou, herda as cartas',
    texto: 'Quem conquista o último território de um jogador fica com as cartas dele, até o máximo de 5 na mão.',
    slide: 'c-obj3',
    codigos: ['EL-1'],
    vi: (x, eu) => x.tipo === 'eliminou' && meu(x, eu),
  },
  {
    id: 'objetivo-mudou',
    titulo: 'Seu objetivo mudou',
    texto: 'Objetivo de destruir uma cor vira 24 territórios quando outro jogador a elimina, ou quando a cor é a sua.',
    slide: 'c-obj3',
    codigos: ['OB-2', 'OB-4'],
    vi: (x, eu) => x.tipo === 'objetivoMudou' && meu(x, eu),
  },
  {
    id: 'objetivo',
    titulo: 'Como se vence',
    texto: 'Vence quem cumprir o próprio objetivo secreto na sua vez. O botão Objetivo mostra o que falta para o seu.',
    slide: 'objetivo',
    codigos: ['OB-1', 'OB-3'],
  },
  {
    id: 'preparacao',
    titulo: 'Como o mapa foi dividido',
    texto: 'As cartas dos 12 Centros são distribuídas primeiro, com 2 exércitos em cada. Os outros territórios são ocupados um a um, com 1.',
    slide: 'centros',
    codigos: ['PR-1', 'PR-4', 'PR-5'],
  },
]

const porCodigo = new Map(LICOES.flatMap((l) => l.codigos.map((c) => [c, l])))
export const licaoDoCodigo = (codigo: string) => porCodigo.get(codigo)
export const licao = (id: string) => LICOES.find((l) => l.id === id)!
export const MECANICAS = LICOES.filter((l) => l.vi)

/** O que aconteceu comigo nestes eventos. `e` é o estado depois deles. */
export const mecanicasEm = (eventos: Evento[], eu: string, e: Estado) =>
  MECANICAS.filter((l) => eventos.some((x) => l.vi!(x, eu, e, eventos))).map((l) => l.id)
