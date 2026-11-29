'use client'

import { useEffect } from 'react'

// Error boundary global — o app não tinha nenhum error.tsx (o clássico "estado
// que ninguém abriu"). Genérico de propósito: uma rota com estado de erro
// próprio pode sobrescrever com o seu app/<rota>/error.tsx.

export default function ErroGlobal({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <main className="flex min-h-dvh items-center justify-center bg-mt-off-white px-6">
      <div className="w-full max-w-md text-center">
        <h1 className="text-titulo text-mt-green-dark">Algo deu errado</h1>
        <p className="mt-4 text-base leading-7 text-mt-muted">
          Não foi possível carregar esta tela. Tente de novo.
        </p>
        <button
          type="button"
          onClick={() => reset()}
          className="mt-8 inline-block min-h-11 rounded-full bg-mt-green px-10 py-[13px] text-base font-medium leading-tight text-white transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-mt-green-dark"
        >
          Tentar de novo
        </button>
      </div>
    </main>
  )
}
