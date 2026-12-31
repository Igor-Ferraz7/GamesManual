import { useEffect, useRef, useState } from 'react'
import { carregarSlide, estiloDosSlides, fundoAlem, slides } from './slides'

/** Mostra o HTML original do slide isolado em Shadow DOM, para o estilo dele não vazar. */
export function SlideHtml({ posicao }: { posicao: number }) {
  const hospedeiro = useRef<HTMLDivElement>(null)
  const mostrado = useRef<number | null>(null)
  const [falhou, setFalhou] = useState(false)

  useEffect(() => {
    let atual = true
    const slide = slides[posicao]
    setFalhou(false)
    carregarSlide(slide).then(
      (html) => {
        const el = hospedeiro.current
        if (!atual || !el) return
        const raiz = el.shadowRoot ?? el.attachShadow({ mode: 'open' })
        raiz.innerHTML = `<style>${estiloDosSlides}</style>${html}${fundoAlem(slide.id)}`
        el.dataset.slide = slide.id
        const veioDe = mostrado.current
        mostrado.current = posicao
        // Uma entrada curta mostra para que lado se andou.
        if (
          veioDe !== null &&
          veioDe !== posicao &&
          !window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ) {
          const lado = posicao > veioDe ? 70 : -70
          el.animate(
            [
              { transform: `translateX(${lado}px)`, opacity: 0.4 },
              { transform: 'none', opacity: 1 },
            ],
            { duration: 160, easing: 'cubic-bezier(.2,.8,.3,1)' },
          )
        }
        // Os vizinhos já ficam prontos. Se falhar, tenta de novo quando chegar a vez deles.
        for (const v of [slides[posicao + 1], slides[posicao - 1]])
          if (v) carregarSlide(v).catch(() => {})
      },
      () => atual && setFalhou(true),
    )
    return () => {
      atual = false
    }
  }, [posicao])

  return (
    <>
      <div ref={hospedeiro} hidden={falhou} />
      {falhou && (
        <p className="falhou">Não deu para abrir esta página. Confira a internet e recarregue.</p>
      )}
    </>
  )
}
