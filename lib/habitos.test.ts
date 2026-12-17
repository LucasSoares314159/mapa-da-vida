import { describe, expect, it } from 'vitest'
import {
  calendario,
  chavesAlemDaMeta,
  constancia,
  diaDaSemana,
  diaDeHoje,
  diasCompletos,
  existiaNoDia,
  habitosDoDia,
  inicioDaSemana,
  placarDoHabito,
  podeCriarHabito,
  progressoSemanal,
  repeticoesTotais,
  somarDias,
} from './habitos'
import type { Habito, RegistroHabito } from '@/types'

// Quinta-feira, 12/11/2026. A semana corrente começa na segunda, 09/11.
const HOJE = '2026-11-12'

function habito(parcial: Partial<Habito> & { id: string }): Habito {
  return {
    user_id: 'u1',
    nome: 'Caminhar',
    icone: 'caminhar',
    area: 'Exercícios Físicos',
    meta_semanal: 3,
    criado_em: '2026-09-01T12:00:00Z',
    arquivado_em: null,
    ...parcial,
  }
}

function feitos(habitoId: string, ...dias: string[]): RegistroHabito[] {
  return dias.map((dia) => ({ habito_id: habitoId, user_id: 'u1', dia, status: 'feito', criado_em: `${dia}T12:00:00Z` }))
}

// Os dias de uma semana a partir da segunda dada.
function semana(segunda: string, ...indices: number[]): string[] {
  return indices.map((i) => somarDias(segunda, i))
}

describe('datas em Brasília', () => {
  it('22h de Brasília ainda é o mesmo dia, embora já seja o seguinte em UTC', () => {
    // 22h BRT de 12/11 = 01h UTC de 13/11
    expect(diaDeHoje(new Date('2026-11-13T01:00:00Z'))).toBe('2026-11-12')
  })

  it('meia-noite de Brasília já é o dia seguinte', () => {
    expect(diaDeHoje(new Date('2026-11-13T03:00:00Z'))).toBe('2026-11-13')
  })

  it('a semana começa na segunda', () => {
    expect(diaDaSemana('2026-11-09')).toBe(0)
    expect(diaDaSemana('2026-11-15')).toBe(6)
    expect(inicioDaSemana(HOJE)).toBe('2026-11-09')
    expect(inicioDaSemana('2026-11-15')).toBe('2026-11-09')
    expect(inicioDaSemana('2026-11-09')).toBe('2026-11-09')
  })

  it('soma dias atravessando o mês', () => {
    expect(somarDias('2026-10-30', 3)).toBe('2026-11-02')
    expect(somarDias('2026-11-02', -3)).toBe('2026-10-30')
  })
})

describe('progressoSemanal', () => {
  it('conta só de segunda até hoje e marca a meta cumprida', () => {
    const h = habito({ id: 'h1', meta_semanal: 2 })
    const regs = feitos('h1', '2026-11-08', '2026-11-09', HOJE)
    expect(progressoSemanal(h, regs, HOJE)).toEqual({ feitos: 2, meta: 2, cumprida: true, excedente: 0, feitoHoje: true })
  })

  it('meta 7 só se cumpre com todos os dias', () => {
    const h = habito({ id: 'h1', meta_semanal: 7 })
    const regs = feitos('h1', ...semana('2026-11-09', 0, 1, 2, 3))
    expect(progressoSemanal(h, regs, HOJE).cumprida).toBe(false)
  })

  it('pulado não conta como feito', () => {
    const h = habito({ id: 'h1' })
    const regs: RegistroHabito[] = [{ habito_id: 'h1', user_id: 'u1', dia: HOJE, status: 'pulado', criado_em: '' }]
    expect(progressoSemanal(h, regs, HOJE)).toMatchObject({ feitos: 0, feitoHoje: false })
  })
})

describe('além da meta', () => {
  it('conta o excedente da semana', () => {
    const h = habito({ id: 'h1', meta_semanal: 2 })
    const regs = feitos('h1', ...semana('2026-11-09', 0, 1, 2, 3))
    expect(progressoSemanal(h, regs, HOJE)).toMatchObject({ feitos: 4, cumprida: true, excedente: 2 })
  })

  it('marca os dias depois da meta, na ordem do calendário e por semana', () => {
    const chaves = [
      // semana anterior: 4 feitos com meta 3 → só o último passa
      ...semana('2026-11-02', 6, 0, 3, 1).map((d) => `h1|${d}`),
      // semana atual: 2 feitos, ainda abaixo da meta
      ...semana('2026-11-09', 0, 1).map((d) => `h1|${d}`),
    ]
    const alem = chavesAlemDaMeta([{ id: 'h1', meta: 3 }], chaves)
    expect(Array.from(alem)).toEqual(['h1|2026-11-08'])
  })

  it('cada hábito usa a própria meta e ignora hábitos desconhecidos', () => {
    const chaves = ['h1|2026-11-09', 'h1|2026-11-10', 'h2|2026-11-09', 'h2|2026-11-10', 'x|2026-11-09']
    const alem = chavesAlemDaMeta([{ id: 'h1', meta: 1 }, { id: 'h2', meta: 2 }], chaves)
    expect(Array.from(alem)).toEqual(['h1|2026-11-10'])
  })
})

// n dias seguidos a partir de `inicio`.
function seguidos(inicio: string, n: number): string[] {
  return Array.from({ length: n }, (_, i) => somarDias(inicio, i))
}

describe('constância (30 dias)', () => {
  // HOJE = 12/11. Sem marcar hoje a janela vai de 13/10 a 11/11.
  it('hábito diário: 15 checks em 30 dias são 50%', () => {
    const h = habito({ id: 'h1', meta_semanal: 7 })
    const regs = feitos('h1', ...seguidos('2026-10-13', 15))
    expect(placarDoHabito(h, regs, HOJE)).toEqual({ cumpridas: 15, possiveis: 30 })
    expect(constancia([h], regs, HOJE).atual).toBe(50)
  })

  it('o esperado é a meta semanal ÷ 7 por dia', () => {
    const h = habito({ id: 'h1', meta_semanal: 3 })
    const p = placarDoHabito(h, [], HOJE)
    expect(p.possiveis).toBeCloseTo(12.857, 2)
    expect(p.cumpridas).toBe(0)
  })

  it('marcar hoje move o número na hora; sem marcar, a conta termina ontem', () => {
    const h = habito({ id: 'h1', meta_semanal: 7 })
    const ate11 = feitos('h1', ...seguidos('2026-10-28', 15)) // 28/10..11/11: 15 de 30 → 50%
    expect(constancia([h], ate11, HOJE).atual).toBe(50)
    // Marcando hoje, a janela passa a ser 14/10..12/11: 16 de 30.
    const comHoje = [...ate11, ...feitos('h1', HOJE)]
    expect(constancia([h], comHoje, HOJE).atual).toBe(53)
  })

  it('não cai pelo simples fato de hoje ainda não ter sido marcado', () => {
    const h = habito({ id: 'h1', meta_semanal: 7 })
    const regs = feitos('h1', ...seguidos('2026-10-13', 30)) // até 11/11, tudo feito
    expect(constancia([h], regs, HOJE).atual).toBe(100)
  })

  it('passar da meta compensa semana fraca na janela, mas nunca passa de 100%', () => {
    const h = habito({ id: 'h1', meta_semanal: 1 })
    // 30 dias esperam ~4,29; 9 checks → limitado a 100%.
    const regs = feitos('h1', ...seguidos('2026-10-13', 9))
    expect(constancia([h], regs, HOJE).atual).toBe(100)
    expect(placarDoHabito(h, regs, HOJE).cumpridas).toBeCloseTo(30 / 7, 5)
  })

  it('hábito novo só conta a partir de 7 dias de vida', () => {
    const h = habito({ id: 'h1', criado_em: '2026-11-08T12:00:00Z' }) // 08..11 = 4 dias
    expect(placarDoHabito(h, [], HOJE)).toEqual({ cumpridas: 0, possiveis: 0 })
    expect(constancia([h], [], HOJE)).toEqual({ atual: null, anterior: null, variacao: null })
    const maisVelho = habito({ id: 'h2', meta_semanal: 7, criado_em: '2026-11-04T12:00:00Z' }) // 04..11 = 8 dias
    expect(placarDoHabito(maisVelho, feitos('h2', '2026-11-04'), HOJE)).toEqual({ cumpridas: 1, possiveis: 8 })
  })

  it('hábito criado hoje e marcado hoje ainda é "novo"', () => {
    const h = habito({ id: 'h1', criado_em: '2026-11-12T12:00:00Z' })
    expect(constancia([h], feitos('h1', HOJE), HOJE).atual).toBeNull()
  })

  it('hábito novo não derruba a constância de quem já tinha outros', () => {
    const antigo = habito({ id: 'h1', meta_semanal: 7 })
    const novo = habito({ id: 'h2', meta_semanal: 7, criado_em: '2026-11-10T12:00:00Z' })
    const regs = feitos('h1', ...seguidos('2026-10-13', 30))
    expect(constancia([antigo, novo], regs, HOJE).atual).toBe(100)
  })

  it('hábito arquivado só conta até o dia anterior ao arquivamento', () => {
    const h = habito({ id: 'h1', meta_semanal: 7, arquivado_em: '2026-11-01T12:00:00Z' })
    const regs = feitos('h1', ...seguidos('2026-10-13', 19)) // 13/10..31/10: tudo feito
    expect(placarDoHabito(h, regs, HOJE)).toEqual({ cumpridas: 19, possiveis: 19 })
  })

  it('compara com os 30 dias anteriores em pontos', () => {
    const h = habito({ id: 'h1', meta_semanal: 7 })
    const anteriores = feitos('h1', ...seguidos('2026-09-13', 15)) // 13/09..27/09: 15 de 30 → 50%
    const recentes = feitos('h1', ...seguidos('2026-10-13', 30).slice(0, 24)) // 24 de 30 → 80%
    expect(constancia([h], [...anteriores, ...recentes], HOJE)).toEqual({ atual: 80, anterior: 50, variacao: 30 })
  })

  it('vários hábitos somam, cada um pesando pela meta', () => {
    const diario = habito({ id: 'h1', meta_semanal: 7 })
    const leve = habito({ id: 'h2', meta_semanal: 1 })
    const regs = feitos('h1', ...seguidos('2026-10-13', 30)) // 30 de 30; h2 não fez nada
    // esperado total: 30 + 30/7 ≈ 34,29; feito: 30 → 87,5% → 88%
    expect(constancia([diario, leve], regs, HOJE).atual).toBe(88)
  })
})

describe('calendário e dias completos', () => {
  it('cada dia conta só os hábitos que já existiam nele', () => {
    const antigo = habito({ id: 'h1' })
    const novo = habito({ id: 'h2', criado_em: '2026-11-11T12:00:00Z' }) // quarta
    const regs = [...feitos('h1', '2026-11-09', '2026-11-10', '2026-11-11', HOJE), ...feitos('h2', HOJE)]
    const cal = calendario([antigo, novo], regs, HOJE)
    const atual = cal[cal.length - 1]

    expect(atual[0]).toMatchObject({ dia: '2026-11-09', existentes: 1, completo: true }) // segunda
    expect(atual[2]).toMatchObject({ dia: '2026-11-11', existentes: 2, feitos: 1, completo: false }) // quarta
    expect(atual[3]).toMatchObject({ dia: HOJE, hoje: true, existentes: 2, feitos: 2, nivel: 3, completo: true })
    expect(atual[4]).toMatchObject({ futuro: true, completo: false })
    expect(diasCompletos(cal)).toBe(3)
  })

  it('tem 5 semanas, de segunda a domingo, terminando na atual', () => {
    const cal = calendario([habito({ id: 'h1' })], [], HOJE)
    expect(cal).toHaveLength(5)
    expect(cal[0][0].dia).toBe('2026-10-12')
    expect(cal[4][6].dia).toBe('2026-11-15')
  })

  it('dia sem hábito existente nunca é completo', () => {
    const h = habito({ id: 'h1', criado_em: '2026-11-11T12:00:00Z' })
    const cal = calendario([h], [], HOJE)
    expect(cal[0].every((d) => d.existentes === 0 && !d.completo)).toBe(true)
  })

  it('hábito arquivado deixa de existir a partir do dia do arquivamento', () => {
    const h = habito({ id: 'h1', arquivado_em: '2026-11-10T15:00:00Z' })
    expect(existiaNoDia(h, '2026-11-09')).toBe(true)
    expect(existiaNoDia(h, '2026-11-10')).toBe(false)
  })
})

describe('regras simples', () => {
  it('repetições só contam feitos', () => {
    const regs: RegistroHabito[] = [
      ...feitos('h1', '2026-11-09', '2026-11-10'),
      { habito_id: 'h1', user_id: 'u1', dia: '2026-11-11', status: 'pulado', criado_em: '' },
    ]
    expect(repeticoesTotais(regs)).toBe(2)
  })

  it('o teto é de 10 hábitos ativos', () => {
    expect(podeCriarHabito(9)).toBe(true)
    expect(podeCriarHabito(10)).toBe(false)
  })
})

describe('habitosDoDia', () => {
  it('separa o feito hoje do resto da semana e ignora arquivados', () => {
    const ativo = habito({ id: 'h1', meta_semanal: 4 })
    const arquivado = habito({ id: 'h2', arquivado_em: '2026-11-10T12:00:00Z' })
    const regs = [...feitos('h1', '2026-11-09', '2026-11-10', HOJE), ...feitos('h2', '2026-11-09')]
    expect(habitosDoDia([ativo, arquivado], regs, HOJE)).toEqual([
      { id: 'h1', nome: 'Caminhar', icone: 'caminhar', meta: 4, feitosAntesDeHoje: 2, feitoHoje: true },
    ])
  })
})
