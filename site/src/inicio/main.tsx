import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Atualizacao } from '../../../War/src/comum/Atualizacao'
import '../estilo.css'
import { Entrar } from '../placar/pecas'
import { JOGOS, type Jogo } from './jogos'

const base = import.meta.env.BASE_URL

function Desenho({ cor }: { cor: Jogo['cor'] }) {
  if (cor === 'mar')
    return (
      <svg viewBox="0 0 320 164" aria-hidden="true">
        <g fill="#0b2c40" strokeWidth="3" strokeLinejoin="round">
          <path stroke="#ffcf4a" d="M18 34l46-16 38 10 12 26-24 14-8 26-22-4-8-22-30-10z" />
          <path stroke="#5be37d" d="M78 100l28 4 12 18-16 34-18 6-12-34z" />
          <path stroke="#7db4ff" d="M142 26l34-12 22 14-4 22-28 12-26-10z" />
          <path stroke="#ff8a5b" d="M150 74l40-6 18 20-10 34-20 24-18-28-16-22z" />
          <path stroke="#c78bff" d="M208 20l66-10 38 20-6 36-34 28-30-12-28-24-12-18z" />
          <path stroke="#ff6f91" d="M262 112l30-6 18 16-14 20-32-4z" />
        </g>
        <g fill="none" stroke="#fff" strokeWidth="2.5" strokeDasharray="1 7" strokeLinecap="round">
          <path d="M92 48Q118 24 152 38M178 96Q214 92 240 52" />
        </g>
        <g fill="#fff">
          <circle cx="92" cy="48" r="5" />
          <circle cx="178" cy="96" r="5" />
          <path d="M240 41l8 11-8 11-8-11z" fill="#ff4d6d" />
        </g>
      </svg>
    )
  if (cor === 'disco')
    return (
      <svg viewBox="0 0 320 164" aria-hidden="true">
        <path stroke="#fbf6ea" strokeWidth="4" strokeLinecap="round" d="M8 140h304" />
        <g stroke="#fbf6ea" strokeWidth="4" strokeLinecap="round">
          <path d="M44 132v16M276 132v16" />
        </g>
        <rect x="8" y="48" width="72" height="72" rx="12" fill="#5be3b5" />
        <rect x="240" y="48" width="72" height="72" rx="12" fill="#8fbcff" />
        <g fill="#1b1230" fontFamily="inherit" fontWeight="800" fontSize="25" textAnchor="middle">
          <text x="44" y="93">1975</text>
          <text x="276" y="93">2011</text>
        </g>
        <circle cx="160" cy="68" r="62" fill="#1b1230" />
        <g fill="none" stroke="#6b5a94" strokeWidth="2">
          <circle cx="160" cy="68" r="52" />
          <circle cx="160" cy="68" r="43" />
          <circle cx="160" cy="68" r="34" />
        </g>
        <circle cx="160" cy="68" r="24" fill="#ffd23f" />
        <text x="160" y="78" fill="#1b1230" fontFamily="inherit" fontWeight="800" fontSize="28" textAnchor="middle">
          ?
        </text>
      </svg>
    )
  return (
    <svg viewBox="0 -12 320 164" aria-hidden="true">
      <path fill="#5be3b5" d="M16 22h124a14 14 0 0 1 14 14v44a14 14 0 0 1-14 14H62l-22 24v-24H16A14 14 0 0 1 2 80V36a14 14 0 0 1 14-14z" />
      <path fill="#ffd23f" d="M184 40h48a12 12 0 0 1 12 12v30a12 12 0 0 1-12 12h-18l-16 18V94h-14a12 12 0 0 1-12-12V52a12 12 0 0 1 12-12z" />
      <path fill="#ff5fa2" d="M276 62h24a10 10 0 0 1 10 10v14a10 10 0 0 1-10 10h-6l-10 12V96h-8a10 10 0 0 1-10-10V72a10 10 0 0 1 10-10z" />
      <g stroke="#1b1230" strokeWidth="8" strokeLinecap="round">
        <path d="M26 46h52M94 46h34M26 68h28M70 68h52" />
        <path d="M190 67h36" />
        <path d="M288 79h.1" />
      </g>
    </svg>
  )
}

function Inicio() {
  return (
    <div className="site inicio">
      <header>
        <h1>O que vamos jogar?</h1>
      </header>
      <main>
        <ul className="jogos">
          {JOGOS.map((j) => (
            <li key={j.nome} className="jogo" data-cor={j.cor}>
              <Desenho cor={j.cor} />
              <h2>{j.nome}</h2>
              <p>{j.resumo}</p>
              <p className="miudo">{j.pessoas}</p>
              <div className="acoes">
                {j.acoes.map((a) => (
                  <a key={a.para} href={base + a.para}>
                    {a.nome}
                  </a>
                ))}
              </div>
            </li>
          ))}
        </ul>
        <section className="placares">
          <div>
            <h2>Placar para qualquer jogo</h2>
            <p>Rodada por rodada, de 2 a 8 equipes. Cada uma pode marcar no próprio celular.</p>
            <a className="forte" href={`${base}placar/`}>
              Abrir um placar
            </a>
          </div>
          <Entrar entrar={(c) => (location.href = `${base}${c[0] === 'S' ? 'say-my-name' : 'placar'}/#sala=${c}`)} />
        </section>
      </main>
      <footer>
        <p>Feito por fã, sem vínculo com as editoras dos jogos.</p>
      </footer>
      <Atualizacao />
    </div>
  )
}

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <Inicio />
  </StrictMode>,
)
