import type { Bonus, comparar } from '../../comum/regras'

/** Muda conforme a edição, ou não está no manual. Os nomes são os de REGRAS.md. */
export type Opcoes = {
  ocupacao: 'sorteio' | 'escolha'
  dadoAntiaereo: number[]
  podePararBombardeio: boolean
  avioesVoltamPara: 'base' | 'caixa'
  conquistadorPodeDeslocar: boolean
  transportePorCartaContaComoMovimento: boolean
  esqueceuPerdeu: boolean
  vitoria: 'na-propria-vez' | 'a-qualquer-momento'
  umTerritorioMudaObjetivo: boolean
  excessoNaEliminacao: 'sorteio' | 'escolha'
  /** Regra da casa: acaba no fim da rodada 8. */
  partidaCurta: boolean
}

export const PADRAO: Opcoes = {
  ocupacao: 'sorteio',
  dadoAntiaereo: [0, 0, 0, 1, 1, 2],
  podePararBombardeio: true,
  avioesVoltamPara: 'base',
  conquistadorPodeDeslocar: true,
  transportePorCartaContaComoMovimento: false,
  esqueceuPerdeu: true,
  vitoria: 'na-propria-vez',
  umTerritorioMudaObjetivo: false,
  excessoNaEliminacao: 'sorteio',
  partidaCurta: false,
}
export const RODADAS_DA_CURTA = 8

export type Jogador = {
  cor: string
  humano: boolean
  objetivo: string
  cartas: string[]
  /** Aviões na base. O resto dos 10 está na caixa ou em combate. */
  base: number
  vivo: boolean
  eliminadoPor?: string
}

export type Casa = {
  dono: string | null
  exercitos: number
  /** Exércitos que já andaram ou voaram nesta vez (DE-2, DE-4). */
  andaram: number
  voaram: number
}

export type AColocar = {
  livre: number
  continentes: Record<string, number>
  centros: Record<string, number>
}

export type Fase = 'distribuir' | 'ocupar' | 'receber' | 'atacar' | 'deslocar' | 'fim'
export type Etapa = 'preparacao' | 'volta1' | 'volta2' | 'normal'

export type Estado = {
  versao: 1
  opcoes: Opcoes
  jogadores: Jogador[]
  casas: Record<string, Casa>
  monte: string[]
  descarte: string[]
  etapa: Etapa
  fase: Fase
  rodada: number
  /** Posição em `jogadores` de quem joga agora e de quem abriu a rodada. */
  vez: number
  primeiro: number
  aColocar: AColocar
  conquistou: boolean
  /** Conquistou e ainda não disse quantos entram (TE-6). */
  conquista: { de: string; para: string; max: number } | null
  /** Eliminou alguém e precisa escolher as cartas (EL-1). */
  heranca: { cartas: string[]; quantas: number } | null
  bombardeio: { alvo: string; avioes: number; origem: 'base' | 'caixa'; rodadas: number } | null
  /** Com 5 jogadores: quantos já ficaram com dois territórios (PR-4). */
  escolheramPar: number
  vencedor: { cor: string; motivo: 'objetivo' | 'ultimo' | 'rodadas' } | null
  /** Estado do sorteio: a mesma semente repete a partida. */
  sorte: number
}

export type Acao =
  | { tipo: 'escolherCentro'; territorio: string }
  | { tipo: 'escolherPar'; territorios: [string, string] }
  | { tipo: 'ocupar'; territorio: string }
  | { tipo: 'colocar'; territorio: string; quantidade: number }
  | { tipo: 'atacar'; de: string; para: string; dados: number }
  | { tipo: 'moverConquista'; quantidade: number }
  | { tipo: 'herdar'; cartas: string[] }
  | { tipo: 'bombardear'; alvo: string; avioes: number }
  | { tipo: 'continuarBombardeio' }
  | { tipo: 'pararBombardeio' }
  | { tipo: 'deslocar'; de: string; para: string; quantidade: number }
  | { tipo: 'voar'; de: string; para: string; quantidade: number }
  | { tipo: 'cartaExercito'; carta: string; territorio: string; numericas: string[] }
  | { tipo: 'cartaAviao'; carta: string; territorio: string; numericas: string[] }
  | { tipo: 'transportar'; cartas: [string, string]; de: string; para: string; quantidade: number }
  | { tipo: 'descartar'; carta: string }
  | { tipo: 'encerrarFase' }
  | { tipo: 'pegarCartas' }
  | { tipo: 'encerrarVez' }

export type Evento =
  | { tipo: 'preparou'; distribuidor: string; dados: Record<string, number>; centros: Record<string, string[]> }
  | { tipo: 'ocupou'; cor: string; territorios: string[]; exercitos: number }
  | { tipo: 'vez'; cor: string; rodada: number; etapa: Etapa }
  | {
      tipo: 'recebeu'
      cor: string
      territorios: number
      porTerritorios: number
      bonus: Bonus[]
      centros: string[]
      total: number
    }
  | { tipo: 'avioes'; cor: string; quantos: number; base: number }
  | { tipo: 'colocou'; cor: string; territorio: string; quantidade: number }
  | { tipo: 'fase'; cor: string; fase: Fase }
  | { tipo: 'atacou'; cor: string; contra: string; de: string; para: string; dados: ReturnType<typeof comparar> }
  | { tipo: 'conquistou'; cor: string; contra: string; de: string; para: string }
  | { tipo: 'entraram'; cor: string; de: string; para: string; quantidade: number }
  | {
      tipo: 'bombardeou'
      cor: string
      contra: string
      alvo: string
      rodada: number
      antiaereo: number
      abatidos: number
      bombas: number | null
      destruidos: number
      avioes: number
      defesa: number
    }
  | { tipo: 'bombardeioAcabou'; cor: string; alvo: string; sobraram: number; para: 'base' | 'caixa' }
  | { tipo: 'deslocou' | 'voou'; cor: string; de: string; para: string; quantidade: number }
  | { tipo: 'transportou'; cor: string; de: string; para: string; quantidade: number; cartas: string[] }
  | { tipo: 'usouCarta'; cor: string; carta: string; territorio: string; numericas: string[]; como: 'exercito' | 'aviao'; total: number }
  | { tipo: 'descartou'; cor: string; carta: string }
  | { tipo: 'embaralhou' }
  /** `cartas` é segredo de quem pegou. */
  | { tipo: 'pegouCartas'; cor: string; quantas: number; cartas: string[] }
  | { tipo: 'esqueceuCartas'; cor: string }
  | { tipo: 'eliminou'; cor: string; quem: string; cartas: number }
  /** Só o próprio jogador fica sabendo. */
  | { tipo: 'objetivoMudou'; cor: string; motivo: 'eliminada' | 'umTerritorio' }
  | { tipo: 'venceu'; cor: string; motivo: 'objetivo' | 'ultimo' | 'rodadas'; objetivo: string }

export type Nao = { codigo: string; texto: string }
