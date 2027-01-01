import { useState } from 'react'
import { cabe, MUSICAS, PRIMEIRA, type Musica } from './regras'

export function Cartao({ m, nova }: { m: Musica; nova?: boolean }) {
  return (
    <div className="cartao" data-nova={nova}>
      <span>{m.artista}</span>
      <b>{m.ano}</b>
      <span>{m.titulo}</span>
    </div>
  )
}

const nomeDoLugar = (linha: Musica[], i: number) =>
  i === 0 ? `Antes de ${linha[0].ano}` : i === linha.length ? `Depois de ${linha[i - 1].ano}` : `Entre ${linha[i - 1].ano} e ${linha[i].ano}`

/** Uma linha do tempo para treinar: escolhe o lugar, vira a carta, fica ou sai. */
export function Linha() {
  const [linha, setLinha] = useState([PRIMEIRA])
  const [i, setI] = useState(0)
  const [acertou, setAcertou] = useState<boolean | null>(null)
  const m = MUSICAS[i]
  const colocar = (lugar: number) => {
    const ok = cabe(linha.map((x) => x.ano), lugar, m.ano)
    setAcertou(ok)
    if (ok) setLinha(linha.toSpliced(lugar, 0, m))
  }
  const mesmoAno = acertou && linha.some((x) => x !== m && x.ano === m.ano)
  return (
    <section id="treinar" className="treino">
      <h2>Treine: onde entra?</h2>
      {m ? (
        <div className="tocando">
          <p className="miudo">
            Música {i + 1} de {MUSICAS.length}
          </p>
          <p>
            <b>{m.titulo}</b> {m.artista}
          </p>
          {acertou === null ? (
            <p>Toque no lugar dela na linha do tempo.</p>
          ) : (
            <p role="status">
              <b data-certo={acertou}>{m.ano}</b>
              {acertou ? 'Lugar certo. A carta é sua.' : 'Lugar errado. A carta vai para a caixa.'}
              {mesmoAno && ' Mesmo ano de outra carta: valia dos dois lados.'}
            </p>
          )}
        </div>
      ) : (
        <p className="pergunta" role="status">
          {linha.length} cartas na linha, contando a inicial. No jogo, vence quem chegar a 10.
        </p>
      )}
      <ol className="linha" aria-label="Linha do tempo">
        {linha.flatMap((x, n) => [
          m && acertou === null && <Lugar key={`l${n}`} nome={nomeDoLugar(linha, n)} tocar={() => colocar(n)} />,
          <li key={x.titulo}>
            <Cartao m={x} nova={acertou === true && x === m} />
          </li>,
        ])}
        {m && acertou === null && <Lugar nome={nomeDoLugar(linha, linha.length)} tocar={() => colocar(linha.length)} />}
      </ol>
      {(!m || acertou !== null) && (
        <button
          onClick={() => {
            setAcertou(null)
            if (m) return setI(i + 1)
            setI(0)
            setLinha([PRIMEIRA])
          }}
        >
          {!m ? 'De novo' : i + 1 < MUSICAS.length ? 'Próxima música' : 'Ver o resultado'}
        </button>
      )}
    </section>
  )
}

const Lugar = ({ nome, tocar }: { nome: string; tocar: () => void }) => (
  <li>
    <button aria-label={nome} onClick={tocar}>
      +
    </button>
  </li>
)
