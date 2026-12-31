import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { Atualizacao } from '../comum/Atualizacao'
import { gravar } from '../comum/guardar'
import { AvisoGirar, Tela, useGirar } from '../comum/Tela'
import { alternarTelaCheia, temTelaCheia, useTelaAcesa } from '../comum/telaCheia'
import { Botao, BotaoTelaCheia, Passar, Pular } from './Controles'
import { DO_SLIDE } from './ferramentas/lista'
import { Indice } from './Indice'
import { Inicio } from './Inicio'
import { Palco } from './Palco'
import { Roteiro } from './Roteiro'
import { posicaoDoHash, slides } from './slides'
import { TelaDeInicio } from './TelaDeInicio'
import './guia.css'
import './inicio.css'

// O mapa e as contas só são baixados quando alguém quer experimentar.
const Ferramenta = lazy(() => import('./ferramentas/Ferramenta'))

const COLINHA = posicaoDoHash('#colinha')
const MAPA = posicaoDoHash('#mapa')

type Rota = { tela: 'inicio' | 'roteiro' } | { tela: 'slide'; posicao: number; experimentar: boolean }

function doEndereco(): Rota {
  const { hash } = location
  if (hash === '#/roteiro') return { tela: 'roteiro' }
  const posicao = posicaoDoHash(hash)
  if (posicao < 0) return { tela: 'inicio' }
  const experimentar = hash.endsWith('/experimentar') && slides[posicao].id in DO_SLIDE
  return { tela: 'slide', posicao, experimentar }
}

function endereco(r: Rota) {
  if (r.tela !== 'slide') return r.tela === 'inicio' ? '#/' : '#/roteiro'
  return `#/s/${slides[r.posicao].id}${r.experimentar ? '/experimentar' : ''}`
}

export function Guia() {
  const [rota, setRota] = useState(doEndereco)
  const [indice, setIndice] = useState(false)
  const [passos, setPassos] = useState(false)
  /** Para onde voltar depois de "esconder rápido". */
  const [escondido, setEscondido] = useState<Rota | null>(null)
  const { girar, mudarGirar } = useGirar()
  useTelaAcesa()

  const noSlide = rota.tela === 'slide'
  const posicao = noSlide ? rota.posicao : 0
  const experimentando = noSlide && rota.experimentar

  /** Folhear troca o endereço; saltar (link, índice, experimentar) permite voltar. */
  const abrir = useCallback((para: Rota, salto = false) => {
    const novo = endereco(para)
    if (location.hash !== novo) history[salto ? 'pushState' : 'replaceState'](salto ? 'salto' : history.state, '', novo)
    setRota(para)
    setEscondido(null)
  }, [])

  const ir = useCallback(
    (para: number, salto = false, experimentar = false) =>
      abrir(
        { tela: 'slide', posicao: Math.min(Math.max(para, 0), slides.length - 1), experimentar },
        salto,
      ),
    [abrir],
  )

  const fecharFerramenta = () => {
    // Se foi aberta por aqui, "voltar" desfaz. Se veio de um link, só troca o endereço.
    if (history.state === 'salto') history.back()
    else ir(posicao)
  }

  /** Troca na hora para o mapa, para quando alguém olhar a tela do lado. De novo, volta. */
  const esconder = () => {
    if (escondido) return abrir(escondido)
    const antes = rota
    ir(MAPA)
    setEscondido(antes)
  }

  useEffect(() => {
    if (rota.tela === 'inicio') document.title = 'WAR II'
    if (rota.tela !== 'slide') return
    const s = slides[rota.posicao]
    if (!escondido) gravar('slide', s.id)
    document.title = rota.posicao ? `${s.titulo} · WAR II` : s.titulo
  }, [rota, escondido])

  useEffect(() => {
    const mudou = () => {
      setIndice(false)
      setEscondido(null)
      setRota(doEndereco())
    }
    addEventListener('popstate', mudou)
    return () => removeEventListener('popstate', mudou)
  }, [])

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || passos) return
      if (e.key === 'Escape') {
        if (indice) setIndice(false)
        else if (experimentando) fecharFerramenta()
        return
      }
      if (indice) return
      if (e.key === 'f' || e.key === 'F') {
        if (temTelaCheia) alternarTelaCheia()
        return
      }
      if (!noSlide || experimentando) return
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
  }, [posicao, noSlide, experimentando, indice, passos, ir])

  const ferramenta = noSlide ? DO_SLIDE[slides[posicao].id] : undefined
  const secreto = noSlide && slides[posicao].bloco === 'colinha'
  const coberto = indice || passos

  return (
    // A tela inicial e o roteiro se adaptam ao celular em pé. Só os slides precisam girar.
    <Tela
      girar={girar && noSlide}
      emPe={(m) => (
        <>
          <AvisoGirar girada={m.girada} naoGirar={() => mudarGirar(false)} />
          {passos && <TelaDeInicio fechar={() => setPassos(false)} />}
        </>
      )}
    >
      {(m) => (
        <>
          {rota.tela === 'inicio' && (
            <div className="camada-inicio" inert={coberto}>
              <Inicio
                abrir={(i) => ir(i, true)}
                abrirIndice={() => setIndice(true)}
                abrirRoteiro={() => abrir({ tela: 'roteiro' }, true)}
                verPassos={() => setPassos(true)}
              />
            </div>
          )}
          {rota.tela === 'roteiro' && <Roteiro sair={() => abrir({ tela: 'inicio' })} />}
          {noSlide && (
            <div className="leitura" inert={coberto || experimentando}>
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
              <Passar lado="voltar" posicao={posicao} ir={ir} />
              <Passar lado="avancar" posicao={posicao} ir={ir} />
              <nav className="barra">
                <Botao icone="inicio" nome="Início" aoTocar={() => abrir({ tela: 'inicio' }, true)} />
                <Botao icone="indice" nome="Índice" rotulo aoTocar={() => setIndice(true)} />
                <Pular posicao={posicao} ir={ir} girada={m.girada} />
                {(secreto || escondido) && <Botao icone="olho" nome="Esconder rápido" aoTocar={esconder} />}
                {m.celularEmPe && (
                  <Botao icone="girar" nome={girar ? 'Não girar' : 'Girar'} aoTocar={() => mudarGirar(!girar)} />
                )}
                <BotaoTelaCheia verPassos={() => setPassos(true)} />
                {ferramenta && (
                  <Botao
                    icone="mao"
                    nome="Experimentar"
                    rotulo
                    classe="experimentar"
                    aoTocar={() => ir(posicao, true, true)}
                  />
                )}
              </nav>
            </div>
          )}
          {experimentando && ferramenta && (
            <Suspense fallback={<div className="carregando">Abrindo…</div>}>
              <Ferramenta {...ferramenta} fechar={fecharFerramenta} esconder={secreto ? esconder : undefined} />
            </Suspense>
          )}
          {indice && (
            <Indice
              posicao={posicao}
              fechar={() => setIndice(false)}
              escolher={(i, experimentar) => {
                setIndice(false)
                ir(i, true, experimentar)
              }}
            />
          )}
          <Atualizacao />
        </>
      )}
    </Tela>
  )
}
