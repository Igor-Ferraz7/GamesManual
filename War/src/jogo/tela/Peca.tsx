import type { ReactNode } from 'react'
import { cores } from '../../comum/tabuleiro'

// Cor nunca é a única pista: cada jogador tem a sua forma. Todas cabem em um raio de 10.
const FORMA: Record<string, string> = {
  azul: 'M10 0A10 10 0 1 1-10 0 10 10 0 1 1 10 0z',
  vermelho: 'M0-12.5L12.5 0 0 12.5-12.5 0z',
  branco: 'M-9-9H9V9H-9z',
  preto: 'M-5.5-10H5.5L11 0 5.5 10H-5.5L-11 0z',
  verde: 'M-10-9H10V2L0 12-10 2z',
  amarelo: 'M0-12L10.5-2.5V9.5H-10.5V-2.5z',
}
export const NOME_DA_FORMA: Record<string, string> = {
  azul: 'círculo',
  vermelho: 'losango',
  branco: 'quadrado',
  preto: 'hexágono',
  verde: 'escudo',
  amarelo: 'casa',
}

/** Mistura duas cores: 0 é a primeira, 1 é a segunda. */
export const misturar = (a: string, b: string, quanto: number) =>
  '#' +
  [1, 3, 5]
    .map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - quanto) + parseInt(b.slice(i, i + 2), 16) * quanto))
    .map((n) => n.toString(16).padStart(2, '0'))
    .join('')

export const MAR = '#0a1033'
/** Cor viva, de território aceso no mar escuro. */
export const VIVA: Record<string, string> = {
  azul: '#1f8ff2',
  vermelho: '#ee2a3a',
  branco: '#e4e9f0',
  preto: '#59616f',
  verde: '#1fb53c',
  amarelo: '#ffc61a',
}
const claras = new Set(['branco', 'amarelo'])
const tons = (f: (viva: string) => string) => Object.fromEntries(cores.map((c) => [c.id, f(VIVA[c.id])]))
export const LADO = tons((v) => misturar(v, '#050818', 0.62))
export const APAGADA = tons((v) => misturar(v, '#1a2145', 0.66))
const PEAO = tons((v) => misturar(v, '#050818', 0.3))
const LUZ = tons((v) => misturar(v, '#ffffff', 0.45))
PEAO.branco = '#c6ceda'
PEAO.preto = '#272b34'

/** Peão do jogador, em relevo, com um número dentro. Para usar em SVG. */
export function Peca({ cor, numero }: { cor: string; numero?: number | string }) {
  return (
    <>
      <path d={FORMA[cor]} transform="translate(0 3)" fill={LADO[cor]} stroke="#050818" strokeWidth="1.6" strokeLinejoin="round" />
      <path d={FORMA[cor]} fill={PEAO[cor]} stroke={LUZ[cor]} strokeWidth="1.3" strokeLinejoin="round" />
      {numero !== undefined && (
        <text className="numero-da-peca" y="4.8" fontSize={`${numero}`.length > 2 ? 10.5 : 14} style={{ fill: claras.has(cor) ? '#0a1033' : '#fff' }}>
          {numero}
        </text>
      )}
    </>
  )
}

export const Simbolo = ({ cor, tamanho = 26 }: { cor: string; tamanho?: number }) => (
  <svg className="simbolo" width={tamanho} height={tamanho} viewBox="-14 -14 28 30" aria-hidden="true">
    <Peca cor={cor} />
  </svg>
)

/** Retrato do jogador: um capacete, na cor dele, com a forma da peça no canto. */
export const Avatar = ({ cor }: { cor: string }) => (
  <svg className="avatar" viewBox="0 0 64 64" aria-hidden="true">
    <circle cx="32" cy="32" r="30" fill="#15181e" stroke={VIVA[cor]} strokeWidth="4" />
    <circle cx="32" cy="32" r="27" fill="none" stroke={LADO[cor]} strokeWidth="2.5" />
    <clipPath id={`rosto-${cor}`}>
      <circle cx="32" cy="32" r="26" />
    </clipPath>
    <g clipPath={`url(#rosto-${cor})`} fill={VIVA[cor]}>
      <path d="M8 64c0-11 9-16 24-16s24 5 24 16z" />
      <path d="M22 32h20v6c0 7-4 12-10 12s-10-5-10-12z" opacity=".78" />
      <path d="M15 31c0-11 7-18 17-18s17 7 17 18l3 3H12z" />
      <path d="M22 33l2 12c2 4 14 4 16 0l2-12" fill="none" stroke="#15181e" strokeWidth="1.8" />
    </g>
    <g transform="translate(53 53) scale(.72)">
      <Peca cor={cor} />
    </g>
  </svg>
)

const Icone = ({ children, nome }: { children: ReactNode; nome: string }) => (
  <svg className={`icone ${nome}`} viewBox="0 0 24 24" aria-hidden="true">
    {children}
  </svg>
)
export const Soldados = () => (
  <Icone nome="soldados">
    <path d="M2 22c0-4 2-6 5.5-6s5.5 2 5.5 6zM3.5 12.500c0-3 1.5-5 4-5s4 2 4 5zM4.7 13.300h5.600c0 2-1 3.2-2.8 3.200s-2.8-1.2-2.8-3.200z" />
    <path d="M14 18c.3-3 2-4.5 4-4.5 3 0 4.5 2 4.5 5.500h-8zM13.5 9c0-3 1.5-5 4-5s4 2 4 5zM14.7 9.800h5.600c0 2-1 3.2-2.8 3.200s-2.8-1.2-2.8-3.200z" />
  </Icone>
)
export const Mira = () => (
  <Icone nome="mira">
    <path d="M12 1v5M12 18v5M1 12h5M18 12h5" fill="none" stroke="currentColor" strokeWidth="2.5" />
    <path d="M12 5a7 7 0 1 1 0 14 7 7 0 0 1 0-14zm0 2.500a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9z" fillRule="evenodd" />
    <circle cx="12" cy="12" r="1.8" />
  </Icone>
)
export const Marcha = () => (
  <Icone nome="marcha">
    <path d="M1 21c0-4 2-6 5-6s5 2 5 6zM2.2 11.500c0-3 1.5-5 3.8-5s3.8 2 3.8 5zM3.2 12.300h5.600c0 2-1 3.2-2.8 3.200s-2.8-1.2-2.8-3.200z" />
    <path d="M12.5 9.500h4.500V6l6 6-6 6v-3.500h-4.500z" />
  </Icone>
)
export const Leque = () => (
  <svg className="icone leque" viewBox="0 0 48 34" aria-hidden="true">
    {[-20, 0, 20].map((g) => (
      <g key={g} transform={`rotate(${g} 24 44)`}>
        <rect x="14.5" y="3" width="19" height="27" rx="2.5" fill="#f4f5f7" stroke="#1a1d24" strokeWidth="1.5" />
        <path d="M18 10c3-3 6 0 8-2s4 1 4 3-3 2-3 5-3 5-5 4 0-4-2-5-3-3-2-5z" fill="#46506a" />
      </g>
    ))}
  </svg>
)
export const Alvo = () => (
  <svg className="icone alvo" viewBox="0 0 34 34" aria-hidden="true">
    <circle cx="17" cy="17" r="15.5" fill="#f4f5f7" stroke="#1a1d24" strokeWidth="1.5" />
    <circle cx="17" cy="17" r="11" fill="#d7352b" />
    <circle cx="17" cy="17" r="7" fill="#f4f5f7" />
    <circle cx="17" cy="17" r="3.2" fill="#d7352b" />
  </svg>
)
export const Caderno = () => (
  <svg className="icone caderno" viewBox="0 0 34 34" aria-hidden="true">
    <rect x="6" y="2" width="23" height="30" rx="3" fill="#f4f5f7" stroke="#1a1d24" strokeWidth="1.5" />
    <path d="M6 4a2 2 0 0 1 2-2h3v30H8a2 2 0 0 1-2-2z" fill="#c4560f" />
    <path d="M15 10h10M15 16h10M15 22h7" stroke="#46506a" strokeWidth="2" />
  </svg>
)

/** 42 marcas, uma por território, na cor do dono. No meio, um binóculo. */
export const Mostrador = ({ donos }: { donos: (string | null)[] }) => (
  <svg className="icone mostrador-svg" viewBox="-34 -34 68 68" aria-hidden="true">
    <circle r="33" fill="#15181e" stroke="#4a505b" strokeWidth="2" />
    {donos.map((d, i) => (
      <path key={i} d="M-1.5-30h3l-.4 6h-2.200z" transform={`rotate(${(i * 360) / donos.length})`} fill={d ? VIVA[d] : '#39404c'} />
    ))}
    <circle r="21" fill="var(--cor)" stroke="#0a0c10" strokeWidth="2" />
    <path d="M-21 0a21 21 0 0 1 42 0z" fill="#fff" opacity=".16" />
    <g fill="#fff" stroke="#0a1033" strokeWidth="1.2">
      <path d="M-9-10h6l1.5 6h3L3-10h6l5 13H2V-1h-4v4h-12z" />
      <circle cx="-7.5" cy="5" r="6" />
      <circle cx="7.5" cy="5" r="6" />
    </g>
    <circle cx="-7.5" cy="5" r="2.8" fill="#0a1033" />
    <circle cx="7.5" cy="5" r="2.8" fill="#0a1033" />
  </svg>
)

export const Prancheta = () => (
  <svg className="icone" viewBox="0 0 34 34" aria-hidden="true">
    <rect x="5" y="4" width="24" height="28" rx="3" fill="#ffd35c" stroke="#1a1d24" strokeWidth="1.5" />
    <rect x="11" y="1.5" width="12" height="6" rx="2" fill="#69727f" stroke="#1a1d24" strokeWidth="1.5" />
    <path d="M10 16l3 3 5-6M10 26h14M21 17h4" stroke="#1a1d24" strokeWidth="2.4" fill="none" />
  </svg>
)
export const Volta = () => (
  <svg className="icone" viewBox="0 0 34 34" aria-hidden="true">
    <path d="M13 6L5 14l8 8M6 14h14a8 8 0 0 1 0 16h-6" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)
export const Recomeco = () => (
  <svg className="icone" viewBox="0 0 34 34" aria-hidden="true">
    <path d="M27 11a12 12 0 1 0 2 8M28 4v8h-8" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)
