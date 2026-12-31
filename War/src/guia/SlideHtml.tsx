import { useEffect, useRef, useState } from 'react'
import { carregarSlide, estiloDosSlides, type Slide } from './slides'

/** Mostra o HTML original do slide isolado em Shadow DOM, para o estilo dele não vazar. */
export function SlideHtml({ slide }: { slide: Slide }) {
  const hospedeiro = useRef<HTMLDivElement>(null)
  const [falhou, setFalhou] = useState(false)

  useEffect(() => {
    let atual = true
    setFalhou(false)
    carregarSlide(slide).then(
      (html) => {
        const el = hospedeiro.current
        if (!atual || !el) return
        const raiz = el.shadowRoot ?? el.attachShadow({ mode: 'open' })
        raiz.innerHTML = `<style>${estiloDosSlides}</style>${html}`
      },
      () => atual && setFalhou(true),
    )
    return () => {
      atual = false
    }
  }, [slide])

  if (falhou)
    return (
      <p style={{ padding: 60, fontSize: 40 }}>
        Não deu para abrir esta página. Confira a internet e recarregue.
      </p>
    )
  return <div ref={hospedeiro} data-slide={slide.id} />
}
