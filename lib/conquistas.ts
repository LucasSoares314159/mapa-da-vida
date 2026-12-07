import type { NomePilar } from '@/types'

export type Conquista = {
  id: string
  texto: string
  pilar: NomePilar
  /** ISO. */
  concluido_em: string
}

const FUSO = 'America/Sao_Paulo'

/** Ano e mês (0-11) da data no fuso do Brasil, para um objetivo concluído às 23h
    de 31/12 não cair no ano seguinte por causa do UTC. */
export function anoMes(iso: string): { ano: number; mes: number } {
  const [ano, mes] = new Intl.DateTimeFormat('en-CA', { timeZone: FUSO, year: 'numeric', month: '2-digit' })
    .format(new Date(iso))
    .split('-')
    .map(Number)
  return { ano, mes: mes - 1 }
}

/** Anos com conquistas, do mais recente ao mais antigo. */
export function anosComConquistas(lista: Conquista[]): number[] {
  return Array.from(new Set(lista.map((c) => anoMes(c.concluido_em).ano))).sort((a, b) => b - a)
}

/** Conquistas do ano, da mais recente para a mais antiga. */
export function conquistasDoAno(lista: Conquista[], ano: number): Conquista[] {
  return lista
    .filter((c) => anoMes(c.concluido_em).ano === ano)
    .sort((a, b) => b.concluido_em.localeCompare(a.concluido_em))
}

/** Quantidade concluída em cada mês (12 posições, jan = 0). */
export function contagemPorMes(doAno: Conquista[]): number[] {
  const meses = Array<number>(12).fill(0)
  for (const c of doAno) meses[anoMes(c.concluido_em).mes]++
  return meses
}
