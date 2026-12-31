import bordas from './bordas.json'
import indice from '../../war2-base/slides/indice.json'
import estiloOriginal from '../../war2-base/slides/estilo.css?raw'

export type Slide = (typeof indice)[number]
export const slides: Slide[] = indice

export const LARGURA = 1260
export const ALTURA = 600

// Cada slide vira um arquivo separado: só baixa o atual e os vizinhos.
const paginas = import.meta.glob<string>('../../war2-base/slides/paginas/*.html', {
  query: '?raw',
  import: 'default',
})

export function carregarSlide(slide: Slide): Promise<string> {
  return paginas[`../../war2-base/slides/${slide.arquivo}`]()
}

// Dentro do Shadow DOM não existe html nem body, e as fontes já estão no documento.
// O ::after só aumenta a área de toque do ≡, sem mudar o desenho.
export const estiloDosSlides =
  estiloOriginal.replace(/@font-face\{[^}]*\}/g, '').replace('html,body{', ':host{display:block;') +
  `.tri a{position:relative}
.tri a::after,.rail a::after,.home::after{content:'';position:absolute;inset:-14px -18px}
a{-webkit-tap-highlight-color:transparent}
a:focus-visible{outline:4px solid #F5B81C;outline-offset:2px}`

type Trecho = (string | number)[]
const ALEM = 4000

/** Continua o fundo do slide para os quatro lados, na cor de cada borda: a tela não tem moldura. */
export function fundoAlem(id: string): string {
  const b = (bordas as Record<string, Record<'topo' | 'base' | 'esquerda' | 'direita', Trecho[]>>)[id]
  const faixa = (lado: Trecho[], para: string, soma: number) =>
    `linear-gradient(${para},${lado
      .map(([de, cor], i) => {
        const ate = lado[i + 1]?.[0]
        return `${cor} ${i ? +de + soma : 0}px ${ate === undefined ? '100%' : `${+ate + soma}px`}`
      })
      .join(',')})`
  const caixa = (posicao: string, fundo: string) =>
    `<div aria-hidden="true" style="position:absolute;${posicao};background:${fundo}"></div>`
  // 2px por cima do slide, para a emenda não aparecer.
  const altura = `top:${-ALEM}px;height:${ALTURA + 2 * ALEM}px;width:${ALEM}px`
  return (
    caixa(`left:0;width:${LARGURA}px;bottom:${ALTURA - 2}px;height:${ALEM}px`, faixa(b.topo, 'to right', 0)) +
    caixa(`left:0;width:${LARGURA}px;top:${ALTURA - 2}px;height:${ALEM}px`, faixa(b.base, 'to right', 0)) +
    caixa(`right:${LARGURA - 2}px;${altura}`, faixa(b.esquerda, 'to bottom', ALEM)) +
    caixa(`left:${LARGURA - 2}px;${altura}`, faixa(b.direita, 'to bottom', ALEM))
  )
}

export const BLOCOS = [
  { id: 'explicacao', nome: 'Explicação' },
  { id: 'colinha', nome: 'Colinha' },
  { id: 'o-que-mudou', nome: 'O que mudou' },
  { id: 'chances', nome: 'Chances' },
]

// Nomes e cores da trilha que já aparece no topo dos slides.
export const FASES: Record<string, { nome: string; cor: string }> = {
  comeco: { nome: 'Começo', cor: '#F5B81C' },
  'sua-vez': { nome: 'Sua vez', cor: '#FFFFFF' },
  receber: { nome: 'Receber', cor: '#2F9E4B' },
  atacar: { nome: 'Atacar', cor: '#D7352B' },
  remanejar: { nome: 'Remanejar', cor: '#1D63B0' },
  valendo: { nome: 'Valendo', cor: '#F5B81C' },
}

export const corDaFase = (s: Slide) => (s.fase && FASES[s.fase]?.cor) || '#9FB8C0'

/** Uma faixa por slide, na cor da fase: fundo do controle de pular. */
export const trilha = `linear-gradient(90deg,${slides
  .map((s, i) => `${corDaFase(s)} ${(i / slides.length) * 100}% ${((i + 1) / slides.length) * 100}%`)
  .join(',')})`

/** Aceita `#/s/medit`, `#/s/medit/experimentar` e também `#medit`, como nos links de dentro dos slides. */
export function posicaoDoHash(hash: string): number {
  const id = hash.replace(/^#(\/s\/)?/, '').replace(/\/experimentar$/, '')
  return slides.findIndex((s) => s.id === id)
}
