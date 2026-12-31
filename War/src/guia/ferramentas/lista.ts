// Qual ferramenta cada slide abre no botão "Experimentar".
export type IdFerramenta =
  | 'fronteiras'
  | 'tabuleiro'
  | 'exercitos'
  | 'terra'
  | 'ar'
  | 'cartas'
  | 'objetivos'
  | 'chances'

export const FERRAMENTAS: { id: IdFerramenta; nome: string; slide: string }[] = [
  { id: 'fronteiras', nome: 'Quem é vizinho de quem', slide: 'vizinho' },
  { id: 'exercitos', nome: 'Quantos exércitos eu recebo', slide: 'ex-soma' },
  { id: 'objetivos', nome: 'Quanto falta para o objetivo', slide: 'c-obj1' },
  { id: 'cartas', nome: 'O que dá para fazer com as cartas', slide: 'c-carta' },
  { id: 'terra', nome: 'Rolar os dados de terra', slide: 'dados' },
  { id: 'ar', nome: 'Rolar os dados dos aviões', slide: 'dados-ar' },
  { id: 'chances', nome: 'Chance de conquistar', slide: 'p-conquista' },
  { id: 'tabuleiro', nome: 'Nosso tabuleiro por cor', slide: 'nossotab' },
]

/** `detalhe`: continente de perto, aba ou grupo de objetivos. */
export const DO_SLIDE: Record<string, { id: IdFerramenta; detalhe?: string }> = {
  mapa: { id: 'fronteiras' },
  centros: { id: 'fronteiras' },
  vizinho: { id: 'fronteiras' },
  medit: { id: 'fronteiras', detalhe: 'EU' },
  meioasia: { id: 'fronteiras', detalhe: 'ASI' },
  'c-parece': { id: 'fronteiras' },
  'c-AN': { id: 'fronteiras', detalhe: 'AN' },
  'c-AS': { id: 'fronteiras', detalhe: 'AS' },
  'c-EU': { id: 'fronteiras', detalhe: 'EU' },
  'c-AF': { id: 'fronteiras', detalhe: 'AF' },
  'c-ASI': { id: 'fronteiras', detalhe: 'ASI' },
  'c-OC': { id: 'fronteiras', detalhe: 'OC' },
  nossotab: { id: 'tabuleiro' },
  'ex-terr': { id: 'exercitos' },
  'ex-cont': { id: 'exercitos' },
  bonus: { id: 'exercitos' },
  'ex-soma': { id: 'exercitos', detalhe: 'azul' },
  dados: { id: 'terra' },
  'ex-terra': { id: 'terra' },
  'dados-ar': { id: 'ar' },
  'ex-ar': { id: 'ar' },
  usar: { id: 'cartas' },
  'c-carta': { id: 'cartas' },
  'c-obj1': { id: 'objetivos', detalhe: 'continentes' },
  'c-obj2': { id: 'objetivos', detalhe: 'quantidade' },
  'c-obj3': { id: 'objetivos', detalhe: 'destruir' },
  'p-batalha': { id: 'chances', detalhe: 'jogada' },
  'p-conquista': { id: 'chances', detalhe: 'conquista' },
  'p-avioes': { id: 'chances', detalhe: 'avioes' },
}
