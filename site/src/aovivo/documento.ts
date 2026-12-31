// O placar como um conjunto de casas independentes. Cada aparelho tem a cópia inteira, e juntar duas
// cópias dá sempre o mesmo resultado, em qualquer ordem. Por isso ninguém apaga o ponto de ninguém.
export type Valor = string | number | boolean | null | { [k: string]: Valor }
/** Valor, relógio (quantas mudanças já foram vistas) e o aparelho que escreveu. */
export type Casa = [Valor, number, string]
export type Doc = Record<string, Casa>

const maisNova = (a: Casa, b: Casa) => (a[1] !== b[1] ? a[1] > b[1] : a[2] > b[2])

const relogio = (d: Doc) => Object.values(d).reduce((m, c) => Math.max(m, c[1]), 0)

export function escrever(d: Doc, mudancas: Record<string, Valor>, aparelho: string): Doc {
  const agora = relogio(d) + 1
  const r = { ...d }
  for (const [k, v] of Object.entries(mudancas)) r[k] = [v, agora, aparelho]
  return r
}

export function juntar(a: Doc, b: Doc): Doc {
  let r = a
  for (const [k, c] of Object.entries(b))
    if (!r[k] || maisNova(c, r[k])) {
      if (r === a) r = { ...a }
      r[k] = c
    }
  return r
}

/** `a` sabe de alguma coisa que `b` ainda não sabe? */
export const temNovidade = (a: Doc, b: Doc) => juntar(b, a) !== b

export const ler = <T extends Valor>(d: Doc, chave: string, padrao: T): T => (d[chave] ? (d[chave][0] as T) : padrao)

/** Dado de fora: só entra o que tem a forma certa. */
export function conferir(x: unknown): Doc | null {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return null
  const pares = Object.entries(x)
  if (pares.length > 5000) return null
  for (const [, c] of pares)
    if (!Array.isArray(c) || c.length !== 3 || !Number.isSafeInteger(c[1]) || c[1] < 0 || typeof c[2] !== 'string') return null
  return x as Doc
}

// Pontos: cada aparelho soma na própria casa, e o total é a soma de todas.
export const chaveDePontos = (partida: number, rodada: number, equipe: string, aparelho: string) => `p/${partida}/${rodada}/${equipe}/${aparelho}`

export function pontos(d: Doc, partida: number, rodada: number, equipe: string) {
  const inicio = `p/${partida}/${rodada}/${equipe}/`
  let s = 0
  for (const k in d) if (k.startsWith(inicio)) s += Number(d[k][0]) || 0
  return s
}

export function somar(d: Doc, partida: number, rodada: number, equipe: string, quanto: number, aparelho: string): Doc {
  const k = chaveDePontos(partida, rodada, equipe, aparelho)
  return escrever(d, { [k]: ler(d, k, 0) + quanto }, aparelho)
}
