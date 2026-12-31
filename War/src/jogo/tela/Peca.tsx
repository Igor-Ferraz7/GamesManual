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
const escuras = new Set(['azul', 'vermelho', 'preto', 'verde'])

export const ficha = (cor: string) => cores.find((c) => c.id === cor)!.ficha

/** Peça do jogador com um número dentro, para usar em SVG. */
export function Peca({ cor, numero }: { cor: string; numero?: number | string }) {
  return (
    <>
      <path d={FORMA[cor]} fill={ficha(cor)} stroke="#0F2430" strokeWidth="1.8" strokeLinejoin="round" />
      {numero !== undefined && (
        <text className="numero-da-peca" y="4.5" fontSize={`${numero}`.length > 2 ? 10 : 13} style={{ fill: escuras.has(cor) ? '#fff' : '#0F2430' }}>
          {numero}
        </text>
      )}
    </>
  )
}

export const Simbolo = ({ cor, tamanho = 26 }: { cor: string; tamanho?: number }) => (
  <svg className="simbolo" width={tamanho} height={tamanho} viewBox="-14 -14 28 28" aria-hidden="true">
    <Peca cor={cor} />
  </svg>
)
