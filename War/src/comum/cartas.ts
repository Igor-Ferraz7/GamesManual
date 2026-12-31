import cartasJson from '../../war2-base/dados/cartas.json'

export type Carta = {
  id: string
  tipo: 'territorio' | 'continente' | 'numero'
  territorios?: string[]
  centro?: string
  continente?: string
  valor?: number
}
export const cartas = cartasJson as unknown as Carta[]
const porId = new Map(cartas.map((c) => [c.id, c]))
export const carta = (id: string) => porId.get(id)!
