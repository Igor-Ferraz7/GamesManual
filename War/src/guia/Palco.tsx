import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { ALTURA, LARGURA } from './slides'
import './palco.css'

/** Escala o palco inteiro para caber na área livre, sem refluir o conteúdo. */
export function Palco({ children }: { children: ReactNode }) {
  const moldura = useRef<HTMLDivElement>(null)
  const [escala, setEscala] = useState(0)

  useLayoutEffect(() => {
    const medir = () => {
      const el = moldura.current
      if (!el) return
      const vv = window.visualViewport
      // Multiplicar pelo zoom devolve o tamanho da tela sem a pinça.
      const largura = vv ? vv.width * vv.scale : window.innerWidth
      const altura = vv ? vv.height * vv.scale : window.innerHeight
      el.style.width = `${largura}px`
      el.style.height = `${altura}px`
      // O padding da moldura é a área segura (recorte da câmera, barra de gestos).
      const s = getComputedStyle(el)
      const livreX = largura - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight)
      const livreY = altura - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom)
      setEscala(Math.min(livreX / LARGURA, livreY / ALTURA))
    }
    medir()
    const alvo = window.visualViewport ?? window
    alvo.addEventListener('resize', medir)
    window.addEventListener('resize', medir)
    return () => {
      alvo.removeEventListener('resize', medir)
      window.removeEventListener('resize', medir)
    }
  }, [])

  return (
    <div ref={moldura} className="moldura">
      <div className="caixa" style={{ width: LARGURA * escala, height: ALTURA * escala }}>
        <div
          className="palco"
          style={{ width: LARGURA, height: ALTURA, transform: `scale(${escala})` }}
        >
          {children}
        </div>
      </div>
    </div>
  )
}
