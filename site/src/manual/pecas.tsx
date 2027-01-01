import { useState } from 'react'

// Peças que os manuais dividem.
export type Pergunta = { rodada: string; carta?: string; pergunta: string; pode: boolean; porque: string }

export function Duvida({ p, children }: { p: string; children: string }) {
  return (
    <details>
      <summary>{p}</summary>
      <p>{children}</p>
    </details>
  )
}

export function PodeOuNao({ perguntas }: { perguntas: Pergunta[] }) {
  const [i, setI] = useState(0)
  const [resposta, setResposta] = useState<boolean | null>(null)
  const [certas, setCertas] = useState(0)
  const p = perguntas[i]
  if (!p)
    return (
      <section id="treino" className="treino">
        <h2>Pode ou não pode?</h2>
        <p className="pergunta" role="status">
          {certas} de {perguntas.length} certas
        </p>
        <button
          onClick={() => {
            setI(0)
            setCertas(0)
          }}
        >
          De novo
        </button>
      </section>
    )
  const responder = (r: boolean) => {
    setResposta(r)
    if (r === p.pode) setCertas(certas + 1)
  }
  return (
    <section id="treino" className="treino">
      <h2>Pode ou não pode?</h2>
      <p className="miudo">
        {i + 1} de {perguntas.length}, {p.rodada}
        {p.carta && (
          <>
            . A carta é <b>{p.carta}</b>
          </>
        )}
      </p>
      <p className="pergunta">{p.pergunta}</p>
      {resposta === null ? (
        <div className="lado">
          <button onClick={() => responder(true)}>Pode</button>
          <button onClick={() => responder(false)}>Não pode</button>
        </div>
      ) : (
        <>
          <p role="status">
            <b data-certo={resposta === p.pode}>{resposta === p.pode ? 'Isso.' : p.pode ? 'Pode, sim.' : 'Não pode.'}</b> {p.porque}
          </p>
          <button
            onClick={() => {
              setResposta(null)
              setI(i + 1)
            }}
          >
            {i + 1 < perguntas.length ? 'Próxima' : 'Ver o resultado'}
          </button>
        </>
      )}
    </section>
  )
}
