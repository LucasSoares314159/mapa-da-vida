'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { definirHabitoHoje } from '@/app/actions/habitos'
import { useCelebracao } from '@/hooks/useCelebracao'
import type { IconeHabito } from '@/types'

// Marcação dos hábitos de hoje na tela Hoje (/habitos): estado otimista,
// celebração, avisos e a fila de gravação por hábito.

export type HabitoDoDia = {
  id: string
  nome: string
  icone: IconeHabito
  meta: number
  /** Feitos na semana corrente sem contar hoje. */
  feitosAntesDeHoje: number
  feitoHoje: boolean
}

export type Celebrando = { id: string; tipo: 'marcar' | 'semana' | 'alem' } | null

/** Aviso flutuante. foguete: o de quando a pessoa passa da meta da semana. */
export type Aviso = { titulo: string; texto?: string; foguete?: boolean }

export const AVISO_ALEM_DA_META = {
  titulo: '+1 além da meta!',
  texto: 'Você é incrível, ninguém vence a pessoa consistente.',
}

export function useMarcarHabitos(habitos: HabitoDoDia[], opcoes: { onDiaCompleto?: () => void } = {}) {
  const router = useRouter()
  const { celebrar, vibrar } = useCelebracao()

  const [feitos, setFeitos] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(habitos.map((h) => [h.id, h.feitoHoje]))
  )
  const [celebrando, setCelebrando] = useState<Celebrando>(null)
  const [aviso, setAviso] = useState<Aviso | null>(null)
  const [jaMarcou, setJaMarcou] = useState(false)

  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  // Uma fila por hábito: cada gravação espera a anterior do mesmo hábito, para
  // marcar e desmarcar rápido não chegarem ao servidor fora de ordem.
  const filas = useRef(new Map<string, Promise<unknown>>())

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  function depois(ms: number, fn: () => void) {
    timers.current.push(setTimeout(fn, ms))
  }

  function avisar(msg: string | Aviso, ms = 2200) {
    const novo: Aviso = typeof msg === 'string' ? { titulo: msg } : msg
    setAviso(novo)
    depois(ms, () => setAviso((atual) => (atual === novo ? null : atual)))
  }

  function alternar(h: HabitoDoDia) {
    const novo = !feitos[h.id]
    const proximos = { ...feitos, [h.id]: novo }
    setFeitos(proximos)

    if (novo) {
      setJaMarcou(true)
      const fechouSemana = h.feitosAntesDeHoje + 1 === h.meta
      // A meta já estava batida antes de hoje: esta marcação passa dela.
      const alemDaMeta = h.feitosAntesDeHoje >= h.meta
      const diaCompleto = habitos.every((x) => proximos[x.id])
      const tipo = alemDaMeta ? 'alem' : fechouSemana ? 'semana' : 'marcar'
      celebrar(diaCompleto ? 'dia' : tipo)
      setCelebrando({ id: h.id, tipo })
      depois(alemDaMeta ? 1400 : 1000, () => setCelebrando((c) => (c?.id === h.id ? null : c)))
      if (diaCompleto && opcoes.onDiaCompleto) {
        opcoes.onDiaCompleto()
      } else if (diaCompleto) {
        avisar('Dia completo.')
      } else if (alemDaMeta) {
        avisar({ ...AVISO_ALEM_DA_META, foguete: true }, 3600)
      } else if (fechouSemana && h.meta < 7) {
        avisar('Meta da semana cumprida.')
      }
    } else {
      vibrar('desmarcar')
    }

    const anterior = filas.current.get(h.id) ?? Promise.resolve()
    const atual = anterior.then(async () => {
      const r = await definirHabitoHoje(h.id, novo)
      if ('redirectTo' in r) {
        router.push(r.redirectTo)
        return
      }
      if ('error' in r) {
        // Desfaz só se a tela ainda mostra o que falhou: um toque depois pode
        // já ter levado o hábito de volta ao estado do servidor.
        setFeitos((f) => (f[h.id] === novo ? { ...f, [h.id]: !novo } : f))
        avisar(r.error)
      }
    })
    filas.current.set(h.id, atual)
  }

  return { feitos, celebrando, aviso, avisar, alternar, jaMarcou, depois }
}
