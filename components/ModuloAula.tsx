'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronLeft, ChevronRight, Check, BookOpen } from 'lucide-react'
import { marcarAula } from '@/app/actions/progresso'
import { MODULOS, type Modulo } from '@/lib/modulos'
import type { Bloco } from '@/lib/conteudo-modulos'
import { LeituraModuloOverlay } from './LeituraModuloOverlay'
import { ModulosSidebar } from './ModulosSidebar'

type Props = {
  modulo: Modulo
  index: number
  total: number
  anteriorId: string | null
  proximoId: string | null
  moduloIndex: number
  aulasConcluidas: number[]
  blocos: Bloco[]
}

export function ModuloAula({
  modulo,
  index,
  total,
  anteriorId,
  proximoId,
  moduloIndex,
  aulasConcluidas,
  blocos,
}: Props) {
  const router = useRouter()
  const [concluidas, setConcluidas] = useState<number[]>(aulasConcluidas)
  const [leituraAberta, setLeituraAberta] = useState(false)
  const concluida = concluidas.includes(moduloIndex)

  useEffect(() => {
    if (anteriorId) router.prefetch(`/content/modulo/${anteriorId}`)
    if (proximoId) router.prefetch(`/content/modulo/${proximoId}`)
  }, [anteriorId, proximoId, router])

  function toggleConcluida() {
    if (concluida) {
      setConcluidas(concluidas.filter((i) => i !== moduloIndex))
      marcarAula(moduloIndex, false)
      return
    }

    setConcluidas([...concluidas, moduloIndex])
    marcarAula(moduloIndex, true)

    if (proximoId) {
      router.push(`/content/modulo/${proximoId}`)
    }
  }

  return (
    <div className="flex flex-col">
    <div className="mx-auto w-full max-w-6xl px-4 py-5 pb-28 sm:px-6 sm:py-8">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8">
      <div className="flex flex-1 flex-col gap-4 min-w-0 sm:gap-6">
        {/* Cabeçalho com navegação */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-0.5 sm:gap-1">
            <span className="text-sm text-mt-apoio">
              Aula {index} de {total}
            </span>
            <h1 className="font-heading text-subtitulo font-medium text-mt-green-dark sm:text-titulo">
              {modulo.titulo}
            </h1>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              onClick={() => anteriorId && router.push(`/content/modulo/${anteriorId}`)}
              disabled={!anteriorId}
              className="flex size-10 items-center justify-center rounded-full border border-mt-border text-mt-green-dark transition-colors hover:border-mt-green disabled:cursor-default disabled:opacity-35 sm:size-11"
              aria-label="Aula anterior"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              onClick={() => proximoId && router.push(`/content/modulo/${proximoId}`)}
              disabled={!proximoId}
              className="flex size-10 items-center justify-center rounded-full border border-mt-border text-mt-green-dark transition-colors hover:border-mt-green disabled:cursor-default disabled:opacity-35 sm:size-11"
              aria-label="Próxima aula"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>
        </div>

        {/* Vídeo */}
        {modulo.videoId ? (
          <div
            className="w-full overflow-hidden rounded-xl aspect-video bg-mt-black"
          >
            <iframe
              src={`https://www.youtube.com/embed/${modulo.videoId}`}
              title={modulo.titulo}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="size-full border-0"
            />
          </div>
        ) : (
          <div
            className="flex w-full items-center justify-center rounded-xl aspect-video bg-mt-green-sup border-linha border-mt-border"
          >
            <span className="text-sm text-mt-apoio">
              Vídeo em breve
            </span>
          </div>
        )}

        {/* Conteúdo escrito */}
        {blocos.length > 0 && (
          <button
            onClick={() => setLeituraAberta(true)}
            className="flex items-center justify-center gap-2 rounded-xl px-5 py-4 text-sm font-semibold transition-opacity hover:opacity-90 bg-mt-green-sup border-linha border-mt-border text-mt-green-dark"
          >
            <BookOpen className="size-4 text-mt-green" />
            Ler conteúdo da aula
          </button>
        )}
      </div>

      <ModulosSidebar modulos={MODULOS} moduloAtualId={modulo.id} concluidas={concluidas} />
      </div>
    </div>

    <LeituraModuloOverlay
      titulo={modulo.titulo}
      blocos={blocos}
      aberto={leituraAberta}
      onFechar={() => setLeituraAberta(false)}
    />

    {/* Ação de conclusão — fixa no rodapé */}
    <div
      className="sticky bottom-0 flex justify-center px-6 py-4 bg-white border-t-linha border-mt-border"
    >
      <button
        onClick={toggleConcluida}
        className={`flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition-[background-color,color,border-color,opacity] hover:opacity-90 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-mt-green-dark ${
          concluida
            ? 'border border-mt-green bg-white text-mt-green'
            : 'bg-mt-green text-white'
        }`}
        aria-label={concluida ? 'Desmarcar aula como concluída' : 'Marcar aula como concluída'}
      >
        {concluida ? (
          <>
            <Check className="size-4" strokeWidth={3} />
            Aula concluída
          </>
        ) : (
          'Marcar aula como concluída'
        )}
      </button>
    </div>
    </div>
  )
}
