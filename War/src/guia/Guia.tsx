import { useCallback, useEffect, useState } from 'react'
import { gravar } from '../comum/guardar'
import { AvisoGirar, Tela, useGirar } from '../comum/Tela'
import { alternarTelaCheia, temTelaCheia, useTelaAcesa } from '../comum/telaCheia'
import { BotaoTelaCheia, Passar, Pular } from './Controles'
import { Indice } from './Indice'
import { Inicio } from './Inicio'
import { Palco } from './Palco'
import { posicaoDoHash, slides } from './slides'
import { TelaDeInicio } from './TelaDeInicio'
import './guia.css'
import './inicio.css'

const COLINHA = posicaoDoHash('#colinha')

/** `null` é a tela inicial. */
function doEndereco(): number | null {
  const i = posicaoDoHash(location.hash)
  return i >= 0 ? i : null
}

export function Guia() {
  const [posicao, setPosicao] = useState(doEndereco)
  const [indice, setIndice] = useState(false)
  const [passos, setPassos] = useState(false)
  const { girar, mudarGirar } = useGirar()
  useTelaAcesa()

  const noInicio = posicao === null

  /** Folhear troca o endereço; saltar (link, índice, início) permite voltar. */
  const ir = useCallback((para: number | null, salto = false) => {
    const i = para === null ? null : Math.min(Math.max(para, 0), slides.length - 1)
    const endereco = i === null ? '#/' : `#/s/${slides[i].id}`
    if (location.hash !== endereco)
      history[salto ? 'pushState' : 'replaceState'](null, '', endereco)
    setPosicao(i)
  }, [])

  useEffect(() => {
    if (posicao === null) {
      document.title = 'WAR II'
      return
    }
    const s = slides[posicao]
    gravar('slide', s.id)
    document.title = posicao ? `${s.titulo} · WAR II` : s.titulo
  }, [posicao])

  useEffect(() => {
    const mudou = () => {
      setIndice(false)
      setPosicao(doEndereco())
    }
    addEventListener('popstate', mudou)
    return () => removeEventListener('popstate', mudou)
  }, [])

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || passos) return
      if (e.key === 'Escape') return setIndice(false)
      if (indice) return
      if (e.key === 'f' || e.key === 'F') {
        if (temTelaCheia) alternarTelaCheia()
        return
      }
      if (posicao === null) return
      switch (e.key) {
        case 'ArrowRight':
        case 'PageDown':
          ir(posicao + 1)
          break
        case 'ArrowLeft':
        case 'PageUp':
          ir(posicao - 1)
          break
        case ' ':
          // Num botão focado, espaço continua sendo do botão.
          if (document.activeElement !== document.body) return
          ir(posicao + (e.shiftKey ? -1 : 1))
          break
        case 'Home':
          ir(0)
          break
        case 'End':
          ir(slides.length - 1)
          break
        default:
          return
      }
      e.preventDefault()
    }
    addEventListener('keydown', tecla)
    return () => removeEventListener('keydown', tecla)
  }, [posicao, indice, passos, ir])

  return (
    // A tela inicial se adapta ao celular em pé. Só os slides precisam girar.
    <Tela
      girar={girar && !noInicio}
      emPe={(m) => (
        <>
          <AvisoGirar girada={m.girada} naoGirar={() => mudarGirar(false)} />
          {passos && <TelaDeInicio fechar={() => setPassos(false)} />}
        </>
      )}
    >
      {(m) => (
        <>
          {posicao === null ? (
            <div className="camada-inicio" inert={indice || passos}>
              <Inicio
                abrir={(i) => ir(i, true)}
                abrirIndice={() => setIndice(true)}
                verPassos={() => setPassos(true)}
              />
            </div>
          ) : (
            <div className="leitura" inert={indice || passos}>
              <Passar lado="voltar" posicao={posicao} ir={ir} />
              <Palco
                medidas={m}
                posicao={posicao}
                aoGesto={(g) => ir(posicao + (g === 'proximo' ? 1 : -1))}
                aoLink={(hash) => {
                  const i = posicaoDoHash(hash)
                  // Na própria Colinha, o ≡ não teria para onde ir: abre o índice.
                  if (i === posicao && i === COLINHA) setIndice(true)
                  else if (i >= 0) ir(i, true)
                }}
              />
              <Passar lado="avancar" posicao={posicao} ir={ir} />
              <nav className="barra">
                <button className="botao" onClick={() => ir(null, true)}>
                  Início
                </button>
                <button className="botao" onClick={() => setIndice(true)}>
                  Índice
                </button>
                <Pular posicao={posicao} ir={ir} girada={m.girada} />
                {m.celularEmPe && (
                  <button className="botao" onClick={() => mudarGirar(!girar)}>
                    {girar ? 'Não girar' : 'Girar'}
                  </button>
                )}
                <BotaoTelaCheia verPassos={() => setPassos(true)} />
              </nav>
            </div>
          )}
          {indice && (
            <Indice
              posicao={posicao ?? 0}
              fechar={() => setIndice(false)}
              escolher={(i) => {
                setIndice(false)
                ir(i, true)
              }}
            />
          )}
        </>
      )}
    </Tela>
  )
}
