import { CascaCarregando } from '@/components/CascaCarregando'
import { Skeleton } from '@/components/ui/skeleton'

// Espelha a tela: o título mora dentro do conteúdo (como na página real), a lista
// fica na coluna principal e Resumo + Evolução na lateral de 320px em lg.
function Esqueleto() {
  return (
    <div className="pagina pagina-dupla">
      <div className="mb-titulo flex flex-col gap-2">
        <h1 className="font-heading text-titulo text-mt-green-dark">Seus mapas</h1>
        <Skeleton className="h-5 w-72 max-w-full" />
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-4">
          <Skeleton className="h-11 w-full rounded-full" />
          {[0, 1, 2].map((i) => (
            <div key={i} className="card-mt p-card-lg">
              <div className="flex items-center justify-between">
                <div className="flex flex-col gap-2">
                  <Skeleton className="h-4 w-36" />
                  <Skeleton className="h-3 w-24" />
                </div>
                <div className="flex items-center gap-2">
                  <Skeleton className="h-7 w-10 rounded-badge" />
                  <Skeleton className="h-7 w-10 rounded-badge" />
                  <Skeleton className="h-7 w-10 rounded-badge" />
                </div>
              </div>
              <div className="mt-4 border-t-linha border-mt-border pt-3">
                <div className="flex gap-4">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-4 w-32" />
                </div>
              </div>
            </div>
          ))}
        </div>

        <aside className="flex flex-col gap-6">
          <Skeleton className="h-[260px] w-full rounded-card" />
          <Skeleton className="h-[300px] w-full rounded-card" />
        </aside>
      </div>
    </div>
  )
}

export default function DashboardLoading() {
  return (
    <CascaCarregando semCabecalho>
      <Esqueleto />
    </CascaCarregando>
  )
}
