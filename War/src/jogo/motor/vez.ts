// Ordem das voltas e rodadas (R1, VZ), o que se recebe no início da vez e quem venceu.
import { receber } from '../../comum/regras'
import { territorio, territorios } from '../../comum/tabuleiro'
import { atual, AVIOES, cumpriu, dele } from './estado'
import { RODADAS_DA_CURTA, type Estado, type Evento } from './tipos'

/** PR-8: `vez` já aponta para quem vem depois do último a ocupar. */
export function comecarPartida(e: Estado, eventos: Evento[]) {
  e.primeiro = e.vez
  e.etapa = 'volta1'
  comecarVez(e, eventos)
}

function comecarVez(e: Estado, eventos: Evento[]) {
  const j = atual(e)
  for (const c of Object.values(e.casas)) c.andaram = c.voaram = 0
  e.conquistou = false
  eventos.push({ tipo: 'vez', cor: j.cor, rodada: e.rodada, etapa: e.etapa })
  // R1-2: na 2ª volta ninguém recebe de novo.
  if (e.etapa === 'volta2') {
    e.fase = 'atacar'
    return
  }
  e.fase = 'receber'
  const r = receber(dele(e, j.cor))
  e.aColocar = {
    livre: r.porTerritorios,
    continentes: Object.fromEntries(r.bonus.filter((b) => b.exercitos).map((b) => [b.id, b.exercitos])),
    centros: Object.fromEntries(r.centros.map((c) => [c, 1])),
  }
  eventos.push({
    tipo: 'recebeu',
    cor: j.cor,
    territorios: r.territorios,
    porTerritorios: r.porTerritorios,
    bonus: r.bonus.filter((b) => b.exercitos),
    centros: r.centros,
    total: r.total,
  })
  // AV-1
  const quantos = Math.min(r.centros.length, AVIOES - j.base)
  j.base += quantos
  if (r.centros.length) eventos.push({ tipo: 'avioes', cor: j.cor, quantos, base: j.base })
}

/** Passa para o próximo jogador vivo. Fechou a volta: muda de etapa ou de rodada. */
export function passarVez(e: Estado, eventos: Evento[]) {
  const n = e.jogadores.length
  const posicao = (e.vez - e.primeiro + n) % n
  let proximo = -1
  for (let p = posicao + 1; p < n && proximo < 0; p++) {
    const i = (e.primeiro + p) % n
    if (e.jogadores[i].vivo) proximo = i
  }
  if (proximo < 0) {
    if (e.etapa === 'volta1') e.etapa = 'volta2'
    else {
      if (e.opcoes.partidaCurta && e.rodada >= RODADAS_DA_CURTA) return venceuPorRodadas(e, eventos)
      e.etapa = 'normal'
      e.rodada++
    }
    for (let p = 0; p < n && proximo < 0; p++) {
      const i = (e.primeiro + p) % n
      if (e.jogadores[i].vivo) proximo = i
    }
  }
  e.vez = proximo
  comecarVez(e, eventos)
}

function venceuPorRodadas(e: Estado, eventos: Evento[]) {
  const nota = (cor: string) => {
    const ids = dele(e, cor)
    // Territórios, depois Centros, depois exércitos.
    return ids.length * 1e6 + ids.filter((id) => territorio(id).centro).length * 1e4 + ids.reduce((s, id) => s + e.casas[id].exercitos, 0)
  }
  const melhor = e.jogadores.filter((j) => j.vivo).sort((a, b) => nota(b.cor) - nota(a.cor))[0]
  venceu(e, eventos, melhor.cor, 'rodadas')
}

function venceu(e: Estado, eventos: Evento[], cor: string, motivo: 'objetivo' | 'ultimo' | 'rodadas') {
  e.vencedor = { cor, motivo }
  e.fase = 'fim'
  eventos.push({ tipo: 'venceu', cor, motivo, objetivo: e.jogadores.find((j) => j.cor === cor)!.objetivo })
}

/** OB-3, conferido depois de cada ação. */
export function conferirVitoria(e: Estado, eventos: Evento[]) {
  if (e.vencedor || e.etapa === 'preparacao') return
  const vivos = e.jogadores.filter((j) => j.vivo)
  const daVez = atual(e)
  const quem = e.opcoes.vitoria === 'na-propria-vez' ? [daVez] : [daVez, ...vivos.filter((j) => j !== daVez)]
  const ganhou = quem.find((j) => j.vivo && cumpriu(e, j.cor))
  if (ganhou) return venceu(e, eventos, ganhou.cor, 'objetivo')
  if (vivos.length === 1) venceu(e, eventos, vivos[0].cor, 'ultimo')
}

export const todosOcupados = (e: Estado) => territorios.every((t) => e.casas[t.id].dono)
