import continentesJson from '../../war2-base/dados/continentes.json'
import coresJson from '../../war2-base/dados/cores.json'
import fronteirasJson from '../../war2-base/dados/fronteiras.json'
import territoriosJson from '../../war2-base/dados/territorios.json'

export type Territorio = (typeof territoriosJson)[number]
export type Continente = (typeof continentesJson)[number]
export type Cor = (typeof coresJson)[number]
export type Fronteira = {
  a: string
  b: string
  tipo: string
  de?: number[]
  ate?: number[]
  conferirNoTabuleiro: boolean
}

export const territorios: Territorio[] = territoriosJson
export const continentes: Continente[] = continentesJson
export const cores: Cor[] = coresJson
export const fronteiras: Fronteira[] = fronteirasJson

const porId = new Map(territorios.map((t) => [t.id, t]))
export const territorio = (id: string) => porId.get(id)!
export const nome = (id: string) => territorio(id).nome
export const continente = (id: string) => continentes.find((c) => c.id === id)!
export const doContinente = (id: string) => territorios.filter((t) => t.continente === id)

export const fronteira = (a: string, b: string) =>
  fronteiras.find((f) => (f.a === a && f.b === b) || (f.a === b && f.b === a))

/** Menor caminho por terra e linhas pontilhadas, com as duas pontas. */
export function caminho(de: string, ate: string): string[] {
  const veio = new Map<string, string | null>([[de, null]])
  const fila = [de]
  for (const atual of fila) {
    if (atual === ate) break
    for (const v of territorio(atual).vizinhos)
      if (!veio.has(v)) {
        veio.set(v, atual)
        fila.push(v)
      }
  }
  const volta: string[] = []
  for (let p: string | null | undefined = ate; p; p = veio.get(p)) volta.unshift(p)
  return volta
}

/** Quem encosta nos dois: por onde dá para passar quando falta um passo só. */
export const entre = (a: string, b: string) =>
  territorio(a).vizinhos.filter((v) => territorio(v).vizinhos.includes(b))

/** "França", "França ou Polônia", "Aral, Índia ou China". */
export const lista = (itens: string[], fim = 'e') =>
  itens.length < 2 ? (itens[0] ?? '') : `${itens.slice(0, -1).join(', ')} ${fim} ${itens.at(-1)}`

export type Caixa = { x0: number; y0: number; x1: number; y1: number }

const caixas = new Map<string, Caixa>()
/** Retângulo do território, nas unidades do mapa. */
export function caixa(id: string): Caixa {
  let c = caixas.get(id)
  if (!c) {
    c = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }
    for (const [, x, y] of territorio(id).path.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)) {
      c.x0 = Math.min(c.x0, +x)
      c.x1 = Math.max(c.x1, +x)
      c.y0 = Math.min(c.y0, +y)
      c.y1 = Math.max(c.y1, +y)
    }
    caixas.set(id, c)
  }
  return c
}
