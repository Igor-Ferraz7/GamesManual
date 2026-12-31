import { useEffect, useState } from 'react'
import { useTelaAcesa } from '../../../War/src/comum/telaCheia'
import { ler, pontos } from '../aovivo/documento'
import { aparelho, novoCodigo, salaDe } from '../aovivo/sala'
import { criar, equipes, lideres, marcar, partidaDe, rodadaDe, total } from './modelo'
import { Confirmar, Continuar, Convite, Entrar, Equipes, Folha, Procurando, salaDoEndereco, Tabela, textoDeVitorias, useSala } from './pecas'

/** Placar para qualquer jogo: quantas rodadas quiser, de 2 a 8 nomes. */
export function Livre() {
  const [codigo, setCodigo] = useState(() => salaDoEndereco())
  useEffect(() => {
    const mudou = () => setCodigo(salaDoEndereco())
    addEventListener('hashchange', mudou)
    return () => removeEventListener('hashchange', mudou)
  }, [])
  const abrir = (c: string | null) => {
    location.hash = c ? `sala=${c}` : ''
    scrollTo(0, 0)
  }
  return codigo ? <Marcador key={codigo} codigo={codigo} sair={() => abrir(null)} /> : <Novo abrir={abrir} />
}

function Novo({ abrir }: { abrir: (c: string) => void }) {
  const [quantos, setQuantos] = useState(2)
  const [menos, setMenos] = useState(false)
  return (
    <main className="novo">
      <h1>Placar</h1>
      <p>Para qualquer jogo: rodada por rodada, em um aparelho ou em vários ao mesmo tempo.</p>
      <Continuar jogo="P" abrir={abrir} />
      <fieldset>
        <legend>Quantas equipes ou pessoas</legend>
        <div className="opcoes">
          {[2, 3, 4, 5, 6, 7, 8].map((n) => (
            <button type="button" key={n} aria-pressed={n === quantos} onClick={() => setQuantos(n)}>
              {n}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>Quem vence</legend>
        <div className="opcoes">
          <button type="button" aria-pressed={!menos} onClick={() => setMenos(false)}>
            Mais pontos
          </button>
          <button type="button" aria-pressed={menos} onClick={() => setMenos(true)}>
            Menos pontos
          </button>
        </div>
      </fieldset>
      <button
        className="forte"
        onClick={() => {
          const c = novoCodigo('P')
          salaDe(c).mudar(() => criar({ modo: 'livre', nomes: Array.from({ length: quantos }, (_, i) => `Equipe ${i + 1}`), menosVence: menos }, aparelho))
          abrir(c)
        }}
      >
        Começar
      </button>
      <Entrar jogo="P" entrar={abrir} />
    </main>
  )
}

function Marcador({ codigo, sair }: { codigo: string; sair: () => void }) {
  const { sala, doc, situacao } = useSala(codigo)
  const [folha, setFolha] = useState<'equipes' | string | null>(null)
  const [valor, setValor] = useState('')
  useTelaAcesa()
  if (!equipes(doc).length) return <Procurando codigo={codigo} situacao={situacao} desistir={sair} />
  const partida = partidaDe(doc)
  const rodada = rodadaDe(doc)
  const frente = lideres(doc, partida)
  const editando = equipes(doc).find((e) => e.id === folha)
  return (
    <main className="placar">
      <div className="topo">
        <h1>Rodada {rodada + 1}</h1>
        <Convite sala={sala} situacao={situacao} />
      </div>
      {ler(doc, 'menosVence', false) && <p className="miudo">Vence quem tiver menos pontos.</p>}
      <ul className="cartoes">
        {equipes(doc).map((e) => {
          const q = pontos(doc, partida, rodada, e.id)
          return (
            <li key={e.id} style={{ ['--equipe' as string]: e.cor }} data-frente={frente.includes(e.id)}>
              <h2>
                {e.nome} <small>{textoDeVitorias(doc, e.id)}</small>
              </h2>
              <output aria-label={`Total: ${e.nome}`}>{total(doc, partida, e.id)}</output>
              <div>
                <button aria-label={`Menos 1: ${e.nome}`} onClick={() => sala.mudar((d) => marcar(d, e.id, -1, aparelho))}>
                  −
                </button>
                <button
                  className="nesta"
                  aria-label={`Digitar os pontos da rodada: ${e.nome}`}
                  onClick={() => {
                    setValor(q ? String(q) : '')
                    setFolha(e.id)
                  }}
                >
                  {q > 0 ? `+${q}` : q}
                  <small>nesta rodada</small>
                </button>
                <button aria-label={`Mais 1: ${e.nome}`} onClick={() => sala.mudar((d) => marcar(d, e.id, 1, aparelho))}>
                  +1
                </button>
                <button aria-label={`Mais 5: ${e.nome}`} onClick={() => sala.mudar((d) => marcar(d, e.id, 5, aparelho))}>
                  +5
                </button>
              </div>
            </li>
          )
        })}
      </ul>
      <div className="lado">
        {rodada > 0 && <button onClick={() => sala.escrever({ [`rodada/${partida}`]: rodada - 1 })}>‹ Rodada {rodada}</button>}
        <button className="forte" onClick={() => sala.escrever({ [`rodada/${partida}`]: rodada + 1 })}>
          Rodada {rodada + 2} ›
        </button>
      </div>
      <Tabela doc={doc} />
      <div className="lado">
        <button onClick={() => setFolha('equipes')}>Nomes</button>
        <Confirmar nome="Nova partida" certeza="Zerar os pontos?" acao={() => sala.escrever({ partida: partida + 1 })} />
        <button onClick={sair}>Outro placar</button>
      </div>
      {folha === 'equipes' && (
        <Folha titulo="Nomes" fechar={() => setFolha(null)}>
          <Equipes sala={sala} doc={doc} chama="Equipe" />
        </Folha>
      )}
      {editando && (
        <Folha titulo={`${editando.nome}, rodada ${rodada + 1}`} fechar={() => setFolha(null)}>
          <form
            className="digitar"
            onSubmit={(ev) => {
              ev.preventDefault()
              const novo = Math.trunc(Number(valor.replace(',', '.')))
              if (Number.isFinite(novo) && Math.abs(novo) < 1e6) sala.mudar((d) => marcar(d, editando.id, novo - pontos(d, partida, rodada, editando.id), aparelho))
              setFolha(null)
            }}
          >
            <input autoFocus aria-label="Pontos" type="number" step="1" value={valor} onChange={(ev) => setValor(ev.target.value)} />
            <button className="forte">Guardar</button>
          </form>
        </Folha>
      )}
    </main>
  )
}
