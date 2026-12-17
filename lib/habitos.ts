// Regras do Monitor de Hábitos. Funções puras: recebem hábitos, registros e o
// dia de hoje, e devolvem o que as telas mostram. Nada aqui toca o banco.
//
// Dias são strings 'YYYY-MM-DD' no fuso de Brasília. A aritmética de datas roda
// em UTC sobre essas strings, para não depender do fuso do servidor.

import type { Habito, RegistroHabito } from '@/types'

export const FUSO_HABITOS = 'America/Sao_Paulo'

// Teto de hábitos ativos (era 5; subiu para 10).
export const LIMITE_HABITOS_ATIVOS = 10

// Janela da constância e do placar por hábito, em dias corridos.
export const DIAS_CONSTANCIA = 30

// Dias de vida mínimos de um hábito na janela para ele ter constância. Antes
// disso o percentual oscilaria entre 0% e 100% a cada marcação.
export const MIN_DIAS_CONSTANCIA = 7

/** Primeiro dia que a tela precisa ler: a janela atual mais a anterior. */
export function inicioDoRecorteConstancia(hoje: string): string {
  return somarDias(hoje, -2 * DIAS_CONSTANCIA)
}

// Semanas do calendário da tela de progresso, contando a atual.
export const SEMANAS_CALENDARIO = 5

const formatoDia = new Intl.DateTimeFormat('en-CA', {
  timeZone: FUSO_HABITOS,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/** Dia, no fuso de Brasília, de um instante. */
export function diaEmBrasilia(instante: Date | string): string {
  return formatoDia.format(typeof instante === 'string' ? new Date(instante) : instante)
}

/** Hoje no fuso de Brasília. Marcar às 22h não pode cair no dia seguinte (UTC). */
export function diaDeHoje(agora: Date = new Date()): string {
  return diaEmBrasilia(agora)
}

function paraData(dia: string): Date {
  return new Date(`${dia}T00:00:00Z`)
}

export function somarDias(dia: string, n: number): string {
  const d = paraData(dia)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

/** 0 = segunda … 6 = domingo. */
export function diaDaSemana(dia: string): number {
  return (paraData(dia).getUTCDay() + 6) % 7
}

/** Segunda-feira da semana do dia. */
export function inicioDaSemana(dia: string): string {
  return somarDias(dia, -diaDaSemana(dia))
}

export function podeCriarHabito(ativos: number): boolean {
  return ativos < LIMITE_HABITOS_ATIVOS
}

function diaDeCriacao(h: Habito): string {
  return diaEmBrasilia(h.criado_em)
}

function diaDeArquivo(h: Habito): string | null {
  return h.arquivado_em ? diaEmBrasilia(h.arquivado_em) : null
}

/** O hábito já existia (e ainda não estava arquivado) naquele dia? */
export function existiaNoDia(h: Habito, dia: string): boolean {
  if (dia < diaDeCriacao(h)) return false
  const arquivo = diaDeArquivo(h)
  return arquivo === null || dia < arquivo
}

// Índice "habito_id|dia" dos registros feitos. Só 'feito' conta para tudo que
// as telas mostram: 'pulado' ainda não tem tela.
function indiceFeitos(registros: RegistroHabito[]): Set<string> {
  const s = new Set<string>()
  for (const r of registros) if (r.status === 'feito') s.add(`${r.habito_id}|${r.dia}`)
  return s
}

function feitosEntre(habitoId: string, inicio: string, fim: string, feitos: Set<string>): number {
  let n = 0
  for (let d = inicio; d <= fim; d = somarDias(d, 1)) if (feitos.has(`${habitoId}|${d}`)) n++
  return n
}

export type ProgressoSemanal = {
  feitos: number
  meta: number
  /** A meta da semana já foi alcançada. */
  cumprida: boolean
  /** Vezes além da meta na semana (0 até passar dela). Não entra na constância. */
  excedente: number
  /** Feito hoje. */
  feitoHoje: boolean
}

/** Situação do hábito na semana corrente (segunda até hoje). */
export function progressoSemanal(h: Habito, registros: RegistroHabito[], hoje: string): ProgressoSemanal {
  const feitos = indiceFeitos(registros)
  const n = feitosEntre(h.id, inicioDaSemana(hoje), hoje, feitos)
  return {
    feitos: n,
    meta: h.meta_semanal,
    cumprida: n >= h.meta_semanal,
    excedente: Math.max(0, n - h.meta_semanal),
    feitoHoje: feitos.has(`${h.id}|${hoje}`),
  }
}

/**
 * Chaves "habito_id|dia" das vezes que passaram da meta semanal: em cada semana
 * (segunda a domingo), os dias feitos depois de a meta ser alcançada. A ordem é
 * a do calendário, não a da marcação: marcar um dia antigo depois não muda
 * quais dias ganham o foguete. É só recompensa; a constância segue com o min().
 */
export function chavesAlemDaMeta(
  habitos: { id: string; meta: number }[],
  feitos: Iterable<string>
): Set<string> {
  const meta = new Map(habitos.map((h) => [h.id, h.meta]))
  const porSemana = new Map<string, string[]>()
  for (const chave of Array.from(feitos)) {
    const [id, dia] = chave.split('|')
    if (!meta.has(id) || !dia) continue
    const grupo = `${id}|${inicioDaSemana(dia)}`
    const dias = porSemana.get(grupo)
    if (dias) dias.push(dia)
    else porSemana.set(grupo, [dia])
  }
  const alem = new Set<string>()
  porSemana.forEach((dias, grupo) => {
    const id = grupo.split('|')[0]
    const m = meta.get(id) ?? 7
    dias.sort().slice(m).forEach((dia) => alem.add(`${id}|${dia}`))
  })
  return alem
}

export type Placar = { cumpridas: number; possiveis: number }

function diasEntre(inicio: string, fim: string): number {
  return Math.round((paraData(fim).getTime() - paraData(inicio).getTime()) / 86_400_000)
}

// Último dia da janela de um hábito: hoje, se ele já foi marcado hoje; senão
// ontem. Assim o número nunca cai de manhã, antes de a pessoa marcar, e marcar
// hoje já o move. Cada hábito decide o seu, e o geral é a soma dos placares.
function fimDaJanela(h: Habito, feitos: Set<string>, hoje: string): string {
  return feitos.has(`${h.id}|${hoje}`) ? hoje : somarDias(hoje, -1)
}

// Placar dos DIAS_CONSTANCIA dias que terminam em `fim`. O esperado é a meta
// semanal ÷ 7 por dia de vida do hábito na janela (criado no meio dela, só conta
// dali em diante; arquivado, só até o dia anterior). O feito é limitado ao
// esperado: passar da meta compensa uma semana fraca dentro da janela, mas
// nunca passa de 100%. Com menos de MIN_DIAS_CONSTANCIA dias de vida, não há
// placar (possiveis = 0): "começou agora".
function placarNaJanela(h: Habito, feitos: Set<string>, fim: string): Placar {
  const vazio = { cumpridas: 0, possiveis: 0 }
  const criacao = diaDeCriacao(h)
  const arquivo = diaDeArquivo(h)
  const inicioJanela = somarDias(fim, -(DIAS_CONSTANCIA - 1))
  const inicio = inicioJanela < criacao ? criacao : inicioJanela
  const ultimoVivo = arquivo !== null ? somarDias(arquivo, -1) : fim
  const ultimo = ultimoVivo < fim ? ultimoVivo : fim
  if (inicio > ultimo) return vazio
  const dias = diasEntre(inicio, ultimo) + 1
  if (dias < MIN_DIAS_CONSTANCIA) return vazio
  const possiveis = (h.meta_semanal * dias) / 7
  return { cumpridas: Math.min(feitosEntre(h.id, inicio, ultimo, feitos), possiveis), possiveis }
}

/** Placar do hábito nos últimos 30 dias. possiveis = 0: começou agora. */
export function placarDoHabito(h: Habito, registros: RegistroHabito[], hoje: string): Placar {
  const feitos = indiceFeitos(registros)
  return placarNaJanela(h, feitos, fimDaJanela(h, feitos, hoje))
}

export type Constancia = {
  /** Percentual inteiro, ou null quando nenhum hábito tem 7 dias de vida na janela. */
  atual: number | null
  /** Mesmo cálculo nos 30 dias anteriores. */
  anterior: number | null
  /** Diferença em pontos percentuais, ou null sem as duas pontas. */
  variacao: number | null
}

function percentual(p: Placar): number | null {
  return p.possiveis > 0 ? Math.round((100 * p.cumpridas) / p.possiveis) : null
}

function somarPlacares(ps: Placar[]): Placar {
  return ps.reduce((a, p) => ({ cumpridas: a.cumpridas + p.cumpridas, possiveis: a.possiveis + p.possiveis }), {
    cumpridas: 0,
    possiveis: 0,
  })
}

/**
 * Constância geral: o que foi feito sobre o que foi combinado nos últimos 30
 * dias, somando os hábitos (cada um pesa pela própria meta). Marcar hoje já a
 * move; sem marcar, a conta termina ontem. Ver `placarNaJanela`.
 */
export function constancia(habitos: Habito[], registros: RegistroHabito[], hoje: string): Constancia {
  const feitos = indiceFeitos(registros)
  const atual = percentual(
    somarPlacares(habitos.map((h) => placarNaJanela(h, feitos, fimDaJanela(h, feitos, hoje))))
  )
  const anterior = percentual(
    somarPlacares(
      habitos.map((h) => placarNaJanela(h, feitos, somarDias(fimDaJanela(h, feitos, hoje), -DIAS_CONSTANCIA)))
    )
  )
  return { atual, anterior, variacao: atual !== null && anterior !== null ? atual - anterior : null }
}

/** Total de vezes que a pessoa cumpriu um hábito, desde sempre. Só cresce. */
export function repeticoesTotais(registros: RegistroHabito[]): number {
  return registros.filter((r) => r.status === 'feito').length
}

/**
 * Constância dos últimos 7 dias corridos (incluindo hoje): dias em que pelo menos
 * um hábito foi feito, dividido pelos dias em que pelo menos um hábito existia.
 * Usado como fallback enquanto nenhum hábito tem 7 dias de vida.
 * Retorna null se nenhum hábito existia nos últimos 7 dias.
 */
export function constanciaUltimos7Dias(habitos: Habito[], registros: RegistroHabito[], hoje: string): number | null {
  const feitos = indiceFeitos(registros)
  let diasComHabito = 0
  let diasComAlgumFeito = 0
  for (let i = 6; i >= 0; i--) {
    const dia = somarDias(hoje, -i)
    const existentes = habitos.filter((h) => existiaNoDia(h, dia))
    if (existentes.length === 0) continue
    diasComHabito++
    const fezAlgum = existentes.some((h) => feitos.has(`${h.id}|${dia}`))
    if (fezAlgum) diasComAlgumFeito++
  }
  return diasComHabito > 0 ? Math.round((100 * diasComAlgumFeito) / diasComHabito) : null
}

export type DiaCalendario = {
  dia: string
  futuro: boolean
  hoje: boolean
  feitos: number
  /** Hábitos que existiam naquele dia. */
  existentes: number
  /** 0 a 3, para a intensidade da cor. */
  nivel: 0 | 1 | 2 | 3
  /** Todos os hábitos existentes no dia foram feitos. */
  completo: boolean
}

/**
 * Calendário das últimas semanas (segunda a domingo), terminando na atual.
 * Cada dia conta só os hábitos que existiam nele: criar um hábito hoje não
 * apaga os dias completos do passado.
 */
export function calendario(
  habitos: Habito[],
  registros: RegistroHabito[],
  hoje: string,
  semanas: number = SEMANAS_CALENDARIO
): DiaCalendario[][] {
  const feitos = indiceFeitos(registros)
  const segundaAtual = inicioDaSemana(hoje)
  const out: DiaCalendario[][] = []
  for (let k = semanas - 1; k >= 0; k--) {
    const inicio = somarDias(segundaAtual, -7 * k)
    const linha: DiaCalendario[] = []
    for (let i = 0; i < 7; i++) {
      const dia = somarDias(inicio, i)
      const futuro = dia > hoje
      const ativos = habitos.filter((h) => existiaNoDia(h, dia))
      const n = futuro ? 0 : ativos.filter((h) => feitos.has(`${h.id}|${dia}`)).length
      const existentes = ativos.length
      const nivel = (existentes ? Math.round((3 * n) / existentes) : 0) as DiaCalendario['nivel']
      linha.push({
        dia,
        futuro,
        hoje: dia === hoje,
        feitos: n,
        existentes,
        nivel,
        completo: !futuro && existentes > 0 && n === existentes,
      })
    }
    out.push(linha)
  }
  return out
}

export function diasCompletos(cal: DiaCalendario[][]): number {
  return cal.reduce((total, semana) => total + semana.filter((d) => d.completo).length, 0)
}

export type HabitoDoDiaCalculado = {
  id: string
  nome: string
  icone: Habito['icone']
  meta: number
  /** Feitos na semana corrente sem contar hoje. */
  feitosAntesDeHoje: number
  feitoHoje: boolean
}

/**
 * O que a tela Hoje e a faixa da Trilha precisam de cada hábito ativo. Basta
 * passar os registros da semana corrente; arquivados ficam de fora.
 */
export function habitosDoDia(habitos: Habito[], registros: RegistroHabito[], hoje: string): HabitoDoDiaCalculado[] {
  return habitos
    .filter((h) => !h.arquivado_em)
    .map((h) => {
      const p = progressoSemanal(h, registros, hoje)
      return {
        id: h.id,
        nome: h.nome,
        icone: h.icone,
        meta: h.meta_semanal,
        feitosAntesDeHoje: p.feitos - (p.feitoHoje ? 1 : 0),
        feitoHoje: p.feitoHoje,
      }
    })
}

/**
 * Últimos N dias corridos (do mais antigo ao mais recente), terminando em hoje.
 * Mesmo critério do calendário: cada dia conta só os hábitos que existiam nele.
 */
export function calendario30Dias(
  habitos: Habito[],
  registros: RegistroHabito[],
  hoje: string,
  dias: number = 30
): DiaCalendario[] {
  const feitos = indiceFeitos(registros)
  const out: DiaCalendario[] = []
  for (let k = dias - 1; k >= 0; k--) {
    const dia = somarDias(hoje, -k)
    const futuro = dia > hoje
    const ativos = habitos.filter((h) => existiaNoDia(h, dia))
    const n = futuro ? 0 : ativos.filter((h) => feitos.has(`${h.id}|${dia}`)).length
    const existentes = ativos.length
    const nivel = (existentes ? Math.round((3 * n) / existentes) : 0) as DiaCalendario['nivel']
    out.push({
      dia,
      futuro,
      hoje: dia === hoje,
      feitos: n,
      existentes,
      nivel,
      completo: !futuro && existentes > 0 && n === existentes,
    })
  }
  return out
}

/**
 * Maior número de dias consecutivos em que pelo menos 1 hábito foi cumprido,
 * calculado sobre todos os registros disponíveis.
 */
export function melhorSequencia(habitos: Habito[], registros: RegistroHabito[], hoje: string): number {
  if (habitos.length === 0 || registros.length === 0) return 0
  const feitos = indiceFeitos(registros)
  // Encontra o dia mais antigo com registro
  const diasComFeito = Array.from(feitos).map((k) => k.split('|')[1]).filter(Boolean)
  if (diasComFeito.length === 0) return 0
  const maisAntigo = diasComFeito.reduce((min, d) => (d < min ? d : min), diasComFeito[0])

  let melhor = 0
  let atual = 0
  for (let d = maisAntigo; d <= hoje; d = somarDias(d, 1)) {
    const ativos = habitos.filter((h) => existiaNoDia(h, d))
    const temFeito = ativos.some((h) => feitos.has(`${h.id}|${d}`))
    if (temFeito) {
      atual++
      if (atual > melhor) melhor = atual
    } else {
      atual = 0
    }
  }
  return melhor
}
