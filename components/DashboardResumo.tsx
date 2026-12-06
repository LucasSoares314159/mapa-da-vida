import Link from 'next/link'
import { AlertTriangle, CircleCheck, Map, Plus, type LucideIcon } from 'lucide-react'
import type { Mapa } from '@/types'

type Props = { mapas: Mapa[] }

// Padrão de métrica da referência: ícone em círculo + valor grande + rótulo
// pequeno em cinza. Sem cor nova — o verde do ícone é mt-green-dark sobre
// mt-green-sup, e o "urgente" usa o ícone de alerta, não uma cor solta.
function Metrica({ icone: Icone, valor, rotulo }: { icone: LucideIcon; valor: number; rotulo: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-mt-green-sup text-mt-green-dark">
        <Icone className="size-5" strokeWidth={1.9} aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="font-heading text-2xl font-bold leading-none text-mt-green-dark">{valor}</p>
        <p className="mt-0.5 truncate text-sm text-mt-apoio">{rotulo}</p>
      </div>
    </div>
  )
}

/** Coluna lateral do dashboard: resumo das áreas e o CTA de novo mapa. */
export function DashboardResumo({ mapas }: Props) {
  let verdes = 0
  let vermelhas = 0
  for (const mapa of mapas) {
    for (const area of mapa.areas ?? []) {
      if (area.status === 'verde') verdes++
      else if (area.status === 'vermelho') vermelhas++
    }
  }

  return (
    <div className="card-mt flex flex-col gap-5 p-card-lg">
      <h2 className="font-sans text-rotulo font-medium uppercase text-mt-apoio">Resumo</h2>

      <div className="flex flex-col gap-4">
        <Metrica
          icone={Map}
          valor={mapas.length}
          rotulo={mapas.length === 1 ? 'mapa criado' : 'mapas criados'}
        />
        <Metrica icone={CircleCheck} valor={verdes} rotulo="áreas verdes" />
        <Metrica icone={AlertTriangle} valor={vermelhas} rotulo="mudanças urgentes" />
      </div>

      <div className="border-t-linha border-mt-border pt-5">
        {/* CTA grande: texto branco sobre mt-green só ≥18px/600 (D5). */}
        <Link
          href="/mapa/preparacao"
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-mt-green px-6 text-[18px] font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-mt-green-dark"
        >
          <Plus className="size-5" aria-hidden />
          Criar novo mapa
        </Link>
      </div>
    </div>
  )
}
