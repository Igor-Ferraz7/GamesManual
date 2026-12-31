import { useState } from 'react'
import sorteio from '../../../war2-base/dados/sorteio-6-jogadores.json'
import { cores, nome, territorio } from '../../comum/tabuleiro'
import { ComMapa } from './pecas'

const doSorteio = sorteio.territorios as Record<string, string[]>
const dono = new Map(Object.entries(doSorteio).flatMap(([cor, ids]) => ids.map((id) => [id, cor] as const)))

/** Toque em uma cor e veja os territórios dela no tabuleiro sorteado. */
export function Tabuleiro() {
  const [cor, setCor] = useState<string | null>(null)
  const escolhida = cores.find((c) => c.id === cor)
  const dela = cor ? doSorteio[cor] : []
  return (
    <ComMapa
      rotulo="Nosso tabuleiro. Toque em um território para ver de quem é"
      aoTocar={(id) => setCor(dono.get(id) ?? null)}
      cor={(id) => {
        const c = cores.find((c) => c.id === dono.get(id))!
        return !cor ? c.territorio : c.id === cor ? c.ficha : '#c9d6d8'
      }}
      fortes={dela}
      nomes={dela}
    >
      <h2>Nosso tabuleiro</h2>
      <div className="cores">
        {cores.map((c) => (
          <button key={c.id} aria-pressed={c.id === cor} onClick={() => setCor(c.id === cor ? null : c.id)}>
            <i style={{ background: c.ficha }} />
            {c.nome}
          </button>
        ))}
      </div>
      {escolhida ? (
        <ul className="linhas-lista">
          {[...dela]
            .sort((a, b) => +territorio(b).centro - +territorio(a).centro)
            .map((id) => (
              <li key={id}>
                {nome(id)}
                <b>{territorio(id).centro ? '2 (Centro)' : '1'}</b>
              </li>
            ))}
        </ul>
      ) : (
        <p>Toque em uma cor, ou em um território, para ver o que é de quem.</p>
      )}
    </ComMapa>
  )
}
