import { useState } from 'react'
import { caminho, continente, entre, fronteira, lista, nome, territorio } from '../../comum/tabuleiro'
import { ComMapa } from './pecas'

const APAGADO = '#c9d6d8'

/** Toque em um: os vizinhos acendem. Toque em outro: é vizinho ou não, e por onde passar. */
export function Fronteiras({ detalhe }: { detalhe?: string }) {
  const [um, setUm] = useState<string | null>(null)
  const [dois, setDois] = useState<string | null>(null)

  const tocar = (id: string) => {
    if (!um || dois) {
      setUm(id)
      setDois(null)
    } else if (id === um) setUm(null)
    else setDois(id)
  }

  const rota = um && dois ? caminho(um, dois) : []
  const acesos = new Set(!um ? [] : dois ? rota : [um, ...territorio(um).vizinhos])

  return (
    <ComMapa
      rotulo="Mapa de fronteiras. Toque em um território"
      foco={detalhe}
      aoTocar={tocar}
      cor={(id) => (um && !acesos.has(id) ? APAGADO : undefined)}
      fortes={[um, dois].filter((x) => x !== null)}
      nomes={[...acesos]}
      trajeto={rota}
    >
      {!um && (
        <>
          <h2>Quem é vizinho?</h2>
          <p>Toque em um território para acender os vizinhos.</p>
          <p>Toque em um segundo para saber se dá para atacar por terra.</p>
        </>
      )}
      {um && !dois && <Um id={um} tocar={tocar} />}
      {um && dois && <Dois a={um} b={dois} rota={rota} limpar={() => (setUm(null), setDois(null))} />}
    </ComMapa>
  )
}

function Um({ id, tocar }: { id: string; tocar: (id: string) => void }) {
  const t = territorio(id)
  const c = continente(t.continente)
  return (
    <>
      <div className="etiqueta" style={{ background: c.cor }}>
        {c.nome}
      </div>
      <h2>{t.nome}</h2>
      {t.centro && <p className="centro-sim">Centro Estratégico</p>}
      <h3>{t.vizinhos.length} vizinhos</h3>
      <div className="fichas">
        {t.vizinhos.map((v) => (
          <button key={v} onClick={() => tocar(v)}>
            {nome(v)}
          </button>
        ))}
      </div>
      <p className="dica">Toque em outro território para comparar.</p>
    </>
  )
}

function Dois({ a, b, rota, limpar }: { a: string; b: string; rota: string[]; limpar: () => void }) {
  const f = fronteira(a, b)
  const meio = entre(a, b)
  return (
    <>
      <h2 className="par">
        {nome(a)} <small>e</small> {nome(b)}
      </h2>
      {f ? (
        <>
          <p className="veredito sim">É vizinho</p>
          <p>
            {f.tipo === 'terra' && 'Os dois encostam.'}
            {f.tipo === 'mar' && 'Pela linha pontilhada.'}
            {f.tipo === 'volta' && 'De ponta a ponta: a linha sai por um lado do mapa e volta pelo outro.'}
          </p>
          {f.conferirNoTabuleiro && <p className="dica">Confira esta no seu tabuleiro.</p>}
        </>
      ) : (
        <>
          <p className="veredito nao">Não é vizinho</p>
          {meio.length ? (
            <p>
              Passe por <b>{lista(meio.map(nome), 'ou')}</b>.
            </p>
          ) : (
            <>
              <p>
                Passe por <b>{lista(rota.slice(1, -1).map(nome))}</b>.
              </p>
              <p className="dica">São {rota.length - 1} passos, no menor caminho.</p>
            </>
          )}
        </>
      )}
      <button className="acao" onClick={limpar}>
        Limpar
      </button>
    </>
  )
}
