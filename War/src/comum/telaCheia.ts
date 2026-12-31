import { useEffect, useState } from 'react'

type Orientacao = ScreenOrientation & { lock?: (o: string) => Promise<void> }

// Pelo recurso, não pelo nome do aparelho. No iPhone, isto é falso.
export const temTelaCheia = document.fullscreenEnabled === true

/** Aberto pelo ícone da Tela de Início: já está sem as barras do navegador. */
export const abertoComoApp =
  !document.fullscreenElement &&
  (window.matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches ||
    (navigator as { standalone?: boolean }).standalone === true)

export async function alternarTelaCheia() {
  if (document.fullscreenElement) {
    await document.exitFullscreen().catch(() => {})
    return
  }
  try {
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' })
  } catch {
    return
  }
  // Notebook e iPad recusam a trava. A tela cheia continua.
  try {
    await (screen.orientation as Orientacao).lock?.('landscape')
  } catch {
    // sem trava, o palco girado por CSS resolve
  }
}

export function useTelaCheia() {
  const [cheia, setCheia] = useState(!!document.fullscreenElement)
  useEffect(() => {
    const mudou = () => setCheia(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', mudou)
    return () => document.removeEventListener('fullscreenchange', mudou)
  }, [])
  return cheia
}

/** Não deixa a tela apagar enquanto o guia está aberto. */
export function useTelaAcesa() {
  useEffect(() => {
    if (!('wakeLock' in navigator)) return
    let trava: WakeLockSentinel | null = null
    let pedindo = false
    const pedir = async () => {
      if (pedindo || document.visibilityState !== 'visible' || (trava && !trava.released)) return
      pedindo = true
      try {
        trava = await navigator.wakeLock.request('screen')
      } catch {
        // bateria fraca ou navegador que exige um toque antes: tenta no próximo toque
      }
      pedindo = false
    }
    pedir()
    document.addEventListener('visibilitychange', pedir)
    document.addEventListener('pointerup', pedir)
    return () => {
      document.removeEventListener('visibilitychange', pedir)
      document.removeEventListener('pointerup', pedir)
      trava?.release().catch(() => {})
    }
  }, [])
}
