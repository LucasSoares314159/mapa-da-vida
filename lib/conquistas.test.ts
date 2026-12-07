import { describe, it, expect } from 'vitest'
import { anoMes, anosComConquistas, conquistasDoAno, contagemPorMes, type Conquista } from './conquistas'

const c = (id: string, concluido_em: string): Conquista => ({ id, texto: id, pilar: 'corpo', concluido_em })

describe('conquistas', () => {
  it('usa o fuso do Brasil: 31/12 às 23h não vira o ano seguinte', () => {
    expect(anoMes('2027-01-01T01:30:00Z')).toEqual({ ano: 2026, mes: 11 })
  })

  it('lista os anos do mais recente ao mais antigo', () => {
    expect(anosComConquistas([c('a', '2025-03-10T12:00:00Z'), c('b', '2026-01-10T12:00:00Z')])).toEqual([2026, 2025])
  })

  it('filtra o ano e ordena do mais recente ao mais antigo', () => {
    const lista = [c('a', '2026-02-10T12:00:00Z'), c('b', '2026-05-10T12:00:00Z'), c('x', '2025-05-10T12:00:00Z')]
    expect(conquistasDoAno(lista, 2026).map((i) => i.id)).toEqual(['b', 'a'])
  })

  it('conta por mês', () => {
    const meses = contagemPorMes([c('a', '2026-02-10T12:00:00Z'), c('b', '2026-02-20T12:00:00Z'), c('d', '2026-05-10T12:00:00Z')])
    expect(meses[1]).toBe(2)
    expect(meses[4]).toBe(1)
    expect(meses.reduce((s, n) => s + n, 0)).toBe(3)
  })
})
