// Um jogo novo entra aqui: aparece na tela inicial. A pasta dele fica ao lado de `say-my-name/`.
export type Jogo = { nome: string; resumo: string; pessoas: string; cor: 'mar' | 'balao'; acoes: { nome: string; para: string }[] }

export const JOGOS: Jogo[] = [
  {
    nome: 'WAR II',
    resumo: 'Conquiste territórios e cumpra o seu objetivo secreto.',
    pessoas: '3 a 6 pessoas',
    cor: 'mar',
    acoes: [
      { nome: 'Manual', para: 'war/' },
      { nome: 'Jogar contra bots', para: 'war/jogar/' },
    ],
  },
  {
    nome: 'Say My Name',
    resumo: 'Adivinhe os mesmos nomes com cada vez menos palavras.',
    pessoas: 'Equipes de 2 ou mais',
    cor: 'balao',
    acoes: [
      { nome: 'Manual', para: 'say-my-name/' },
      { nome: 'Placar da partida', para: 'say-my-name/#placar' },
    ],
  },
]
