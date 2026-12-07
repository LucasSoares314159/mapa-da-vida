'use client'

import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { diasAtePartirDeHoje } from '@/lib/prazo'
import { ESTACOES } from '@/types'
import type { MomentoVida } from '@/types'

// Momento de Vida como contexto do cabeçalho de Objetivos (vai no H2 do
// CabecalhoPagina). Sem caixa, fundo ou borda: a página é sobre objetivos, o
// momento é a frase que os guia. A cor da estação aparece só no ponto do chip.
// A revisão vencida é o único aviso que pede ação, por isso é o único destaque.
export function MomentoContexto({ momento }: { momento: MomentoVida | null }) {
  if (!momento) {
    return (
      <Link
        href="/momento"
        className="group inline-flex items-center gap-1.5 font-sans text-sm normal-case text-mt-green-dark underline-offset-4 hover:underline"
      >
        Defina seu Momento de Vida para dar rumo aos objetivos
        <ArrowRight size={14} aria-hidden className="transition-transform group-hover:translate-x-0.5" />
      </Link>
    )
  }

  const est = ESTACOES[momento.estacao]
  const vencido = diasAtePartirDeHoje(momento.data_revisao) < 0

  return (
    <>
      <span className="block normal-case">“{momento.frase}”</span>
      <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-sans text-sm normal-case">
        <span className="inline-flex items-center gap-1.5 text-mt-apoio">
          <span aria-hidden className="size-2 rounded-full" style={{ background: est.cor }} />
          Momento: {est.label}
        </span>
        {vencido && <span className="text-mt-red">passou da hora de revisar</span>}
        <Link href="/momento" className="text-mt-green-dark underline-offset-4 hover:underline">
          alterar momento
        </Link>
      </span>
    </>
  )
}
