import type { FrequenciaLembrete } from '@/types'

export type TipoEmail =
  | 'planejamento_semanal'
  | 'lembrete_mensal'
  | 'lembrete_objetivo'
  | 'momento_revisao'
  | 'objetivo_concluido'

export type PreferenciasEmail = Record<TipoEmail, boolean> & {
  frequencia_objetivo: FrequenciaLembrete | null
}

// Sem linha no banco = tudo ligado e cada objetivo mantém a própria frequência.
export const PREFERENCIAS_PADRAO: PreferenciasEmail = {
  planejamento_semanal: true,
  lembrete_mensal: true,
  lembrete_objetivo: true,
  momento_revisao: true,
  objetivo_concluido: true,
  frequencia_objetivo: null,
}

export const COLUNAS_PREFERENCIAS =
  'user_id, planejamento_semanal, lembrete_mensal, lembrete_objetivo, frequencia_objetivo, momento_revisao, objetivo_concluido'

type Linha = Partial<PreferenciasEmail> & { user_id: string }

// Monta o Map user_id → preferências a partir das linhas lidas em batch.
export function mapaPreferencias(linhas: Linha[] | null): Map<string, PreferenciasEmail> {
  const mapa = new Map<string, PreferenciasEmail>()
  for (const l of linhas ?? []) mapa.set(l.user_id, { ...PREFERENCIAS_PADRAO, ...l })
  return mapa
}

export function pessoaQuer(mapa: Map<string, PreferenciasEmail>, userId: string, tipo: TipoEmail): boolean {
  return (mapa.get(userId) ?? PREFERENCIAS_PADRAO)[tipo]
}

export const FREQUENCIAS: { valor: FrequenciaLembrete; label: string }[] = [
  { valor: 'semanal', label: 'Toda semana' },
  { valor: 'quinzenal', label: 'A cada 15 dias' },
  { valor: 'mensal', label: 'Todo mês' },
]
