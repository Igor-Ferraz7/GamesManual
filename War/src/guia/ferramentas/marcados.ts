import { useSyncExternalStore } from 'react'

// Territórios e objetivo que a pessoa marcou. Fica só na memória desta aba:
// não vai para o endereço, não é enviado e some ao fechar.
type Marcas = { ids: ReadonlySet<string>; objetivo: string | null; minhaCor: boolean }

let marcas: Marcas = { ids: new Set(), objetivo: null, minhaCor: false }
const ouvintes = new Set<() => void>()

function mudar(novo: Partial<Marcas>) {
  marcas = { ...marcas, ...novo }
  ouvintes.forEach((f) => f())
}

export const marcar = (ids: Iterable<string>) => mudar({ ids: new Set(ids) })
export const escolherObjetivo = (objetivo: string | null) => mudar({ objetivo, minhaCor: false })
export const eMinhaCor = (minhaCor: boolean) => mudar({ minhaCor })
export function alternar(id: string) {
  const ids = new Set(marcas.ids)
  if (!ids.delete(id)) ids.add(id)
  mudar({ ids })
}

export const useMarcas = () =>
  useSyncExternalStore(
    (f) => {
      ouvintes.add(f)
      return () => ouvintes.delete(f)
    },
    () => marcas,
  )
