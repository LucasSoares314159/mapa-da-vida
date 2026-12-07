/**
 * Passos do "Comece por aqui" (primeiro acesso), na ordem definida pelo produto.
 *
 * Cada passo é um resultado, não uma tela. Quatro se concluem sozinhos a partir
 * do que já existe no banco (aula, mapa, momento, objetivo, hábito); os outros
 * dois (WhatsApp e app instalado) não deixam rastro no banco e ficam no
 * navegador — ver `useMarcasLocais`.
 */
export type IdPasso = 'prefacio' | 'mapa' | 'whatsapp' | 'app' | 'momento' | 'objetivo' | 'habito'

export const ORDEM_PASSOS: IdPasso[] = ['prefacio', 'mapa', 'whatsapp', 'app', 'momento', 'objetivo', 'habito']

/** Dados do servidor que concluem passos sozinhos. */
export type ProgressoServidor = {
  mapa: boolean
  momento: boolean
  objetivo: boolean
  habito: boolean
}

export type EstadoPasso = { id: IdPasso; concluido: boolean }

/** Primeiro passo pendente, na ordem do método. null = tudo pronto. */
export function passoAgora(estados: EstadoPasso[]): IdPasso | null {
  return estados.find((e) => !e.concluido)?.id ?? null
}

/**
 * Progresso para a barra. A conta criada já vem concluída (progresso dado de
 * partida: a barra nunca abre vazia) e conta como 1 dos `total + 1` itens.
 */
export function progressoBarra(estados: EstadoPasso[]): { feitos: number; total: number } {
  const feitos = estados.filter((e) => e.concluido).length + 1
  return { feitos, total: estados.length + 1 }
}
