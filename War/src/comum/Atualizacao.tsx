import { useEffect, useState } from 'react'

/** Guarda o site para uso sem internet e avisa quando há versão nova. */
export function Atualizacao() {
  const [nova, setNova] = useState<ServiceWorker | null>(null)

  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
    let registro: ServiceWorkerRegistration | undefined
    let pediu = false
    const conferir = () => document.visibilityState === 'visible' && registro?.update().catch(() => {})
    const trocou = () => pediu && location.reload()
    const esperar = (sw: ServiceWorker | null) => {
      if (!sw) return
      const pronta = () => {
        // Sem controlador, é a primeira visita: não há o que atualizar.
        if (sw.state === 'installed' && navigator.serviceWorker.controller) {
          pediu = true
          setNova(sw)
        }
      }
      pronta()
      sw.addEventListener('statechange', pronta)
    }
    // São uns 4 MB: espera a primeira tela ficar pronta para não disputar a rede com ela.
    const guardar = () => navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`, { updateViaCache: 'none' })
      .then((r) => {
        registro = r
        esperar(r.waiting ?? r.installing)
        r.addEventListener('updatefound', () => esperar(r.installing))
      })
      .catch(() => {}) // sem isso o site só não funciona sem internet
    const espera = setTimeout(guardar, navigator.serviceWorker.controller ? 0 : 2500)
    navigator.serviceWorker.addEventListener('controllerchange', trocou)
    document.addEventListener('visibilitychange', conferir)
    return () => {
      clearTimeout(espera)
      navigator.serviceWorker.removeEventListener('controllerchange', trocou)
      document.removeEventListener('visibilitychange', conferir)
    }
  }, [])

  if (!nova) return null
  return (
    <button className="atualizar" onClick={() => nova.postMessage('atualizar')}>
      Nova versão, toque para atualizar
    </button>
  )
}
