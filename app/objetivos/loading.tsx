import { CascaCarregando } from '@/components/CascaCarregando'
import { Skeleton } from '@/components/ui/skeleton'

// Espelha ObjetivosLista: coluna da lista (~600px) + coluna lateral de 320px em lg,
// uma coluna só abaixo disso. Largura "dupla", a mesma do AuthLayout da tela real.
function Esqueleto() {
  return (
    <div className="py-8">
      <div className="pagina pagina-dupla grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="flex min-w-0 flex-col gap-4">
          {/* H2 com a frase do Momento: sem este placeholder a tela saltava */}
          <Skeleton className="h-5 w-72 max-w-full" />
          <div className="flex gap-1 rounded-elemento border border-mt-border bg-white p-1">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-12 flex-1 rounded-elemento" />
            ))}
          </div>
          {[0, 1, 2].map((i) => (
            <div key={i} className="card-mt p-card">
              <div className="flex items-start gap-3">
                <Skeleton className="mt-0.5 size-[22px] shrink-0 rounded-full" />
                <div className="flex flex-1 flex-col gap-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                  <div className="mt-1 flex gap-2">
                    <Skeleton className="h-5 w-14 rounded-badge" />
                    <Skeleton className="h-5 w-20 rounded-badge" />
                  </div>
                </div>
                <div className="flex shrink-0 gap-1">
                  <Skeleton className="size-7 rounded-elemento" />
                  <Skeleton className="size-7 rounded-elemento" />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Coluna lateral: CTA + Conquistas */}
        <aside className="hidden flex-col gap-6 lg:flex">
          <Skeleton className="h-11 w-full rounded-full" />
          <Skeleton className="h-[220px] w-full rounded-card" />
        </aside>
      </div>
    </div>
  )
}

export default function ObjetivosLoading() {
  return (
    <CascaCarregando titulo="Meus Objetivos" largura="dupla">
      <Esqueleto />
    </CascaCarregando>
  )
}
