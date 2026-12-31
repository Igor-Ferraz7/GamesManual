// Laboratório: 8 situações prontas, cada uma com uma tarefa. Os passos conferem o que aconteceu de verdade.
import sorteio from '../../../war2-base/dados/sorteio-6-jogadores.json'
import { territorio } from '../../comum/tabuleiro'
import { casa, objetivoAtual } from '../motor/estado'
import type { Estado, Evento, Nao } from '../motor/tipos'
import { comecarPartida } from '../motor/vez'
import { montar, type Situacao } from './montar'

export type Passo = {
  texto: string
  feito: (x: { e: Estado; eventos: Evento[]; negadas: Nao[] }) => boolean
}
export type Cenario = {
  id: string
  nome: string
  resumo: string
  /** A situação, em uma ou duas frases. */
  conta: string
  passos: Passo[]
  /** O que ficou provado. */
  aprendeu: string
  slide: string
  montar: () => { estado: Estado; eventos: Evento[] }
}

const EU = 'azul'
const SEIS = ['azul', 'vermelho', 'branco', 'preto', 'verde', 'amarelo']
const OBJETIVOS = { azul: 'o08', vermelho: 'o07', branco: 'o11', preto: 'o12', verde: 'o09', amarelo: 'o10' }

const situacao = (s: Omit<Situacao, 'cores'>) => () => {
  const estado = montar({ cores: SEIS, repartir: SEIS.slice(1), objetivos: OBJETIVOS, semente: 11, ...s })
  // As cartas que estão nas mãos já saíram do monte; os outros começam sem nenhuma.
  return { estado, eventos: [] as Evento[] }
}
const houve = (f: (x: Evento) => boolean): Passo['feito'] => ({ eventos }) => eventos.some(f)

/** O sorteio da casa: 2 exércitos em cada Centro, 1 nos outros, e começa o Azul. */
function primeiraVez() {
  const casas = Object.fromEntries(
    Object.entries(sorteio.territorios).flatMap(([cor, ids]) => ids.map((id) => [id, [cor, territorio(id).centro ? 2 : 1] as [string, number]])),
  )
  const estado = montar({ cores: sorteio.ordem, casas, objetivos: OBJETIVOS, semente: 11, mudar: { rodada: 1 } })
  const eventos: Evento[] = []
  comecarPartida(estado, eventos)
  return { estado, eventos }
}

export const CENARIOS: Cenario[] = [
  {
    id: 'primeira-vez',
    nome: 'Primeira vez do Azul',
    resumo: 'Receber, com o extra dos Centros',
    conta: 'O sorteio de 6 jogadores já foi feito, e você é o Azul, o primeiro a jogar. Você tem 7 territórios e 2 Centros.',
    passos: [
      { texto: 'Coloque 3 exércitos onde quiser', feito: ({ e, eventos }) => eventos.some((x) => x.tipo === 'colocou') && (e.vez !== 0 || !e.aColocar.livre) },
      { texto: 'Ponha +1 em cada Centro: Brasil e África do Sul', feito: ({ e }) => e.vez !== 0 || Object.values(e.aColocar.centros).every((n) => !n) },
      { texto: 'Passe a vez', feito: ({ e }) => e.vez !== 0 },
    ],
    aprendeu: 'Territórios ÷ 2, arredondado para baixo, vão onde você quiser. O extra de cada Centro só entra no próprio Centro. E na 1ª volta ninguém ataca.',
    slide: 'ex-soma',
    montar: primeiraVez,
  },
  {
    id: 'quase-maioria',
    nome: 'Quase maioria',
    resumo: 'Tomar a Venezuela e esperar o bônus',
    conta: 'Você tem 2 dos 4 territórios da América do Sul. Com a Venezuela, vira maioria. Quando o bônus chega?',
    passos: [
      { texto: 'Conquiste a Venezuela, saindo do Brasil', feito: houve((x) => x.tipo === 'conquistou' && x.cor === EU && x.para === 'venezuela') },
      { texto: 'Nenhum exército novo chegou. Termine a vez', feito: ({ e }) => e.vez !== 0 },
      { texto: 'Espere a sua próxima vez e veja o bônus', feito: houve((x) => x.tipo === 'recebeu' && x.cor === EU && x.bonus.some((b) => b.id === 'AS')) },
    ],
    aprendeu: 'O bônus é contado no início da vez. Conquistar agora só rende na próxima vez, e só se você ainda tiver a maioria até lá.',
    slide: 'ex-cont',
    montar: situacao({
      casas: { brasil: ['azul', 9], argentina: ['azul', 5], venezuela: ['vermelho', 1], peru: ['branco', 1], mexico: ['azul', 6], argelia: ['azul', 6], africadosul: ['azul', 1] },
    }),
  },
  {
    id: 'pilha-na-china',
    nome: 'Pilha na China',
    resumo: '6 contra 8: com ou sem aviões?',
    conta: 'Você tem 6 exércitos na Índia e 4 aviões na base. A China, do Preto, tem 8.',
    passos: [
      { texto: 'Ataque a China por terra, até o fim', feito: houve((x) => x.tipo === 'atacou' && x.cor === EU && x.para === 'china') },
      { texto: 'Toque em Desfazer até voltar aos 6 contra 8', feito: ({ e, eventos }) => casa(e, 'india').exercitos === 6 && casa(e, 'china').exercitos === 8 && !eventos.length },
      { texto: 'Agora bombardeie a China com os 4 aviões', feito: houve((x) => x.tipo === 'bombardeou' && x.cor === EU && x.alvo === 'china') },
      { texto: 'Ataque de novo por terra', feito: ({ eventos }) => eventos.findLastIndex((x) => x.tipo === 'atacou' && x.para === 'china') > eventos.findIndex((x) => x.tipo === 'bombardeou') },
    ],
    aprendeu: 'O avião limpa, o exército conquista. Compare a chance que aparece no cartão antes e depois das bombas.',
    slide: 'combo',
    montar: situacao({ casas: { india: ['azul', 6], china: ['preto', 8], brasil: ['azul', 1], africadosul: ['azul', 1] }, bases: { azul: 4 } }),
  },
  {
    id: 'mao-cheia',
    nome: 'Mão cheia',
    resumo: '5 cartas e os 3 jeitos de usar',
    conta: 'Você tem 5 cartas: Brasil, China, África do Sul, Japão e um +3. A China é do Preto. Os outros três são seus.',
    passos: [
      { texto: 'Em Cartas, use a do Brasil como exército', feito: houve((x) => x.tipo === 'usouCarta' && x.como === 'exercito') },
      { texto: 'Use a da China, com o +3 junto, como aviões', feito: houve((x) => x.tipo === 'usouCarta' && x.como === 'aviao') },
      { texto: 'Use África do Sul e Japão juntas, como transporte', feito: houve((x) => x.tipo === 'transportou') },
    ],
    aprendeu: 'Território seu vira exército, território inimigo vira avião, e dois territórios seus viram transporte. Números só entram junto com um território.',
    slide: 'usar',
    montar: situacao({
      casas: { brasil: ['azul', 3], africadosul: ['azul', 7], japao: ['azul', 1], china: ['preto', 6] },
      maos: { azul: ['c03', 'c10', 'c08', 'c11', 'c44'] },
    }),
  },
  {
    id: 'ponte-aerea',
    nome: 'Ponte aérea',
    resumo: 'Voar do Brasil para a África do Sul',
    conta: 'Você já atacou e está remanejando. Brasil e África do Sul são Centros seus, e o Congo também é seu.',
    passos: [
      { texto: 'Leve exércitos do Brasil para a África do Sul', feito: houve((x) => x.tipo === 'voou' && x.para === 'africadosul') },
      { texto: 'Tente andar com eles até o Congo: toque no +', feito: ({ negadas }) => negadas.some((n) => n.codigo === 'DE-4') },
    ],
    aprendeu: 'De Centro para Centro, o exército voa a qualquer distância, sem carta nem avião. Mas quem voou não anda na mesma vez.',
    slide: 'voar',
    montar: situacao({ casas: { brasil: ['azul', 8], africadosul: ['azul', 1], congo: ['azul', 1] }, mudar: { fase: 'deslocar' } }),
  },
  {
    id: 'mediterraneo',
    nome: 'Mediterrâneo',
    resumo: 'Quem alcança o Egito pelo mar?',
    conta: 'França e Polônia são suas. Egito e Argélia são do Preto. No mapa, parece que todos se encostam.',
    passos: [
      { texto: 'Tente atacar a Argélia saindo da Polônia', feito: ({ negadas }) => negadas.some((n) => n.codigo === 'TE-2' && /A Polônia não encosta na Argélia/.test(n.texto)) },
      { texto: 'Ataque o Egito 1 vez, saindo da França', feito: houve((x) => x.tipo === 'atacou' && x.de === 'franca' && x.para === 'egito') },
      { texto: 'Ataque o Egito 1 vez, saindo da Polônia', feito: houve((x) => x.tipo === 'atacou' && x.de === 'polonia' && x.para === 'egito') },
    ],
    aprendeu: 'Pelo mar, só vale onde há linha pontilhada. França e Polônia têm linha até o Egito. Até a Argélia, só a França.',
    slide: 'medit',
    montar: situacao({ casas: { franca: ['azul', 6], polonia: ['azul', 6], egito: ['preto', 12], argelia: ['preto', 2], brasil: ['azul', 1] } }),
  },
  {
    id: 'ultimo-exercito',
    nome: 'Último exército',
    resumo: 'Eliminar uma cor e herdar as cartas',
    conta: 'O Verde só tem Madagascar, com 1 exército, e 3 cartas na mão. Você tem 3 cartas e está na África do Sul.',
    passos: [
      { texto: 'Conquiste Madagascar', feito: houve((x) => x.tipo === 'eliminou' && x.cor === EU) },
      { texto: 'Use ou descarte uma carta, para abrir lugar', feito: houve((x) => ['usouCarta', 'descartou', 'transportou'].includes(x.tipo) && 'cor' in x && x.cor === EU) },
      { texto: 'Termine a vez pegando cartas', feito: houve((x) => x.tipo === 'pegouCartas' && x.cor === EU) },
    ],
    aprendeu: 'Quem elimina fica com as cartas do outro, até o máximo de 5 na mão. As que passam vão para o descarte.',
    slide: 'c-obj3',
    montar: situacao({
      repartir: ['vermelho', 'branco', 'preto', 'amarelo'],
      casas: { madagascar: ['verde', 1], africadosul: ['azul', 9], congo: ['azul', 1], brasil: ['azul', 2] },
      maos: { azul: ['c03', 'c44', 'c34'], verde: ['c17', 'c58', 'c35'] },
    }),
  },
  {
    id: 'objetivo-caiu',
    nome: 'A cor do meu objetivo caiu',
    resumo: 'Outro elimina quem era seu alvo',
    conta: 'Seu objetivo é destruir o Verde. Mas o Verde só tem Madagascar, longe de você, e o Vermelho está ao lado com 12.',
    passos: [
      { texto: 'Termine a sua vez', feito: ({ e }) => e.vez !== 0 },
      { texto: 'Veja o Vermelho eliminar o Verde', feito: houve((x) => x.tipo === 'eliminou' && x.quem === 'verde') },
      { texto: 'Na sua vez, confira o seu Objetivo', feito: ({ e }) => e.vez === 0 && objetivoAtual(e, EU).tipo !== 'destruir' },
    ],
    aprendeu: 'Se outro jogador elimina a cor do seu objetivo, ele vira 24 territórios. Isso vale também para quem tira a própria cor.',
    slide: 'c-obj3',
    montar: situacao({
      repartir: ['vermelho', 'branco', 'preto', 'amarelo'],
      casas: { madagascar: ['verde', 1], africadosul: ['vermelho', 12], brasil: ['azul', 5], argentina: ['azul', 3], peru: ['azul', 3], venezuela: ['azul', 5] },
      objetivos: { ...OBJETIVOS, azul: 'o04' },
    }),
  },
]

export const cenarioPorId = (id: string) => CENARIOS.find((c) => c.id === id)!
