import { describe, expect, it } from 'vitest'
import { calcularResumoEvolucao } from './resumo-evolucao'
import type { Mapa, StatusArea } from '@/types'

const AGORA = new Date('2026-12-08T12:00:00Z')

function mapa(criado_em: string, status: Record<string, StatusArea>): Mapa {
  return {
    id: criado_em,
    user_id: 'u',
    criado_em,
    areas: Object.entries(status).map(([area, s]) => ({
      id: `${criado_em}-${area}`,
      mapa_id: criado_em,
      pilar: 'x',
      area,
      status: s,
    })) as unknown as Mapa['areas'],
  }
}

describe('calcularResumoEvolucao', () => {
  it('ignora mapas com mais de 365 dias', () => {
    const r = calcularResumoEvolucao([mapa('2025-01-01T00:00:00Z', { A: 'verde' })], AGORA)
    expect(r.mapasNoPeriodo).toBe(0)
    expect(r.temTrajetoria).toBe(false)
  })

  it('calcula variação, melhoras e urgência persistente', () => {
    const r = calcularResumoEvolucao(
      [
        mapa('2026-12-01T00:00:00Z', { A: 'verde', B: 'verde', C: 'vermelho', D: 'vermelho' }),
        mapa('2026-03-01T00:00:00Z', { A: 'amarelo', B: 'verde', C: 'vermelho', D: 'amarelo' }),
      ],
      AGORA,
    )
    expect(r.mapasNoPeriodo).toBe(2)
    expect(r.deltaVerdes).toBe(1)
    expect(r.melhoraram).toBe(1)
    expect(r.pioraram).toBe(1)
    expect(r.maiorAvanco).toBe('A')
    expect(r.urgentePersistente).toBe('C')
  })
})
