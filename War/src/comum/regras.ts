// Regras puras, usadas pelo guia e pelo jogo. Os códigos são os de war2-base/regras/REGRAS.md.
import { continentes, doContinente, territorio } from './tabuleiro'

export type Sorteador = () => number

// EX-1 a EX-3: exércitos no início da vez
export type Bonus = {
  id: string
  nome: string
  tem: number
  total: number
  tipo: 'inteiro' | 'maioria' | null
  exercitos: number
  /** Quantos faltam para o próximo bônus. */
  falta: number
}

export function receber(ids: Iterable<string>) {
  const seus = new Set(ids)
  const porTerritorios = seus.size ? Math.max(3, Math.floor(seus.size / 2)) : 0
  const bonus: Bonus[] = continentes.map((c) => {
    const tem = doContinente(c.id).filter((t) => seus.has(t.id)).length
    const tipo = tem === c.territorios ? 'inteiro' : tem >= c.minimoMaioria ? 'maioria' : null
    return {
      id: c.id,
      nome: c.nome,
      tem,
      total: c.territorios,
      tipo,
      exercitos: tipo === 'inteiro' ? c.bonusInteiro : tipo === 'maioria' ? c.bonusMaioria : 0,
      falta: (tem >= c.minimoMaioria ? c.territorios : c.minimoMaioria) - tem,
    }
  })
  const centros = [...seus].filter((id) => territorio(id).centro)
  const porContinentes = bonus.reduce((s, b) => s + b.exercitos, 0)
  return {
    territorios: seus.size,
    porTerritorios,
    bonus,
    porContinentes,
    centros,
    total: porTerritorios + porContinentes + centros.length,
  }
}

// TE-3 e TE-4: dados de terra
const face = (s: Sorteador) => 1 + Math.floor(s() * 6)
const maiorPrimeiro = (a: number, b: number) => b - a

export function comparar(ataque: number[], defesa: number[]) {
  const a = [...ataque].sort(maiorPrimeiro)
  const d = [...defesa].sort(maiorPrimeiro)
  const pares = a.slice(0, d.length).map((valor, i) => ({
    ataque: valor,
    defesa: d[i],
    // Empate: a defesa ganha.
    vence: valor > d[i] ? ('ataque' as const) : ('defesa' as const),
  }))
  return {
    ataque: a,
    defesa: d,
    pares,
    ataquePerde: pares.filter((p) => p.vence === 'defesa').length,
    defesaPerde: pares.filter((p) => p.vence === 'ataque').length,
  }
}

/** Dados de cada lado: 1 por exército, até 3. No ataque, 1 exército sempre fica. */
export const dadosDeAtaque = (noTerritorio: number) => Math.min(3, noTerritorio - 1)
export const dadosDeDefesa = (exercitos: number) => Math.min(3, exercitos)

export function rolarTerra(noTerritorio: number, defesa: number, s: Sorteador = Math.random) {
  const rolar = (n: number) => Array.from({ length: n }, () => face(s))
  return comparar(rolar(dadosDeAtaque(noTerritorio)), rolar(dadosDeDefesa(defesa)))
}

// AR-3 a AR-7: um dado de cada lado
export const DADO_BOMBA = [0, 0, 0, 1, 2, 3]
export const DADO_ANTIAEREO = [0, 0, 0, 1, 1, 2]

export function rolarAr(avioes: number, defesa: number, s: Sorteador = Math.random) {
  const antiaereo = DADO_ANTIAEREO[face(s) - 1]
  const abatidos = Math.min(antiaereo, avioes)
  const sobram = avioes - abatidos
  // Sem avião, não há dado de bombas.
  const bombas = sobram ? DADO_BOMBA[face(s) - 1] : null
  // AR-5: sempre resta 1 exército.
  const destruidos = Math.min(bombas ?? 0, defesa - 1)
  return { antiaereo, abatidos, bombas, destruidos, avioes: sobram, defesa: defesa - destruidos }
}

// Chances exatas
export type Resultado = { ataquePerde: number; defesaPerde: number; prob: number }

function todasAsFaces(n: number): number[][] {
  if (!n) return [[]]
  return todasAsFaces(n - 1).flatMap((r) => [1, 2, 3, 4, 5, 6].map((f) => [...r, f]))
}

const jogadas = new Map<string, Resultado[]>()
/** Chance de cada resultado de uma jogada, do melhor para o pior para o ataque. */
export function umaJogada(ataque: number, defesa: number): Resultado[] {
  const chave = `${ataque},${defesa}`
  let r = jogadas.get(chave)
  if (!r) {
    const conta = new Map<number, number>()
    const as = todasAsFaces(ataque)
    const ds = todasAsFaces(defesa)
    for (const a of as)
      for (const d of ds) {
        const p = comparar(a, d).defesaPerde
        conta.set(p, (conta.get(p) ?? 0) + 1)
      }
    const pares = Math.min(ataque, defesa)
    r = [...conta]
      .map(([defesaPerde, n]) => ({
        defesaPerde,
        ataquePerde: pares - defesaPerde,
        prob: n / (as.length * ds.length),
      }))
      .sort((x, y) => y.defesaPerde - x.defesaPerde)
    jogadas.set(chave, r)
  }
  return r
}

const conquistas = new Map<string, number>()
/** Chance de conquistar atacando até o fim, com o máximo de dados. */
export function chanceDeConquistar(noTerritorio: number, defesa: number): number {
  if (defesa <= 0) return 1
  if (noTerritorio < 2) return 0
  const chave = `${noTerritorio},${defesa}`
  let p = conquistas.get(chave)
  if (p === undefined) {
    p = umaJogada(dadosDeAtaque(noTerritorio), dadosDeDefesa(defesa)).reduce(
      (s, r) => s + r.prob * chanceDeConquistar(noTerritorio - r.ataquePerde, defesa - r.defesaPerde),
      0,
    )
    conquistas.set(chave, p)
  }
  return p
}

const estragos = new Map<string, number>()
/** Média de exércitos destruídos bombardeando até o fim. */
export function estragoMedio(avioes: number, defesa: number): number {
  if (avioes <= 0 || defesa <= 1) return 0
  const chave = `${avioes},${defesa}`
  let m = estragos.get(chave)
  if (m === undefined) {
    let soma = 0
    let nadaMuda = 0
    for (const tiro of DADO_ANTIAEREO) {
      const sobram = avioes - Math.min(tiro, avioes)
      if (!sobram) continue
      for (const bomba of DADO_BOMBA) {
        const cai = Math.min(bomba, defesa - 1)
        if (!cai && sobram === avioes) nadaMuda += 1 / 36
        else soma += (cai + estragoMedio(sobram, defesa - cai)) / 36
      }
    }
    // Rodadas em que nada acontece só repetem a conta.
    m = soma / (1 - nadaMuda)
    estragos.set(chave, m)
  }
  return m
}
