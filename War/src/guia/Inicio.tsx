import { ler } from '../comum/guardar'
import { BotaoTelaCheia } from './Controles'
import { posicaoDoHash } from './slides'

type Props = {
  abrir: (i: number) => void
  abrirIndice: () => void
  abrirRoteiro: () => void
  verPassos: () => void
}

/** Primeira tela: aprender as regras ou jogar uma partida de teste. */
export function Inicio({ abrir, abrirIndice, abrirRoteiro, verPassos }: Props) {
  const ultima = posicaoDoHash(`#${ler('slide') ?? ''}`)
  return (
    <main className="inicio">
      <header>
        <a className="jogos" href={`${import.meta.env.BASE_URL}../`} aria-label="Escolher outro jogo">
          ← Jogos
        </a>
        <h1>WAR II</h1>
        <BotaoTelaCheia verPassos={verPassos} rotulo />
      </header>

      <section className="porta manual">
        <svg viewBox="0 0 120 80" aria-hidden="true">
          <path d="M60 16C48 6 28 4 8 8v58c20-4 40-2 52 8 12-10 32-12 52-8V8C92 4 72 6 60 16z" fill="#fff" />
          <path d="M60 16v58" stroke="#0F2430" strokeWidth="3" />
          <path d="M20 24c10-1 20 0 28 4M20 37c10-1 20 0 28 4M20 50c10-1 20 0 28 4" stroke="#9FB8C0" strokeWidth="4" fill="none" strokeLinecap="round" />
          <circle cx="86" cy="38" r="13" fill="none" stroke="#0F2430" strokeWidth="4" />
          <path d="M86 19v12M86 45v12M67 38h12M93 38h12" stroke="#0F2430" strokeWidth="4" />
          <circle cx="86" cy="38" r="3.5" fill="#D7352B" />
        </svg>
        <h2>Manual</h2>
        <p>Aprenda as regras e tire dúvidas</p>
        <div className="acoes">
          {ultima > 0 ? (
            <>
              <button className="principal" onClick={() => abrir(ultima)}>
                Continuar na página {ultima + 1}
              </button>
              <button onClick={() => abrir(0)}>Do começo</button>
            </>
          ) : (
            <button className="principal" onClick={() => abrir(0)}>
              Abrir o manual
            </button>
          )}
          <button onClick={() => abrir(posicaoDoHash('#colinha'))}>Colinha</button>
          <button onClick={abrirIndice}>Índice</button>
        </div>
      </section>

      <section className="porta partida">
        <svg viewBox="0 0 120 80" aria-hidden="true">
          <g transform="rotate(-9 38 42)">
            <rect x="14" y="18" width="46" height="46" rx="9" fill="#fff" />
            <g fill="#D7352B">
              <circle cx="26" cy="30" r="5" />
              <circle cx="48" cy="30" r="5" />
              <circle cx="37" cy="41" r="5" />
              <circle cx="26" cy="52" r="5" />
              <circle cx="48" cy="52" r="5" />
            </g>
          </g>
          <g transform="rotate(10 86 40)">
            <rect x="64" y="17" width="44" height="44" rx="9" fill="#F5B81C" />
            <g fill="#0F2430">
              <circle cx="75" cy="28" r="5" />
              <circle cx="86" cy="39" r="5" />
              <circle cx="97" cy="50" r="5" />
            </g>
          </g>
        </svg>
        <h2>Partida de teste</h2>
        <p>Treine as regras contra bots</p>
        <div className="acoes">
          <a className="principal" href={`${import.meta.env.BASE_URL}jogar/`}>
            {ler('partida') ? 'Continuar a partida' : 'Jogar'}
          </a>
          <a href={`${import.meta.env.BASE_URL}jogar/#laboratorio`}>Laboratório</a>
        </div>
      </section>
      <footer>
        <span>Feito por fã, sem vínculo com a Grow</span>
        <button onClick={abrirRoteiro}>Roteiro do apresentador</button>
      </footer>
    </main>
  )
}
