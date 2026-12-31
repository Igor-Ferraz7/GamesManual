// Regras do Say My Name, com texto próprio, a partir do manual oficial da Buró (versão de 05/2024).
export const MANUAL = 'https://burobrasil.com/wp-content/uploads/2024/05/SMN_regras_web_05-2024.pdf'
export const SEGUNDOS = 30
export const CARTAS_POR_PESSOA = 5

export type Rodada = {
  id: 'r1' | 'r2' | 'raio' | 'r3'
  curto: string
  nome: string
  lema: string
  /** O que se lê durante o turno. */
  lembrete: string
  pode: string[]
  nao: string[]
  errou: string
  quebrou: string
  passa: boolean
}

/** Na ordem em que se joga: a relâmpago fica entre a 2 e a 3. */
export const RODADAS: Rodada[] = [
  {
    id: 'r1',
    curto: '1',
    nome: 'Rodada 1',
    lema: 'Fale o que quiser',
    lembrete: 'Fale, atue, cante. Não vale passar.',
    pode: ['Falar, atuar, gesticular, cantar e fazer sons', 'Quem adivinha chuta quantas vezes quiser'],
    nao: [
      'Dizer qualquer palavra do nome, nem parte, derivado ou diminutivo dela',
      'Traduzir o nome ou dizer o título usado em outro país',
      'Dizer a palavra-chave da carta',
      'Soletrar ou dar pista sobre letras',
      'Passar a carta',
    ],
    errou: 'continua na mesma carta até acertar ou o tempo acabar.',
    quebrou: 'perde a vez.',
    passa: false,
  },
  {
    id: 'r2',
    curto: '2',
    nome: 'Rodada 2',
    lema: 'Uma palavra só',
    lembrete: 'Uma palavra por carta, e gestos. Sem sons. Um chute por equipe.',
    pode: ['Dizer uma única palavra por carta, e repeti-la à vontade', 'Atuar e gesticular', 'Dizer “passo” e ir para a próxima carta'],
    nao: ['Dizer uma segunda palavra ou fazer sons', 'O que já era proibido na Rodada 1, menos passar', 'A equipe chutar mais de uma vez por carta'],
    errou: 'a carta vai para o lado e vem a próxima.',
    quebrou: 'passa a carta, mas não perde a vez.',
    passa: true,
  },
  {
    id: 'raio',
    curto: '⚡\uFE0E',
    nome: 'Rodada relâmpago',
    lema: 'Todos tentam ao mesmo tempo',
    lembrete: 'Leia os 3 nomes da carta. Todos tentam achar a palavra-chave. Um chute por pessoa.',
    pode: [
      'Quem está na vez lê os 3 nomes da sua carta',
      'Todas as equipes tentam a palavra-chave, o que os três nomes têm em comum',
      'O primeiro a acertar fica com a carta',
    ],
    nao: ['Chutar duas vezes na mesma carta: errou, silêncio até a próxima'],
    errou: 'se ninguém acertar em 10 a 15 segundos, a carta volta para a caixa, sem ponto.',
    quebrou: '',
    passa: false,
  },
  {
    id: 'r3',
    curto: '3',
    nome: 'Rodada 3',
    lema: 'Só com o corpo',
    lembrete: 'Só gestos. Nenhuma palavra, nenhum som. Um chute por equipe.',
    pode: ['Atuar e gesticular', 'Dizer “passo” e ir para a próxima carta'],
    nao: ['Dizer qualquer outra palavra ou fazer sons', 'A equipe chutar mais de uma vez por carta'],
    errou: 'a carta vai para o lado e vem a próxima.',
    quebrou: 'passa a carta, mas não perde a vez.',
    passa: true,
  },
]

/** Modo todos contra todos: 3 rodadas como a 1, uma categoria em cada, e vale passar. */
export const CATEGORIAS = ['Títulos', 'Personagens', 'Vale tudo']

export const baralho = (pessoas: number, cada = CARTAS_POR_PESSOA) => ({ principal: pessoas * cada, relampago: pessoas })
/** Todos contra todos: 5 cartas, mais 1 por adversário, e devolve 2. */
export const maoTodosContraTodos = (pessoas: number) => ({ recebe: 5 + pessoas - 1, fica: 5 + pessoas - 1 - 2 })

export type Pergunta = { rodada: string; carta?: string; pergunta: string; pode: boolean; porque: string }
export const PERGUNTAS: Pergunta[] = [
  { rodada: 'Rodada 1', carta: 'Tropa de Elite', pergunta: 'Dizer “é um filme de polícia”', pode: true, porque: 'Não usa nenhuma palavra do nome. Na Rodada 1, o resto está liberado.' },
  { rodada: 'Rodada 1', carta: 'O Senhor dos Anéis', pergunta: 'Dizer “Lord of the Rings”', pode: false, porque: 'Tradução não vale, nem o título usado em outro país.' },
  { rodada: 'Rodada 1', carta: 'Cidade de Deus', pergunta: 'Dizer “cidadezinha”', pode: false, porque: 'Diminutivos e derivados das palavras do nome também são proibidos.' },
  { rodada: 'Rodada 1', pergunta: 'Passar uma carta que você não conhece', pode: false, porque: 'Na Rodada 1 não se passa. Tente até a equipe acertar ou o tempo acabar.' },
  { rodada: 'Rodada 1', carta: 'Harry Potter', pergunta: 'Dizer “começa com a letra de hotel”', pode: false, porque: 'Pista sobre letras não vale, assim como soletrar.' },
  { rodada: 'Rodada 2', pergunta: 'Repetir a mesma palavra três vezes', pode: true, porque: 'É uma palavra por carta, mas pode repetir quantas vezes quiser.' },
  { rodada: 'Rodada 2', pergunta: 'Imitar o barulho de um motor', pode: false, porque: 'Som, só na Rodada 1. Aqui a carta passa, mas você não perde a vez.' },
  { rodada: 'Rodada 2', pergunta: 'A equipe errar e chutar de novo', pode: false, porque: 'É um chute por carta, por equipe. A carta vai para o lado.' },
  { rodada: 'Relâmpago', pergunta: 'Responder a carta lida por outra equipe', pode: true, porque: 'Todos competem em todas as cartas. O primeiro a acertar fica com ela.' },
  { rodada: 'Rodada 3', pergunta: 'Pedir para quem dá as pistas passar', pode: true, porque: 'Quem adivinha não passa a carta, mas pode pedir. Só não na Rodada 1.' },
  { rodada: 'Rodada 3', pergunta: 'Acabaram as cartas no seu turno: tentar de novo as que passou', pode: false, porque: 'As cartas postas de lado só voltam ao baralho no fim do turno.' },
]
