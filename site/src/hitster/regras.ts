import type { Pergunta } from '../manual/pecas'

// Regras do Hitster, com texto próprio, a partir das regras oficiais em inglês (hitstergame.com, lidas em 01/2027).
export const MANUAL = 'https://hitstergame.com/en-gb/?p=5312'
export const CARTAS_PARA_VENCER = 10
export const MAXIMO_DE_FICHAS = 5

export type Ficha = { id: 'r2' | 'raio' | 'r1'; custo: string; nome: string; quando: string; como: string[] }
/** O que se compra com fichas. O id escolhe a cor do cartão. */
export const FICHAS: Ficha[] = [
  {
    id: 'r2',
    custo: '1 ficha',
    nome: 'Pular a música',
    quando: 'Na sua vez',
    como: ['A música é difícil? Pague 1 ficha, e toca a próxima carta.', 'A carta pulada e a ficha vão para a caixa.'],
  },
  {
    id: 'raio',
    custo: '1 ficha',
    nome: 'Gritar “HITSTER!” e roubar',
    quando: 'Na vez de outra pessoa, antes de virar a carta',
    como: [
      'Acha que a carta está no lugar errado? Grite “HITSTER!” e ponha 1 ficha no lugar certo da linha dela.',
      'Acertou: a carta vai para a sua linha do tempo.',
      'Mais gente gritou? Quem gritou primeiro escolhe primeiro. Não cabem duas fichas no mesmo lugar.',
      'No Original, a ficha usada vai para a caixa, mesmo se você acertar.',
    ],
  },
  {
    id: 'r1',
    custo: '3 fichas',
    nome: 'Comprar uma carta',
    quando: 'A qualquer momento',
    como: ['Troque 3 fichas pela carta de cima do baralho.', 'Ela entra direto no lugar certo da sua linha, sem adivinhar.'],
  },
]

/** Tudo o que mexe nas fichas, para consultar no meio da partida. */
export const CONTAS: { quando: string; muda: string }[] = [
  { quando: 'Disse título e artista na sua vez', muda: '+1' },
  { quando: 'Pulou a música', muda: '−1' },
  { quando: 'Gritou “HITSTER!” e acertou', muda: '−1' },
  { quando: 'Gritou “HITSTER!” e errou', muda: '−1' },
  { quando: 'Comprou uma carta', muda: '−3' },
  { quando: 'Errou o lugar na sua vez', muda: '0' },
]

/** Onde achar cada coisa. */
export const ATALHOS: [string, string][] = [
  ['preparar', 'Preparar'],
  ['turno', 'A vez'],
  ['exemplo', 'Exemplo'],
  ['fichas', 'Fichas'],
  ['niveis', 'Níveis'],
  ['juntos', 'Cooperativo'],
  ['app', 'App e música'],
  ['duvidas', 'Dúvidas'],
]

export type Nivel = { nome: string; fichas: number; precisa: string; ganha: string }
export const NIVEIS: Nivel[] = [
  { nome: 'Original', fichas: 2, precisa: 'Lugar certo', ganha: 'Sim' },
  { nome: 'Pro', fichas: 5, precisa: 'Lugar, artista e título', ganha: 'Não' },
  { nome: 'Expert', fichas: 3, precisa: 'Ano exato, artista e título', ganha: 'Não' },
]

export type Musica = { titulo: string; artista: string; ano: number }
/** As da abertura não entram no treino, para não entregar a resposta. */
export const ABERTURA: [Musica, Musica] = [
  { titulo: 'Like a Prayer', artista: 'Madonna', ano: 1989 },
  { titulo: 'Blinding Lights', artista: 'The Weeknd', ano: 2019 },
]
/** Exemplos nossos para treinar. Não é a lista de cartas do jogo. */
export const PRIMEIRA: Musica = { titulo: 'Anna Júlia', artista: 'Los Hermanos', ano: 1999 }
export const MUSICAS: Musica[] = [
  { titulo: 'Bohemian Rhapsody', artista: 'Queen', ano: 1975 },
  { titulo: 'Shape of You', artista: 'Ed Sheeran', ano: 2017 },
  { titulo: 'Smells Like Teen Spirit', artista: 'Nirvana', ano: 1991 },
  { titulo: 'Livin’ la Vida Loca', artista: 'Ricky Martin', ano: 1999 },
  { titulo: 'Ai Se Eu Te Pego', artista: 'Michel Teló', ano: 2011 },
]

/** A carta cabe neste espaço? 0 é antes de todas. Ano igual ao da vizinha vale dos dois lados. */
export const cabe = (anos: number[], lugar: number, ano: number) => (anos[lugar - 1] ?? -Infinity) <= ano && ano <= (anos[lugar] ?? Infinity)

export const PERGUNTAS: Pergunta[] = [
  { rodada: 'na sua vez', pergunta: 'Ganhar a carta sem saber o ano exato', pode: true, porque: 'No Original, basta o lugar certo entre as outras cartas.' },
  { rodada: 'na sua vez', pergunta: 'Ganhar uma ficha mesmo pondo a carta no lugar errado', pode: true, porque: 'No Original, dizer o título e o artista vale 1 ficha, mesmo que você erre o lugar.' },
  { rodada: 'na sua vez', pergunta: 'Ganhar uma ficha só com o nome do artista', pode: false, porque: 'Precisa dos dois: título e artista.' },
  { rodada: 'na vez de outra pessoa', pergunta: 'Ganhar uma ficha dizendo o título e o artista antes dela', pode: false, porque: 'Ficha só se ganha na própria vez.' },
  { rodada: 'na vez de outra pessoa', pergunta: 'Gritar “HITSTER!” depois que a carta virou', pode: false, porque: 'O grito vem antes de o ano aparecer.' },
  { rodada: 'na vez de outra pessoa', pergunta: 'Pôr a sua ficha no mesmo lugar de outra ficha', pode: false, porque: 'Cada lugar só recebe uma. Quem gritou depois escolhe outro.' },
  { rodada: 'na vez de outra pessoa', pergunta: 'Trocar 3 fichas por uma carta', pode: true, porque: 'Essa troca vale a qualquer momento.' },
  { rodada: 'a qualquer momento', pergunta: 'Juntar 6 fichas', pode: false, porque: 'O limite é 5 por pessoa ou equipe.' },
  { rodada: 'antes de começar', pergunta: 'Uma pessoa jogar no Expert e outra no Original', pode: true, porque: 'Cada um pode escolher o próprio nível, para equilibrar a mesa.' },
  { rodada: 'na sua vez, no Pro', pergunta: 'Ficar com a carta só por acertar o lugar', pode: false, porque: 'No Pro, também é preciso dizer o artista e o título.' },
  { rodada: 'na sua vez, no Expert', pergunta: 'Ganhar uma ficha por dizer o título e o artista', pode: false, porque: 'No Pro e no Expert não se ganham fichas novas.' },
]
