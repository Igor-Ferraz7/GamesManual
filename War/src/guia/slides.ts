import indice from '../../war2-base/slides/indice.json'
import estiloOriginal from '../../war2-base/slides/estilo.css?raw'

export type Slide = (typeof indice)[number]
export const slides: Slide[] = indice

export const LARGURA = 1260
export const ALTURA = 600

// Cada slide vira um arquivo separado: só baixa o que for aberto.
const paginas = import.meta.glob<string>('../../war2-base/slides/paginas/*.html', {
  query: '?raw',
  import: 'default',
})

export function carregarSlide(slide: Slide): Promise<string> {
  return paginas[`../../war2-base/slides/${slide.arquivo}`]()
}

// Dentro do Shadow DOM não existe html nem body, e as fontes já estão no documento.
export const estiloDosSlides = estiloOriginal
  .replace(/@font-face\{[^}]*\}/g, '')
  .replace('html,body{', ':host{display:block;')
