import { useEffect, useRef, useState } from 'react'
import { gravar, ler } from '../../comum/guardar'
import { CENARIOS, type Cenario } from '../cenarios/laboratorio'
import type { Estado, Evento, Nao } from '../motor/tipos'

const feitos = () => (ler('laboratorio') ?? '').split(',').filter(Boolean)

export function Laboratorio({ abrir, voltar }: { abrir: (c: Cenario) => void; voltar: () => void }) {
  const prontos = feitos()
  return (
    <main className="configurar laboratorio">
      <header>
        <button className="voltar" onClick={voltar}>
          ‹ Partida
        </button>
        <h1>Laboratório de regras</h1>
      </header>
      <p className="dica">Situações prontas, de 1 a 3 minutos. Dá para desfazer tudo, até os dados.</p>
      <ol className="cenarios">
        {CENARIOS.map((c, i) => (
          <li key={c.id}>
            <button onClick={() => abrir(c)}>
              <b data-ok={prontos.includes(c.id)}>{prontos.includes(c.id) ? '✓' : i + 1}</b>
              <span>
                {c.nome}
                <small>{c.resumo}</small>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </main>
  )
}

type Props = {
  cenario: Cenario
  estado: Estado
  eventos: Evento[]
  negadas: Nao[]
  aberta: boolean
  /** Dados rolando ou outro cartão na frente: o "Conseguiu" espera. */
  pausada: boolean
  abrir: (sim: boolean) => void
  verGuia: (slide: string) => void
  sair: () => void
  proximo?: () => void
}

/** A tarefa do cenário. Passo feito continua feito, mesmo depois de Desfazer. */
export function Tarefa({ cenario: c, estado: e, eventos, negadas, aberta, pausada, abrir, verGuia, sair, proximo }: Props) {
  const [feito, setFeito] = useState(0)
  const [festejou, setFestejou] = useState(false)
  const abriu = useRef(0)
  const acabou = feito === c.passos.length

  useEffect(() => {
    let n = feito
    while (n < c.passos.length && c.passos[n].feito({ e, eventos, negadas })) n++
    if (n !== feito) setFeito(n)
  }, [e, eventos, negadas, feito])

  useEffect(() => {
    if (!acabou || festejou || pausada) return
    // Tempo de ver a última jogada no mapa.
    const t = setTimeout(() => {
      setFestejou(true)
      gravar('laboratorio', [...new Set([...feitos(), c.id])].join())
      abrir(true)
    }, 1100)
    return () => clearTimeout(t)
  }, [acabou, festejou, pausada])

  useEffect(() => {
    if (aberta) abriu.current = Date.now()
  }, [aberta])

  if (!aberta)
    return acabou || pausada ? null : (
      <p className="passo" aria-live="polite">
        <b>{feito + 1}</b>
        {c.passos[feito].texto}
      </p>
    )
  // Pode aparecer embaixo do dedo: espera um instante antes de aceitar toque.
  const pronto = (f: () => void) => () => Date.now() - abriu.current > 350 && f()
  return (
    <div className="aula" role="dialog" aria-modal="true" aria-label="Tarefa">
      <div>
        <h2>{acabou ? 'Conseguiu!' : c.nome}</h2>
        <p>{acabou ? c.aprendeu : c.conta}</p>
        {!acabou && (
          <ol className="passos">
            {c.passos.map((p, i) => (
              <li key={p.texto} data-ok={i < feito} aria-current={i === feito ? 'step' : undefined}>
                <b>{i < feito ? '✓' : i + 1}</b>
                {p.texto}
              </li>
            ))}
          </ol>
        )}
        <div className="lado-a-lado">
          {acabou && proximo ? (
            <button className="laranja" onClick={pronto(proximo)}>
              Próximo cenário
            </button>
          ) : (
            <button className="laranja" onClick={pronto(() => abrir(false))}>
              {acabou ? 'Continuar aqui' : feito ? 'Continuar' : 'Começar'}
            </button>
          )}
          <button className="aco" onClick={pronto(() => verGuia(c.slide))}>
            Ver no guia
          </button>
        </div>
        <div className="mais">
          {acabou && proximo && <button onClick={pronto(() => abrir(false))}>Continuar aqui</button>}
          <button onClick={pronto(sair)}>Ver todos os cenários</button>
        </div>
      </div>
    </div>
  )
}
