import { useEffect, useMemo, useRef, useState } from 'react'
import { avioes, de, em, exercitos, o, O_, plural } from '../../comum/artigos'
import { Mapa, type ControleDoMapa } from '../../comum/Mapa'
import { AMARELO, Contador, Dado, DadoAzul, por, useRolagem, VERMELHO } from '../../comum/pecas'
import { chanceDeConquistar, estragoMedio } from '../../comum/regras'
import { continente, doContinente, fronteira, lista, nome, territorio, territorios } from '../../comum/tabuleiro'
import { useMedidas } from '../../comum/Tela'
import { atual, cabemEm, dele, faltaColocar, jogador, MAO, nomeDaCor, objetivoAtual, podemSair } from '../motor/estado'
import { porQueNao } from '../motor/porQueNao'
import type { Acao, Estado, Evento, Nao } from '../motor/tipos'
import { nomeDaCarta } from '../professor/diario'
import { gravar, ler } from '../../comum/guardar'
import { PrimeiraVez, SlidePorCima } from './Professor'
import { cenarioPorId } from '../cenarios/laboratorio'
import { Tarefa } from './Laboratorio'
import { Gaveta, type Aba } from './Gaveta'
import { Etiquetas, Relevo, Seta } from './Cena'
import { Alvo, APAGADA, Avatar, Caderno, Leque, Marcha, Mira, Mostrador, Peca, Prancheta, Recomeco, Soldados, VIVA, Volta } from './Peca'
import { eu as quemSou, minhaVez, usePartida, type Partida as TPartida, type Ritmo } from './usePartida'

type Atacou = Extract<Evento, { tipo: 'atacou' }>
type Bombardeou = Extract<Evento, { tipo: 'bombardeou' }>
type Ultimo = { terra: Atacou; vezes: number; euPerdi: number; elePerdeu: number } | { ar: Bombardeou }

const FASES = [
  { id: 'receber', nome: 'Receber', faz: 'Receber exércitos', Icone: Soldados },
  { id: 'atacar', nome: 'Atacar', faz: 'Atacar', Icone: Mira },
  { id: 'deslocar', nome: 'Remanejar', faz: 'Remanejar', Icone: Marcha },
] as const

/** O cartão fica do lado contrário de onde a jogada acontece. */
const xs = territorios.map((t) => t.ficha[0])
const MEIO = Math.min(...xs) + (Math.max(...xs) - Math.min(...xs)) * 0.42
const ladoDoCartao = (ids: string[]) =>
  ids.length && ids.reduce((s, id) => s + territorio(id).ficha[0], 0) / ids.length < MEIO ? 'direita' : 'esquerda'

type Props = { inicial: TPartida; sair: () => void; proximo?: () => void }

export function Partida({ inicial, sair, proximo }: Props) {
  const [ritmo, setRitmo] = useState<Ritmo>(() => (ler('ritmo') === 'rapido' ? 'rapido' : 'normal'))
  const { estado: e, diario, fazer, desfazer, podeDesfazer, pular, jogada, aulas = [], fecharAulas, cenario, eventos = [], recomecar } = usePartida(inicial, ritmo)
  const [professor, setProfessor] = useState(() => ler('professor') !== 'nao')
  const [slide, setSlide] = useState<string | null>(null)
  const eu = quemSou(e)
  const fora = !jogador(e, eu).vivo
  const minha = minhaVez(e) && e.fase !== 'fim'
  const mapa = useRef<ControleDoMapa>(null)
  const { largura } = useMedidas()

  const [origem, setOrigem] = useState<string | null>(null)
  const [alvo, setAlvo] = useState<string | null>(null)
  const [aereo, setAereo] = useState(false)
  const [levar, setLevar] = useState<[string, string] | null>(null)
  const [par, setPar] = useState<string | null>(null)
  const [quantos, setQuantos] = useState(1)
  const [ultimo, setUltimo] = useState<Ultimo | null>(null)
  const [aviso, setAviso] = useState<Nao | null>(null)
  const [semCartas, setSemCartas] = useState(false)
  const [gaveta, setGaveta] = useState<Aba | null>(null)
  const [viFim, setViFim] = useState(false)
  const { rolando, face, rolar } = useRolagem()

  // Laboratório: o que o motor recusou também conta para a tarefa.
  const [negadas, setNegadas] = useState<Nao[]>([])
  useEffect(() => {
    if (cenario && aviso) setNegadas((n) => [...n, aviso])
  }, [aviso])
  const [lendo, setLendo] = useState(!!cenario)

  const perto = useRef(false)
  const limpar = () => {
    // Se o mapa se aproximou sozinho, volta sozinho.
    if (perto.current) mapa.current?.focar(null)
    perto.current = false
    setOrigem(null)
    setAlvo(null)
    setLevar(null)
    setPar(null)
    setUltimo(null)
    setSemCartas(false)
  }
  useEffect(() => {
    limpar()
    setAereo(false)
  }, [e.fase, e.vez, e.etapa])

  // Desfez ou recomeçou: o alvo escolhido pode não valer mais.


  // Enquanto você esperava: o que caiu desde a sua última vez.
  const tinha = useRef<string[] | null>(null)
  useEffect(() => {
    if (minha) {
      const caiu = (tinha.current ?? []).filter((id) => c(id).dono !== eu)
      tinha.current = null
      if (caiu.length) setAviso({ codigo: 'TE-6', texto: `Desde a sua última vez, você perdeu ${lista(caiu.map(o))}.` })
    } else tinha.current ??= dele(e, eu)
  }, [minha])

  // O aviso fica o tempo de ler.
  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(null), 2500 + aviso.texto.length * 55)
    return () => clearTimeout(t)
  }, [aviso])

  const tentar = (a: Acao, junto = false): Evento[] | null => {
    const r = fazer(a, junto)
    if (Array.isArray(r)) {
      setAviso(null)
      return r
    }
    setAviso(r)
    return null
  }

  /** + no máximo: o motor diz por que não cabe mais. − no mínimo: é só cancelar. */
  const noLimite = (acao: (quantidade: number) => Acao, max: number) => (qual: 'min' | 'max') =>
    setAviso(qual === 'max' ? porQueNao(e, acao(max + 1)) : { codigo: 'DE-1', texto: 'O mínimo é 1. Se não quiser, cancele.' })

  // Tocar no mapa
  const c = (id: string) => e.casas[id]
  const tocar = (id: string) => {
    if (rolando) return
    setAviso(null)
    if (e.fase === 'fim') return
    if (fora) return setAviso({ codigo: 'EL-1', texto: 'Você foi eliminado. Os bots terminam a partida: assista, ou toque em Ir ao fim.' })
    if (!minha) return setAviso({ codigo: 'R1-3', texto: `É a vez do ${nomeDaCor(atual(e).cor)}. Espere a sua, ou toque em Pular.` })
    if (e.fase === 'ocupar') return void tentar({ tipo: 'ocupar', territorio: id })
    if (e.fase === 'distribuir') return distribuir(id)
    if (e.conquista || e.heranca || e.bombardeio) return setAviso(porQueNao(e, { tipo: 'encerrarFase' }))
    if (e.fase === 'receber') return void tentar({ tipo: 'colocar', territorio: id, quantidade: 1 })
    setLevar(null)
    if (e.fase === 'atacar') return aereo ? mirar(id) : atacarTocando(id)
    return deslocarTocando(id)
  }

  const distribuir = (id: string) => {
    if (territorio(id).centro) return void tentar({ tipo: 'escolherCentro', territorio: id })
    if (par === id) return setPar(null)
    if (!par) {
      if (c(id).dono) return setAviso({ codigo: 'PR-4', texto: `${O_(id)} já tem dono.` })
      return setPar(id)
    }
    if (tentar({ tipo: 'escolherPar', territorios: [par, id] })) setPar(null)
  }

  const escolherOrigem = (id: string) => {
    setOrigem(id)
    setAlvo(null)
    setUltimo(null)
    const viz = territorio(id).vizinhos.filter((v) => (e.fase === 'atacar') === (c(v).dono !== eu))
    if (mapa.current?.mostrar(id, viz, ladoDoCartao([id, ...viz]))) perto.current = true
  }

  const atacarTocando = (id: string) => {
    if (id === origem) return limpar()
    if (c(id).dono === eu) {
      const erro = c(id).exercitos < 2 ? porQueNao(e, { tipo: 'atacar', de: id, para: id, dados: 1 }) : null
      return erro ? setAviso(erro) : escolherOrigem(id)
    }
    if (!origem) return setAviso({ codigo: 'TE-1', texto: `Primeiro toque no território seu de onde sai o ataque. Depois toque no alvo.` })
    const erro = porQueNao(e, { tipo: 'atacar', de: origem, para: id, dados: 1 })
    if (erro) return setAviso(erro)
    setAviso(null)
    setAlvo(id)
    setUltimo(null)
    setQuantos(Math.min(3, c(origem).exercitos - 1))
  }

  const mirar = (id: string) => {
    const erro = porQueNao(e, { tipo: 'bombardear', alvo: id, avioes: 1 })
    if (erro) return setAviso(erro)
    setAviso(null)
    setAlvo(id)
    setUltimo(null)
    setQuantos(atual(e).base)
  }

  const deslocarTocando = (id: string) => {
    if (id === origem) return limpar()
    if (!origem) {
      if (c(id).dono === eu && podemSair(e, id)) return escolherOrigem(id)
      const vizinho = territorio(id).vizinhos[0]
      return setAviso(porQueNao(e, { tipo: 'deslocar', de: id, para: territorio(id).vizinhos.find((v) => c(v).dono === eu) ?? vizinho, quantidade: 1 }))
    }
    const erro = porQueNao(e, mover(origem, id, 1))
    // Tocou em outro lugar seu que também pode sair: troca a origem.
    if (erro && c(id).dono === eu && podemSair(e, id) && !fronteira(origem, id)) {
      escolherOrigem(id)
      return setAviso(erro)
    }
    if (erro) return setAviso(erro)
    setAviso(null)
    setAlvo(id)
    setQuantos(podemSair(e, origem))
  }

  /** Vizinho anda. Longe, só de Centro para Centro. */
  const mover = (de: string, para: string, quantidade: number): Acao => ({
    tipo: !fronteira(de, para) && territorio(de).centro && territorio(para).centro ? 'voar' : 'deslocar',
    de,
    para,
    quantidade,
  })

  // Ataques
  const umAtaque = (dados: number, junto: boolean) => {
    const r = tentar({ tipo: 'atacar', de: origem!, para: alvo!, dados }, junto)
    return r?.find((x): x is Atacou => x.tipo === 'atacou')
  }
  const atacar = (ateOFim: boolean) =>
    rolar(() => {
      const soma = { vezes: 0, euPerdi: 0, elePerdeu: 0 }
      let terra: Atacou | undefined
      let noTerritorio = c(origem!).exercitos
      let defesa = c(alvo!).exercitos
      do {
        const x = umAtaque(ateOFim ? Math.min(3, noTerritorio - 1) : quantos, soma.vezes > 0)
        if (!x) break
        terra = x
        soma.vezes++
        soma.euPerdi += x.dados.ataquePerde
        soma.elePerdeu += x.dados.defesaPerde
        noTerritorio -= x.dados.ataquePerde
        defesa -= x.dados.defesaPerde
      } while (ateOFim && defesa > 0 && noTerritorio > 1)
      if (terra) setUltimo({ terra, ...soma })
      if (defesa <= 0) setQuantos(Math.min(3, noTerritorio - 1))
      else setQuantos((q) => Math.max(1, Math.min(q, 3, noTerritorio - 1)))
    })

  const bombardear = (a: Acao) =>
    rolar(() => {
      const ar = tentar(a)?.find((x): x is Bombardeou => x.tipo === 'bombardeou')
      if (ar) setUltimo({ ar })
    })

  const usarCarta = (a: Acao) => {
    if (a.tipo !== 'cartaAviao') return void tentar(a)
    const erro = porQueNao(e, a)
    if (erro) return setAviso(erro)
    limpar()
    setAlvo(a.territorio)
    setGaveta(null)
    bombardear(a)
  }

  // Terminou com o alvo: solta a seleção, mas deixa o resultado à vista.
  useEffect(() => {
    if (e.fase !== 'atacar' || aereo || e.conquista || !alvo || !origem) return
    if (c(alvo).dono === eu) {
      setAlvo(null)
      setOrigem(null)
    }
  }, [e])

  // O que dá para escolher agora
  const falta = faltaColocar(e)
  const meus = useMemo(() => new Set(dele(e, eu)), [e, eu])
  const possiveis = useMemo(() => {
    if (!minha) return null
    if (e.fase === 'ocupar' || e.fase === 'distribuir')
      return new Set(territorios.filter((t) => !c(t.id).dono).map((t) => t.id))
    if (e.fase === 'receber') return falta ? new Set([...meus].filter((id) => cabemEm(e, id))) : null
    if (e.conquista) return new Set([e.conquista.de, e.conquista.para])
    if (e.bombardeio) return new Set([e.bombardeio.alvo])
    if (e.fase === 'atacar') {
      if (aereo) return new Set(territorios.filter((t) => c(t.id).dono !== eu && c(t.id).exercitos > 1).map((t) => t.id))
      if (origem) return new Set([origem, ...territorio(origem).vizinhos.filter((v) => c(v).dono !== eu)])
      return new Set([...meus].filter((id) => c(id).exercitos > 1 && territorio(id).vizinhos.some((v) => c(v).dono !== eu)))
    }
    if (origem) return new Set([origem, ...[...meus].filter((id) => id !== origem && !porQueNao(e, mover(origem, id, 1)))])
    return new Set([...meus].filter((id) => podemSair(e, id)))
  }, [e, minha, origem, aereo, meus, falta])

  const pintar = useMemo(
    () => (id: string) => {
      const { dono } = c(id)
      if (!dono) return !possiveis || possiveis.has(id) ? '#8f9bb8' : '#2a3157'
      return !possiveis || possiveis.has(id) ? VIVA[dono] : APAGADA[dono]
    },
    [e, possiveis],
  )

  // O que o bot acabou de fazer, à vista no mapa. Quando é a minha vez, o que eu escolhi.
  const doBot = !minha && jogada ? jogada : null
  const noMapa = doBot ? ('territorio' in doBot ? [doBot.territorio] : 'alvo' in doBot ? [doBot.alvo] : 'de' in doBot ? [doBot.de, doBot.para] : []) : []
  const seta = noMapa.length === 2 ? noMapa : minha && origem && alvo ? [origem, alvo] : null

  const donos = territorios.map((t) => c(t.id).dono ?? '')
  const pecas = (px: number) => [
    <Etiquetas key="etiquetas" px={px} />,
    seta && <Seta key="seta" de={seta[0]} para={seta[1]} cor={VIVA[atual(e).cor]} px={px} />,
    ...territorios.map((t) => {
      const { dono, exercitos: n } = c(t.id)
      return (
        <g key={t.id} transform={`translate(${t.ficha[0]} ${t.ficha[1]}) scale(${px * 0.95})`}>
          {t.centro && (
            <g transform="translate(11.5 -11)">
              <circle r="6.5" fill="#fff" stroke="#0a1033" strokeWidth="1.8" />
              <path d="M0-6.5V6.5M-6.5 0H6.5" stroke="#0a1033" strokeWidth="1.4" />
              <circle r="2.2" fill="#D7352B" />
            </g>
          )}
          {dono && <Peca cor={dono} numero={n} />}
        </g>
      )
    }),
  ]

  // Fim de vez
  const mao = jogador(e, eu).cartas.length
  const principal = (() => {
    if (e.fase === 'receber') return { nome: e.etapa === 'volta1' ? 'Passar a vez' : 'Ir atacar', acao: () => tentar({ tipo: 'encerrarFase' }) }
    if (e.fase === 'atacar') return { nome: 'Ir remanejar', acao: () => tentar({ tipo: 'encerrarFase' }) }
    if (e.conquistou && mao < MAO) return { nome: `Pegar ${plural(Math.min(3, MAO - mao), 'carta', 'cartas')}`, acao: () => tentar({ tipo: 'pegarCartas' }) }
    return { nome: 'Encerrar a vez', acao: () => tentar({ tipo: 'encerrarVez' }) }
  })()

  const abrir = (a: Aba) => setGaveta(gaveta === a ? null : a)
  const ordem = (cor: string) => e.jogadores.findIndex((j) => j.cor === cor) + (cor ? 0 : 99)
  const alvoDaCarta = e.bombardeio?.alvo
  const cartao = cartaoDeAcao()
  const emJogo = e.conquista
    ? [e.conquista.de, e.conquista.para]
    : alvoDaCarta
      ? [alvoDaCarta]
      : origem
        ? [origem, ...territorio(origem).vizinhos.filter((v) => (e.fase === 'atacar') === (c(v).dono !== eu))]
        : alvo
          ? [alvo]
          : []
  const lado = minha ? ladoDoCartao(emJogo) : 'esquerda'

  return (
    <div className="partida" style={{ ['--cor' as string]: VIVA[e.vencedor?.cor ?? atual(e).cor] }}>
      <div className="campo" data-lado={lado}>
        <Mapa
          controle={mapa}
          rotulo="Tabuleiro"
          margem={largura >= 1000 ? 306 : 206}
          aoTocar={tocar}
          aoSegurar={minha && e.fase === 'receber' ? tocar : undefined}
          cor={pintar}
          fortes={[origem, alvo, par, alvoDaCarta, e.conquista?.para, ...noMapa].filter((x) => x != null)}
          nomes={[origem, alvo, par, alvoDaCarta].filter((x) => x != null)}
          pecas={pecas}
          fundo={<Relevo donos={donos.join()} />}
        />
      </div>
      <button className="ordem" aria-label="Jogadores" onClick={() => abrir('mesa')}>
        {e.jogadores.map((j, i) => (
          <span key={j.cor} data-vez={i === e.vez && e.fase !== 'fim'} data-fora={!j.vivo}>
            <svg viewBox="-14 -14 28 30" role="img" aria-label={`${nomeDaCor(j.cor)}: ${dele(e, j.cor).length} territórios`}>
              <Peca cor={j.cor} numero={dele(e, j.cor).length} />
            </svg>
            {j.humano && <small>você</small>}
          </span>
        ))}
      </button>

      {cartao && (
        <div className="lugar-do-cartao" data-lado={lado}>
          <div className="cartao" aria-live="polite">
            {cartao}
          </div>
          <i />
        </div>
      )}

      {aviso && (
        <p className="por-que-nao" role="alert">
          {aviso.texto}
        </p>
      )}

      <nav className="barra-do-jogo">
        {cenario ? (
          <div className="atalhos do-laboratorio">
            <button aria-pressed={lendo} onClick={() => setLendo(true)}>
              <Prancheta />
              Tarefa
            </button>
            <button
              aria-disabled={!podeDesfazer}
              onClick={() => {
                if (!podeDesfazer) return setAviso({ codigo: 'VZ-1', texto: 'Nada para desfazer: a situação está como começou.' })
                desfazer()
                limpar()
              }}
            >
              <Volta />
              Desfazer
            </button>
            <button
              onClick={() => {
                recomecar()
                limpar()
              }}
            >
              <Recomeco />
              Recomeçar
            </button>
          </div>
        ) : (
          <button className="mostrador" aria-label="Partida" onClick={() => abrir('mesa')}>
            <Mostrador donos={[...donos].sort((a, b) => ordem(a) - ordem(b))} />
          </button>
        )}
        <div className="painel">
          <Avatar cor={atual(e).cor} />
          <div className="miolo">
            <b>{e.fase === 'fim' ? 'Fim da partida' : minha ? 'Sua vez' : `Vez do ${nomeDaCor(atual(e).cor)}`}</b>
            <ol className="trilha">
              {FASES.map(({ id, nome, Icone }) => (
                <li key={id} aria-label={nome} aria-current={e.etapa !== 'preparacao' && id === e.fase ? 'step' : undefined}>
                  <Icone />
                </li>
              ))}
            </ol>
            <span>{e.fase === 'fim' ? 'Acabou' : e.etapa === 'preparacao' ? 'Escolher territórios' : FASES.find((f) => f.id === e.fase)?.faz}</span>
          </div>
          {e.fase === 'fim' ? (
            <button className="principal" onClick={sair}>
              Nova partida
            </button>
          ) : !minha ? (
            <button className="principal" onClick={pular}>
              {fora ? 'Ir ao fim' : 'Pular'}
            </button>
          ) : e.etapa === 'preparacao' ? (
            <span className="principal">
              <Soldados />
            </span>
          ) : falta && e.fase === 'receber' ? (
            <button className="principal" data-pronto={false} aria-label={principal.nome} onClick={principal.acao}>
              <Soldados />
              <b>×{falta}</b>
            </button>
          ) : (
            <button className="principal" disabled={rolando} data-pronto onClick={principal.acao}>
              {principal.nome}
            </button>
          )}
        </div>
        <div className="atalhos">
          <button aria-label="Diário" aria-pressed={gaveta === 'diario'} onClick={() => abrir('diario')}>
            <Caderno />
            Diário
          </button>
          <button aria-label={`Cartas: ${mao}`} aria-pressed={gaveta === 'cartas'} onClick={() => abrir('cartas')}>
            <Leque />
            <b>{mao}</b>
            Cartas
          </button>
          <button aria-label="Objetivo" aria-pressed={gaveta === 'objetivo'} onClick={() => abrir('objetivo')}>
            <Alvo />
            Objetivo
          </button>
        </div>
      </nav>

      {gaveta && (
        <Gaveta
          aba={gaveta}
          estado={e}
          eu={eu}
          diario={diario}
          ritmo={ritmo}
          mudarRitmo={(r) => {
            setRitmo(r)
            gravar('ritmo', r)
          }}
          fazer={(a) => (minha ? usarCarta(a) : setAviso({ codigo: 'VZ-2', texto: 'Cartas, só na sua vez.' }))}
          transportar={(cartas, de, para) => {
            if (fora) return setAviso({ codigo: 'EL-1', texto: 'Você foi eliminado. Os bots terminam a partida: assista, ou toque em Ir ao fim.' })
    if (!minha) return setAviso({ codigo: 'VZ-2', texto: 'Cartas, só na sua vez.' })
            const erro = porQueNao(e, { tipo: 'transportar', cartas, de, para, quantidade: 1 })
            if (erro) return setAviso(erro)
            limpar()
            setLevar(cartas)
            setOrigem(de)
            setAlvo(para)
            setQuantos(c(de).exercitos - 1)
            setGaveta(null)
          }}
          professor={professor}
          mudarProfessor={(liga) => {
            setProfessor(liga)
            gravar('professor', liga ? 'sim' : 'nao')
          }}
          verGuia={setSlide}
          irPara={setGaveta}
          sair={sair}
          fechar={() => setGaveta(null)}
        />
      )}

      {cenario && <Tarefa cenario={cenarioPorId(cenario)} estado={e} eventos={eventos} negadas={negadas} aberta={lendo} pausada={rolando || !!slide || (professor && aulas.length > 0)} abrir={setLendo} verGuia={setSlide} sair={sair} proximo={proximo} />}

      {professor && !lendo && aulas.length > 0 && (minha || fora) && !rolando && <PrimeiraVez key={aulas.join()} ids={aulas} verGuia={setSlide} fechar={fecharAulas} />}

      {e.vencedor && !viFim && <Fim estado={e} eu={eu} ver={() => setViFim(true)} sair={sair} />}

      {slide && <SlidePorCima id={slide} fechar={() => setSlide(null)} />}
    </div>
  )

  function cartaoDeAcao() {
    if (e.fase === 'fim') return null
    if (!minha) {
      const l = diario.at(-1)
      return (
        <>
          {fora && <h3>Você saiu da partida</h3>}
          {l && <p>{l.texto}</p>}
        </>
      )
    }
    if (rolando) return <Resultado rolando face={face} ultimo={null} ar={aereo || !!alvoDaCarta || (!origem && !!alvo)} dados={origem ? [quantos, Math.min(3, c(alvo!).exercitos)] : [0, 0]} />
    if (e.fase === 'ocupar') return <p>Toque em um território vago para ocupar.</p>
    if (e.fase === 'distribuir')
      return (
        <>
          <h3>Escolha um</h3>
          <p>
            <b>1 Centro</b> que sobrou, com 2 exércitos, ou <b>2 territórios</b> vagos de continentes diferentes, com 1 em cada.
          </p>
          {par && <p>{nome(par)} e…</p>}
        </>
      )
    if (e.conquista) {
      const { para, max } = e.conquista
      return (
        <>
          {ultimo && <Resultado ultimo={ultimo} face={face} />}
          <h3>{O_(para)} é sua conquista!</h3>
          <Contador nome={`Quantos entram? Até ${max}`} valor={Math.min(quantos, max)} min={1} max={max} mudar={setQuantos} noLimite={(q) => tentar({ tipo: 'moverConquista', quantidade: q === 'min' ? 0 : max + 1 })} />
          <button className="forte" onClick={() => tentar({ tipo: 'moverConquista', quantidade: Math.min(quantos, max) })}>
            Mover
          </button>
        </>
      )
    }
    if (e.heranca) return <Heranca cartas={e.heranca.cartas} quantas={e.heranca.quantas} pegar={(cartas) => tentar({ tipo: 'herdar', cartas })} />
    if (e.bombardeio)
      return (
        <>
          {ultimo && <Resultado ultimo={ultimo} face={face} />}
          <p>
            {avioes(e.bombardeio.avioes)} contra {exercitos(c(e.bombardeio.alvo).exercitos)} {em(e.bombardeio.alvo)}.
          </p>
          <div className="lado-a-lado">
            <button className="forte" onClick={() => bombardear({ tipo: 'continuarBombardeio' })}>
              Mais uma
            </button>
            <button onClick={() => tentar({ tipo: 'pararBombardeio' })}>Parar</button>
          </div>
        </>
      )
    if (levar && origem && alvo) {
      const max = c(origem).exercitos - 1
      return (
        <>
          <h3>
            {nome(origem)} → {nome(alvo)}
          </h3>
          <Contador nome="Quantos vão" valor={quantos} min={1} max={max} mudar={setQuantos} noLimite={noLimite((quantidade) => ({ tipo: 'transportar', cartas: levar, de: origem, para: alvo, quantidade }), max)} />
          <div className="lado-a-lado">
            <button className="forte" onClick={() => tentar({ tipo: 'transportar', cartas: levar, de: origem, para: alvo, quantidade: quantos }) && limpar()}>
              Transportar
            </button>
            <button onClick={limpar}>Cancelar</button>
          </div>
        </>
      )
    }
    if (e.fase === 'receber') return <Colocar e={e} territorios={meus.size} falta={falta} tentar={tentar} desfazer={podeDesfazer && !cenario ? desfazer : undefined} />
    if (e.fase === 'atacar') {
      const { base } = atual(e)
      if (aereo) {
        if (!alvo)
          return (
            <>
              {ultimo && <Resultado ultimo={ultimo} face={face} />}
              <p>Toque em qualquer inimigo com 2 ou mais. Não precisa ser vizinho.</p>
              <button onClick={() => (limpar(), setAereo(false))}>Voltar para terra</button>
            </>
          )
        if (!base || c(alvo).exercitos < 2)
          return (
            <>
              {ultimo && <Resultado ultimo={ultimo} face={face} />}
              <button onClick={() => (limpar(), setAereo(base > 0))}>Certo</button>
            </>
          )
        const n = Math.min(quantos, base)
        return (
          <>
            {ultimo && <Resultado ultimo={ultimo} face={face} />}
            <h3>
              {nome(alvo)}, com {c(alvo).exercitos}
            </h3>
            <Contador nome={`Aviões, da base (${base})`} valor={n} min={1} max={base} mudar={setQuantos} noLimite={noLimite((avioes) => ({ tipo: 'bombardear', alvo, avioes }), base)} />
            <p className="dica">Tira {estragoMedio(n, c(alvo).exercitos).toFixed(1).replace('.', ',')} em média. Sempre sobra 1.</p>
            <div className="lado-a-lado">
              <button className="forte" onClick={() => bombardear({ tipo: 'bombardear', alvo, avioes: n })}>
                Bombardear
              </button>
              <button onClick={() => (limpar(), setAereo(false))}>Terra</button>
            </div>
          </>
        )
      }
      if (origem && alvo && c(alvo).dono !== eu) {
        const noTerritorio = c(origem).exercitos
        const max = Math.min(3, noTerritorio - 1)
        return (
          <>
            {ultimo && <Resultado ultimo={ultimo} face={face} />}
            <h3>
              {nome(origem)} {noTerritorio} × {c(alvo).exercitos} {nome(alvo)}
            </h3>
            {max < 1 ? (
              <>
                <p>Sobrou 1 {em(origem)}. Ele não ataca.</p>
                <button onClick={limpar}>Certo</button>
              </>
            ) : (
              <>
                <div className="quantos-dados" role="group" aria-label="Dados do ataque">
                  <p className="chance">
                    <b>{por(chanceDeConquistar(noTerritorio, c(alvo).exercitos))}</b> de chance
                  </p>
                  {[1, 2, 3].map((n) => (
                    <button key={n} aria-pressed={n === Math.min(quantos, max)} aria-disabled={n > max} onClick={() => (n > max ? setAviso(porQueNao(e, { tipo: 'atacar', de: origem, para: alvo, dados: n })) : setQuantos(n))}>
                      {n}
                    </button>
                  ))}
                </div>
                <div className="lado-a-lado">
                  <button className="forte" onClick={() => atacar(false)}>
                    Atacar 1 vez
                  </button>
                  <button onClick={() => atacar(true)}>Até o fim</button>
                </div>
              </>
            )}
          </>
        )
      }
      return (
        <>
          {ultimo && !origem && <Resultado ultimo={ultimo} face={face} />}
          <p>{origem ? `Ataque saindo ${de(origem)}. Toque em um vizinho aceso.` : 'Toque no território seu que vai atacar.'}</p>
          {base > 0 && !origem && <button onClick={() => (limpar(), setAereo(true))}>Usar aviões ({base})</button>}
        </>
      )
    }
    // Remanejar
    if (semCartas)
      return (
        <>
          <p>Você conquistou e ainda não pegou as cartas.{e.opcoes.esqueceuPerdeu && ' Se encerrar assim, fica sem elas.'}</p>
          <div className="lado-a-lado">
            <button className="forte" onClick={() => tentar({ tipo: 'pegarCartas' })}>
              Pegar cartas
            </button>
            <button onClick={() => tentar({ tipo: 'encerrarVez' })}>Encerrar sem</button>
          </div>
        </>
      )
    if (origem && alvo) {
      const max = podemSair(e, origem)
      const a = mover(origem, alvo, Math.min(quantos, max))
      return (
        <>
          <h3>
            {nome(origem)} → {nome(alvo)}
          </h3>
          <Contador nome={a.tipo === 'voar' ? 'Voando, de Centro para Centro' : 'Quantos andam'} valor={Math.min(quantos, max)} min={1} max={max} mudar={setQuantos} noLimite={noLimite((q) => mover(origem, alvo, q), max)} />
          <div className="lado-a-lado">
            <button className="forte" onClick={() => tentar(a) && limpar()}>
              {a.tipo === 'voar' ? 'Voar' : 'Mover'}
            </button>
            <button onClick={limpar}>Cancelar</button>
          </div>
        </>
      )
    }
    return (
      <>
        <p>{origem ? `Para onde? Toque em um aceso.` : 'Quer mudar exércitos de lugar? Toque de onde eles saem.'}</p>
        {e.conquistou && mao < MAO && !origem && <button onClick={() => setSemCartas(true)}>Encerrar sem pegar cartas</button>}
        {e.conquistou && mao >= MAO && !origem && <p className="dica">Mão cheia. Para pegar cartas novas, use ou descarte alguma antes.</p>}
      </>
    )
  }
}

type DeColocar = { e: Estado; territorios: number; falta: number; tentar: (a: Acao) => unknown; desfazer?: () => void }

/** A conta aberta: cada parte diz de onde veio e onde pode entrar. */
function Colocar({ e, territorios: n, falta, tentar, desfazer }: DeColocar) {
  const conts = Object.entries(e.aColocar.continentes).filter(([, n]) => n)
  const ces = Object.entries(e.aColocar.centros).filter(([, n]) => n)
  return (
    <>
      <div className="titulo">
        <h3>{falta ? `Coloque ${falta}` : 'Tudo colocado'}</h3>
        {desfazer && <button onClick={desfazer}>Desfazer</button>}
      </div>
      {falta > 0 && (
        <ul className="a-colocar">
          {e.aColocar.livre > 0 && (
            <li>
              <b>{e.aColocar.livre}</b>
              <span>
                onde quiser <small>{n < 6 ? 'mínimo' : `${n} ÷ 2`}</small>
              </span>
            </li>
          )}
          {conts.map(([id, q]) => (
            <li key={id}>
              <b>{q}</b>
              <span>
                só na {continente(id).nome} {conts.length < 2 && <small>{doContinente(id).every((t) => e.casas[t.id].dono === atual(e).cor) ? 'inteira' : 'maioria'}</small>}
              </span>
            </li>
          ))}
          {ces.length > 0 && (
            <li>
              <b>{ces.length}</b>
              <span>nos Centros</span>
              <button onClick={() => ces.forEach(([id]) => tentar({ tipo: 'colocar', territorio: id, quantidade: 1 }))}>Pôr</button>
            </li>
          )}
        </ul>
      )}
    </>
  )
}

type DeResultado = { ultimo: Ultimo | null; face: () => number; rolando?: boolean; ar?: boolean; dados?: number[] }

function Resultado({ ultimo, face, rolando, ar, dados = [3, 3] }: DeResultado) {
  if (rolando)
    return (
      <div className="dados-do-ataque" data-rolando>
        {ar ? (
          <div>
            <DadoAzul tipo="antiaereo" valor={face() % 3} />
            <DadoAzul tipo="bomba" valor={face() % 4} />
          </div>
        ) : (
          Array.from({ length: Math.max(...dados) }, (_, i) => (
            <div key={i}>
              {i < dados[0] ? <Dado valor={face()} cor={VERMELHO} /> : <i />}
              <b />
              {i < dados[1] ? <Dado valor={face()} cor={AMARELO} /> : <i />}
            </div>
          ))
        )}
      </div>
    )
  if (!ultimo) return null
  if ('ar' in ultimo) {
    const { ar: x } = ultimo
    return (
      <div className="dados-do-ar">
        <DadoAzul tipo="antiaereo" valor={x.antiaereo} />
        <span>{x.abatidos ? plural(x.abatidos, 'avião abatido', 'aviões abatidos') : 'A defesa errou'}</span>
        {x.bombas !== null && (
          <>
            <DadoAzul tipo="bomba" valor={x.bombas} />
            <span>{x.destruidos ? `${exercitos(x.destruidos)} a menos` : 'Bomba errou'}</span>
          </>
        )}
      </div>
    )
  }
  const { terra, vezes, euPerdi, elePerdeu } = ultimo
  return (
    <>
      <div className="dados-do-ataque">
        {Array.from({ length: Math.max(terra.dados.ataque.length, terra.dados.defesa.length) }, (_, i) => {
          const x = terra.dados.pares[i]
          return (
            <div key={i} data-vence={x?.vence} title={!x ? 'Sem par: não conta' : x.vence === 'ataque' ? 'Defesa perde 1' : 'Ataque perde 1'}>
              {i < terra.dados.ataque.length ? <Dado valor={terra.dados.ataque[i]} cor={VERMELHO} /> : <i />}
              <b>{x && (x.ataque > x.defesa ? '>' : x.ataque < x.defesa ? '<' : '=')}</b>
              {i < terra.dados.defesa.length ? <Dado valor={terra.dados.defesa[i]} cor={AMARELO} /> : <i />}
            </div>
          )
        })}
      </div>
      <p className="perdas">
        {vezes > 1 && `${vezes} jogadas. `}Você −{euPerdi}, {nomeDaCor(terra.contra)} −{elePerdeu}
        {vezes === 1 && terra.dados.pares.some((x) => x.ataque === x.defesa) && <small>Empate: a defesa ganha.</small>}
      </p>
    </>
  )
}

function Heranca({ cartas, quantas, pegar }: { cartas: string[]; quantas: number; pegar: (c: string[]) => void }) {
  const [quais, setQuais] = useState<string[]>([])
  return (
    <>
      <h3>Escolha {quantas} para ficar</h3>
      <div className="herdar">
        {cartas.map((c) => (
          <button key={c} aria-pressed={quais.includes(c)} onClick={() => setQuais(quais.includes(c) ? quais.filter((x) => x !== c) : [...quais, c].slice(-quantas))}>
            {nomeDaCarta(c)}
          </button>
        ))}
      </div>
      <button className="forte" onClick={() => pegar(quais)}>
        Ficar com estas
      </button>
    </>
  )
}

function Fim({ estado, eu, ver, sair }: { estado: Estado; eu: string; ver: () => void; sair: () => void }) {
  const { cor, motivo } = estado.vencedor!
  return (
    <div className="fim" role="dialog" aria-modal="true" aria-label="Fim da partida">
      <div>
        <Avatar cor={cor} />
        <h2>{cor === eu ? 'Você venceu!' : `${nomeDaCor(cor)} venceu`}</h2>
        <p>
          {motivo === 'objetivo'
            ? `Objetivo: ${objetivoAtual(estado, cor).texto}`
            : motivo === 'ultimo'
              ? 'Foi o último que restou no mapa.'
              : 'Mais territórios no fim da rodada 8.'}
        </p>
        <div className="lado-a-lado">
          <button className="forte" onClick={sair}>
            Nova partida
          </button>
          <button onClick={ver}>Ver o mapa</button>
        </div>
      </div>
    </div>
  )
}
