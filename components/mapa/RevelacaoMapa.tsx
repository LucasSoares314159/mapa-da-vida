'use client'

import { useState } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { ArrowLeft, BookOpen, Sparkles } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { RevelacaoDiagnostico } from './RevelacaoDiagnostico'
import type { Diagnostico } from '@/lib/analise'
import type { Mapa } from '@/types'
import type { AreaAnotacao } from '@/app/actions/anotacoes'

/**
 * MapaGrafo entra por dynamic: puxa a lógica de canvas e física de simulação.
 * Importado estaticamente, ninguém veria o diagnóstico até tudo baixar — mesmo
 * sem abrir a aba do grafo, que é o caso da maioria no primeiro acesso.
 */
const MapaGrafo = dynamic(() => import('./MapaGrafo').then((m) => m.MapaGrafo), {
  ssr: false,
  loading: () => (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="size-6 animate-spin rounded-full border-2 border-mt-green border-t-transparent" />
        <p className="text-sm text-mt-apoio">Desenhando seu mapa…</p>
      </div>
    </div>
  ),
})

type Props = {
  mapa: Mapa
  diagnostico: Diagnostico
  anotacoes: AreaAnotacao[]
  todosMapas: Mapa[]
}

type Visualizacao = 'diagnostico' | 'mapa'

export function RevelacaoMapa({ mapa, diagnostico, anotacoes, todosMapas }: Props) {
  const searchParams = useSearchParams()
  const [visualizacao, setVisualizacao] = useState<Visualizacao>(
    searchParams.get('view') === 'mapa' ? 'mapa' : 'diagnostico'
  )

  return (
    <div>
      {/* Header sticky */}
      <header className="sticky top-0 z-50 bg-white border-b-linha border-mt-border">
        <div className="mx-auto grid h-[52px] max-w-5xl grid-cols-[1fr_auto_1fr] items-center px-5">
          <Link
            href="/dashboard"
            className="flex items-center gap-1.5 text-sm font-medium text-mt-green-dark transition-colors hover:text-mt-green"
          >
            <ArrowLeft className="size-4" />
            Dashboard
          </Link>

          <h1 className="whitespace-nowrap text-center font-heading text-[17px] font-bold text-mt-green-dark">
            Mapa da Vida
          </h1>

          <div className="flex justify-end">
            {visualizacao === 'diagnostico' ? (
              <button
                onClick={() => setVisualizacao('mapa')}
                className="flex items-center gap-1.5 rounded-full bg-mt-green-dark px-3 py-1.5 text-xs font-medium text-mt-off-white transition-opacity hover:opacity-90"
              >
                <Sparkles className="size-3.5" />
                Ver mapa completo
              </button>
            ) : (
              <button
                onClick={() => setVisualizacao('diagnostico')}
                className="flex items-center gap-1.5 rounded-full bg-mt-green-dark px-3 py-1.5 text-xs font-medium text-mt-off-white transition-opacity hover:opacity-90"
              >
                Ver diagnóstico
              </button>
            )}
          </div>
        </div>
      </header>

      {visualizacao === 'diagnostico' ? (
        <RevelacaoDiagnostico
          mapaId={mapa.id}
          diagnostico={diagnostico}
          areas={mapa.areas ?? []}
          onVerMapa={() => setVisualizacao('mapa')}
        />
      ) : (
        <div className="flex flex-col" style={{ height: 'calc(100vh - 52px)' }}>
          <div className="flex-1 overflow-hidden">
            <MapaGrafo
              mapa={mapa}
              anotacoes={anotacoes}
              todosMapas={todosMapas}
              onNovoMapa={() => window.location.href = '/mapa/novo'}
            />
          </div>

          <div className="flex flex-col gap-3 px-6 py-5 border-t-linha border-mt-border bg-white flex-shrink-0">
            <div className="mx-auto flex w-full max-w-md flex-col gap-3">
              <Link
                href="/content"
                className={buttonVariants({ variant: 'outline', size: 'lg' })}
              >
                <BookOpen className="size-4" />
                Ir para o conteúdo da Trilha
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
