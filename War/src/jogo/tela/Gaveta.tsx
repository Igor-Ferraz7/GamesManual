import { useState } from 'react'
import { avioes, em, exercitos, o, plural } from '../../comum/artigos'
import { carta } from '../../comum/cartas'
import { condicoes } from '../../comum/objetivos'
import { alternarTelaCheia, temTelaCheia, useTelaCheia } from '../../comum/telaCheia'
import { caixa as contorno, continente, nome, territorio } from '../../comum/tabuleiro'
import { caixa, dele, jogador, nomeDaCor, objetivoAtual, objetivoPorId } from '../motor/estado'
import { valorDasCartas } from '../motor/porQueNao'
import type { Acao, Estado } from '../motor/tipos'
import { nomeDaCarta, type Linha } from '../professor/diario'
import { Avatar, VIVA } from './Peca'
import { Explicacao, Vistas } from './Professor'
import { MECANICAS, licaoDoCodigo } from '../professor/licoes'
import { mecanicasVistas, type Ritmo } from './usePartida'

export type Aba = 'cartas' | 'objetivo' | 'diario' | 'mesa' | 'vistas'
const TITULO: Record<Aba, string> = { cartas: 'Minhas cartas', objetivo: 'Meu objetivo', diario: 'Diário', mesa: 'Partida', vistas: 'Mecânicas vistas' }

type Props = {
  aba: Aba
  estado: Estado
  eu: string
  diario: Linha[]
  ritmo: Ritmo
  mudarRitmo: (r: Ritmo) => void
  fazer: (a: Acao) => void
  transportar: (cartas: [string, string], de: string, para: string) => void
  professor: boolean
  mudarProfessor: (liga: boolean) => void
  verGuia: (slide: string) => void
  irPara: (aba: Aba) => void
  sair: () => void
  fechar: () => void
}

export function Gaveta(p: Props) {
  return (
    <aside className="gaveta" aria-label={TITULO[p.aba]}>
      <header>
        <h2>{TITULO[p.aba]}</h2>
        <button aria-label="Fechar" onClick={p.fechar}>
          ×
        </button>
      </header>
      <div className="rolagem">
        {p.aba === 'cartas' && <Cartas {...p} />}
        {p.aba === 'objetivo' && <Objetivo {...p} />}
        {p.aba === 'diario' && <Diario {...p} />}
        {p.aba === 'mesa' && <Mesa {...p} />}
        {p.aba === 'vistas' && <Vistas verGuia={p.verGuia} />}
      </div>
    </aside>
  )
}

/** O desenho dos territórios da carta, com o Centro marcado. */
function Silhuetas({ ids }: { ids: string[] }) {
  const cs = ids.map(contorno)
  const maior = Math.max(...cs.map((c) => Math.max(c.x1 - c.x0, c.y1 - c.y0)))
  return (
    <span className="silhuetas" aria-hidden="true">
      {ids.map((id, i) => {
        const { x0, x1, y0, y1 } = cs[i]
        const lado = Math.max(x1 - x0, y1 - y0, maior * 0.55)
        return (
          <svg key={id} viewBox={`${(x0 + x1 - lado) / 2} ${(y0 + y1 - lado) / 2} ${lado} ${lado}`}>
            <path d={territorio(id).path} fill={continente(territorio(id).continente).cor} />
          </svg>
        )
      })}
    </span>
  )
}

/** Marque cartas e veja o que elas permitem. Quem julga é o motor. */
function Cartas({ estado, eu, fazer, transportar }: Props) {
  const mao = jogador(estado, eu).cartas
  const [marcadas, setMarcadas] = useState<string[]>([])
  const validas = marcadas.filter((c) => mao.includes(c))
  const terras = validas.filter((c) => carta(c).tipo !== 'numero')
  const numericas = validas.filter((c) => carta(c).tipo === 'numero')
  const meu = (t: string) => estado.casas[t].dono === eu
  const total = valorDasCartas(numericas)

  if (!mao.length)
    return (
      <>
        <p>Nenhuma carta ainda.</p>
        <p className="dica">Conquiste pelo menos 1 território na sua vez e pegue 3 no fim.</p>
      </>
    )

  const rotas =
    terras.length === 2 && !numericas.length
      ? carta(terras[0]).territorios!.flatMap((a) =>
          carta(terras[1])
            .territorios!.filter((b) => a !== b && meu(a) && meu(b))
            .flatMap((b): [string, string][] => [
              [a, b],
              [b, a],
            ]),
        )
      : []

  return (
    <>
      <ul className="mao">
        {mao.map((c) => {
          const x = carta(c)
          return (
            <li key={c}>
              <button
                aria-pressed={validas.includes(c)}
                data-tipo={x.tipo}
                onClick={() => setMarcadas(validas.includes(c) ? validas.filter((y) => y !== c) : [...validas, c])}
              >
                {x.territorios && <Silhuetas ids={x.territorios} />}
                {nomeDaCarta(c)}
                {x.tipo === 'continente' && <small>1 território de lá</small>}
              </button>
            </li>
          )
        })}
      </ul>
      {!validas.length && <p className="dica">Toque nas cartas que quer usar juntas.</p>}
      {validas.length > 0 && !terras.length && <p className="dica">Número sozinho não vale. Junte com uma carta de território.</p>}
      {terras.length === 1 && (
        <ul className="usos">
          {carta(terras[0]).territorios!.map((t) => (
            <li key={t}>
              <button
                style={{ borderColor: VIVA[estado.casas[t].dono!] }}
                onClick={() => fazer({ tipo: meu(t) ? 'cartaExercito' : 'cartaAviao', carta: terras[0], territorio: t, numericas })}
              >
                {meu(t) ? `${exercitos(total)} ${em(t)}` : `${avioes(total)} contra ${o(t)}`}
                <small>{meu(t) ? 'É seu' : `Do ${nomeDaCor(estado.casas[t].dono!)}, com ${estado.casas[t].exercitos}`}</small>
              </button>
            </li>
          ))}
        </ul>
      )}
      {terras.length === 2 && (
        <>
          {rotas.length > 0 && <h3>Transporte entre territórios seus</h3>}
          <ul className="usos">
            {rotas.map(([a, b]) => (
              <li key={a + b}>
                <button style={{ borderColor: VIVA[eu] }} onClick={() => transportar([terras[0], terras[1]], a, b)}>
                  {nome(a)} → {nome(b)}
                  <small>
                    {exercitos(estado.casas[a].exercitos)} {em(a)}
                  </small>
                </button>
              </li>
            ))}
          </ul>
          {!rotas.length && (
            <p className="dica">{numericas.length ? 'Transporte usa só 2 cartas de território, sem números.' : 'Para transportar, as 2 cartas precisam ser de territórios seus.'}</p>
          )}
        </>
      )}
      {terras.length > 2 && <p className="dica">São no máximo 2 territórios juntos, para transporte.</p>}
      {validas.length === 1 && (
        <button className="discreto" onClick={() => fazer({ tipo: 'descartar', carta: validas[0] })}>
          Descartar esta carta
        </button>
      )}
    </>
  )
}

function Objetivo({ estado, eu }: Props) {
  const vale = objetivoAtual(estado, eu)
  const original = objetivoPorId(jogador(estado, eu).objetivo)
  const cs = vale.tipo === 'destruir' ? [] : condicoes(vale, dele(estado, eu), (id) => estado.casas[id].exercitos)
  return (
    <>
      <p className="grande">{vale.texto}</p>
      {original.id !== vale.id && (
        <p className="dica">
          A carta diz “{original.texto}” {original.cor === eu ? 'É a sua cor' : 'Essa cor já saiu'}, então vale 24 territórios.
        </p>
      )}
      {vale.tipo === 'destruir' && (
        <p>
          O {nomeDaCor(vale.cor!)} tem {plural(dele(estado, vale.cor!).length, 'território', 'territórios')}. O último tem que ser conquistado por você.
        </p>
      )}
      <ul className="lista">
        {cs.map((c) => (
          <li key={c.texto} data-ok={!c.falta}>
            <span>{c.texto}</span>
            <b>{c.falta ? `faltam ${c.falta}` : '✓'}</b>
          </li>
        ))}
      </ul>
    </>
  )
}

/** Tocar na linha explica a regra dela. */
function Diario({ diario, verGuia }: Props) {
  const [aberta, setAberta] = useState<number | null>(null)
  return (
    <ol className="diario">
      {diario
        .slice(-150)
        .reverse()
        .map((l, i) => {
          const n = diario.length - i
          const regra = licaoDoCodigo(l.codigo)
          return (
            <li key={n} data-destaque={l.destaque}>
              <i style={{ background: l.cor ? VIVA[l.cor] : 'transparent' }} />
              <button aria-expanded={aberta === n} onClick={() => setAberta(aberta === n ? null : n)}>
                {l.texto}
              </button>
              {aberta === n && regra && <Explicacao l={regra} verGuia={verGuia} />}
            </li>
          )
        })}
    </ol>
  )
}

function Mesa({ estado, eu, ritmo, mudarRitmo, professor, mudarProfessor, irPara, sair }: Props) {
  const cheia = useTelaCheia()
  return (
    <>
      <ul className="jogadores">
        {estado.jogadores.map((j) => {
          const ids = dele(estado, j.cor)
          return (
            <li key={j.cor} data-fora={!j.vivo}>
              <Avatar cor={j.cor} />
              <span>
                <b>{j.cor === eu ? 'Você' : nomeDaCor(j.cor)}</b>
                <small>
                  {j.vivo
                    ? `${plural(ids.length, 'território', 'territórios')}, ${plural(ids.filter((t) => territorio(t).centro).length, 'Centro', 'Centros')}. Base: ${avioes(j.base)}, caixa: ${caixa(estado, j.cor)}. ${plural(j.cartas.length, 'carta', 'cartas')}`
                    : `Eliminado pelo ${nomeDaCor(j.eliminadoPor!)}`}
                </small>
              </span>
            </li>
          )
        })}
      </ul>
      <button className="discreto" onClick={() => irPara('vistas')}>
        Mecânicas vistas: {mecanicasVistas().length} de {MECANICAS.length}
      </button>
      <button className="discreto" aria-pressed={professor} onClick={() => mudarProfessor(!professor)}>
        Professor: {professor ? 'ligado' : 'desligado'}
      </button>
      <button className="discreto" onClick={() => mudarRitmo(ritmo === 'normal' ? 'rapido' : 'normal')}>
        Bots: {ritmo === 'normal' ? 'velocidade normal' : 'rápidos'}
      </button>
      {temTelaCheia && (
        <button className="discreto" onClick={alternarTelaCheia}>
          {cheia ? 'Sair da tela cheia' : 'Tela cheia'}
        </button>
      )}
      <a className="discreto" href={`${import.meta.env.BASE_URL}#/s/colinha`}>
        Abrir a Colinha do manual
      </a>
      <button className="discreto" onClick={sair}>
        Sair da partida
      </button>
      <p className="dica">A partida fica guardada neste aparelho.</p>
    </>
  )
}
