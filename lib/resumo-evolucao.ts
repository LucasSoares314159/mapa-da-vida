import type { Mapa, StatusArea } from '@/types'

const DIAS_JANELA = 365
const PESO: Record<StatusArea, number> = { vermelho: 0, amarelo: 1, verde: 2 }

export type ResumoEvolucao = {
  /** Mapas criados nos últimos 365 dias. */
  mapasNoPeriodo: number
  /** Há pelo menos dois mapas na janela, então existe trajetória. */
  temTrajetoria: boolean
  verdes: number
  urgentes: number
  /** Variação entre o primeiro e o último mapa da janela (0 sem trajetória). */
  deltaVerdes: number
  deltaUrgentes: number
  /** Áreas cujo status subiu / desceu entre o primeiro e o último mapa. */
  melhoraram: number
  pioraram: number
  /** Área com o maior salto de status, se houve melhora. */
  maiorAvanco: string | null
  /** Área urgente em todos os mapas da janela (>= 2 mapas), a mais antiga pendência. */
  urgentePersistente: string | null
}

function contarStatus(mapa: Mapa, status: StatusArea): number {
  return (mapa.areas ?? []).filter((a) => a.status === status).length
}

export function calcularResumoEvolucao(mapas: Mapa[], agora: Date = new Date()): ResumoEvolucao {
  const limite = agora.getTime() - DIAS_JANELA * 24 * 60 * 60 * 1000
  const janela = mapas
    .filter((m) => new Date(m.criado_em).getTime() >= limite)
    .sort((a, b) => new Date(a.criado_em).getTime() - new Date(b.criado_em).getTime())

  const vazio: ResumoEvolucao = {
    mapasNoPeriodo: janela.length,
    temTrajetoria: false,
    verdes: 0,
    urgentes: 0,
    deltaVerdes: 0,
    deltaUrgentes: 0,
    melhoraram: 0,
    pioraram: 0,
    maiorAvanco: null,
    urgentePersistente: null,
  }
  if (janela.length === 0) return vazio

  const primeiro = janela[0]
  const ultimo = janela[janela.length - 1]
  const verdes = contarStatus(ultimo, 'verde')
  const urgentes = contarStatus(ultimo, 'vermelho')
  if (janela.length < 2) return { ...vazio, verdes, urgentes }

  const inicial = new Map((primeiro.areas ?? []).map((a) => [a.area, a.status]))
  let melhoraram = 0
  let pioraram = 0
  let maiorAvanco: string | null = null
  let maiorSalto = 0
  for (const a of ultimo.areas ?? []) {
    const antes = inicial.get(a.area)
    if (!antes) continue
    const salto = PESO[a.status] - PESO[antes]
    if (salto > 0) melhoraram++
    else if (salto < 0) pioraram++
    if (salto > maiorSalto) {
      maiorSalto = salto
      maiorAvanco = a.area
    }
  }

  const persistente =
    (ultimo.areas ?? []).find(
      (a) =>
        a.status === 'vermelho' &&
        janela.every((m) => (m.areas ?? []).some((x) => x.area === a.area && x.status === 'vermelho')),
    )?.area ?? null

  return {
    mapasNoPeriodo: janela.length,
    temTrajetoria: true,
    verdes,
    urgentes,
    deltaVerdes: verdes - contarStatus(primeiro, 'verde'),
    deltaUrgentes: urgentes - contarStatus(primeiro, 'vermelho'),
    melhoraram,
    pioraram,
    maiorAvanco,
    urgentePersistente: persistente,
  }
}
