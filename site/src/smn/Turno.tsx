import { useEffect, useRef, useState } from 'react'
import { ler, type Doc, type Valor } from '../aovivo/documento'
import { aparelho, type Sala } from '../aovivo/sala'
import { equipes, marcar, type Equipe, type Turno } from '../placar/modelo'
import { Confirmar } from '../placar/pecas'
import { SEGUNDOS, type Rodada } from './regras'

function useSegundos(fim: number | null) {
  const [agora, setAgora] = useState(Date.now)
  useEffect(() => {
    if (!fim) return
    setAgora(Date.now())
    const t = setInterval(() => setAgora(Date.now()), 200)
    return () => clearInterval(t)
  }, [fim])
  return fim ? Math.max(0, Math.min(SEGUNDOS, Math.ceil((fim - agora) / 1000))) : SEGUNDOS
}

/** O turno que está acontecendo em outro aparelho. */
export function Assistindo({ doc, es }: { doc: Doc; es: Equipe[] }) {
  const turno = ler<Valor>(doc, 'turno', null) as Turno | null
  const deFora = turno && turno.ap !== aparelho ? turno : null
  const s = useSegundos(deFora?.fim ?? null)
  const e = es.find((x) => x.id === deFora?.eq)
  if (!deFora || !e || !s) return null
  return (
    <p className="assistindo" style={{ ['--equipe' as string]: e.cor }}>
      <b>{s}</b> {e.nome} está jogando
    </p>
  )
}

let som: AudioContext | undefined
/** O navegador só deixa tocar depois de um toque da pessoa. */
export function prepararSom() {
  try {
    som ??= new AudioContext()
    void som.resume()
  } catch {
    // sem som, a tela e a vibração avisam
  }
}
function apitar(vezes: number, tom: number) {
  if (navigator.vibrate) navigator.vibrate(vezes > 1 ? [250, 100, 250] : 40)
  if (!som) return
  for (let i = 0; i < vezes; i++) {
    const o = som.createOscillator()
    const g = som.createGain()
    const t = som.currentTime + i * 0.22
    o.frequency.value = tom
    g.gain.setValueAtTime(0.25, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18)
    o.connect(g).connect(som.destination)
    o.start(t)
    o.stop(t + 0.2)
  }
}

type DoTurno = { sala: Sala; doc: Doc; e: Equipe; r: Rodada; todos: boolean; restam: number; fechar: () => void; desistir: () => void }

export function NoTurno({ sala, doc, e, r, todos, restam, fechar, desistir }: DoTurno) {
  const [fim, setFim] = useState<number | null>(null)
  const [acertos, setAcertos] = useState<string[]>([])
  const [passadas, setPassadas] = useState(0)
  const [perdeu, setPerdeu] = useState(false)
  const s = useSegundos(fim)
  const fase = !fim ? 'antes' : perdeu || s === 0 || restam <= 0 ? 'depois' : 'valendo'
  const mudou = useRef(0)

  useEffect(() => {
    mudou.current = Date.now()
    if (fase !== 'depois') return
    apitar(3, 880)
    sala.escrever({ turno: null })
  }, [fase])
  useEffect(() => {
    if (fase === 'valendo' && s <= 5) apitar(1, 660)
  }, [s])

  /** O botão grande muda de função no mesmo lugar: quem tocou bem na troca queria o botão de antes. */
  const calmo = (f: () => void) => () => {
    if (Date.now() - mudou.current > 600) f()
  }
  const comecar = () => {
    prepararSom()
    const f = Date.now() + SEGUNDOS * 1000
    setFim(f)
    sala.escrever({ turno: { eq: e.id, fim: f, ap: aparelho } })
  }
  /** Em equipe, o ponto é da equipe. Todos contra todos: 1 para quem deu a pista e 1 para quem acertou. */
  const ponto = (quem: string, quanto: 1 | -1) => {
    sala.mudar((d) => {
      const x = marcar(d, e.id, quanto, aparelho)
      return todos ? marcar(x, quem, quanto, aparelho) : x
    })
    setAcertos(quanto > 0 ? [...acertos, quem] : acertos.slice(0, -1))
  }
  const tirar = () => acertos.length && ponto(acertos[acertos.length - 1], -1)

  return (
    <div className="turno" role="dialog" aria-modal="true" aria-label={`Turno: ${e.nome}`} data-fase={fase} style={{ ['--equipe' as string]: e.cor }}>
      <p className="quem">
        <b>{e.nome}</b> {r.nome}
      </p>
      <p className="relogio" role="timer" data-pouco={fase === 'valendo' && s <= 5}>
        {fase === 'depois' ? acertos.length : s}
        {fase === 'depois' && <small>{acertos.length === 1 ? 'carta' : 'cartas'}</small>}
      </p>
      {fase === 'antes' && (
        <>
          <p>{r.lembrete}</p>
          <p className="miudo">{todos ? 'Pegue as suas cartas, olhe a primeira e toque.' : 'Misture o baralho, olhe a primeira carta e toque.'}</p>
          <button className="grande" onClick={comecar}>
            Já!
          </button>
          <button onClick={desistir}>Voltar</button>
        </>
      )}
      {fase === 'valendo' && (
        <>
          {todos ? (
            <div className="quem-acertou">
              <p>Quem acertou?</p>
              {equipes(doc)
                .filter((x) => x.id !== e.id)
                .map((x) => (
                  <button key={x.id} style={{ ['--equipe' as string]: x.cor }} onClick={calmo(() => ponto(x.id, 1))}>
                    {x.nome}
                  </button>
                ))}
            </div>
          ) : (
            <button className="grande" onClick={calmo(() => ponto(e.id, 1))}>
              Acertou
              <small>{acertos.length ? `${acertos.length} até agora` : 'Toque a cada carta'}</small>
            </button>
          )}
          <div className="lado">
            {r.passa ? (
              <button onClick={() => setPassadas(passadas + 1)}>
                {todos ? 'Passou' : 'Passou ou errou'}
                {passadas > 0 && ` (${passadas})`}
              </button>
            ) : (
              <Confirmar nome="Quebrou a regra" certeza="Perde a vez?" acao={() => setPerdeu(true)} />
            )}
            <button disabled={!acertos.length} onClick={tirar}>
              Desfazer
            </button>
          </div>
        </>
      )}
      {fase === 'depois' && (
        <>
          <p role="status">
            {perdeu ? 'Perdeu a vez. Passe o baralho para a esquerda.' : restam <= 0 ? 'Acabaram as cartas da rodada!' : todos ? 'Tempo! Agora é a pessoa à esquerda.' : 'Tempo! Passe o baralho para a esquerda.'}
            {passadas > 0 && restam > 0 && !todos && ' Misture de volta as cartas que ficaram de lado.'}
          </p>
          <div className="lado">
            <button onClick={calmo(tirar)} disabled={!acertos.length}>
              Tirar 1
            </button>
            {!todos && (
              <button onClick={calmo(() => ponto(e.id, 1))} disabled={restam <= 0}>
                Faltou marcar 1
              </button>
            )}
          </div>
          <button className="grande" onClick={calmo(fechar)}>
            Pronto
          </button>
        </>
      )}
    </div>
  )
}
