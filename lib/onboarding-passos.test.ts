import { describe, it, expect } from 'vitest'
import { ORDEM_PASSOS, passoAgora, progressoBarra, type EstadoPasso } from './onboarding-passos'

const estados = (feitos: string[]): EstadoPasso[] =>
  ORDEM_PASSOS.map((id) => ({ id, concluido: feitos.includes(id) }))

describe('onboarding-passos', () => {
  it('a ordem é a definida pelo produto', () => {
    expect(ORDEM_PASSOS).toEqual(['prefacio', 'mapa', 'whatsapp', 'app', 'momento', 'objetivo', 'habito'])
  })

  it('o "agora" é o primeiro pendente, mesmo com passos adiante já feitos', () => {
    expect(passoAgora(estados([]))).toBe('prefacio')
    expect(passoAgora(estados(['prefacio', 'momento']))).toBe('mapa')
  })

  it('sem pendentes não há passo agora', () => {
    expect(passoAgora(estados([...ORDEM_PASSOS]))).toBeNull()
  })

  it('a barra nunca abre vazia: a conta criada conta como feita', () => {
    expect(progressoBarra(estados([]))).toEqual({ feitos: 1, total: 8 })
    expect(progressoBarra(estados([...ORDEM_PASSOS]))).toEqual({ feitos: 8, total: 8 })
  })
})
