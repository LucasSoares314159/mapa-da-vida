import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { contarMembros } from '@/lib/membros'
import { AuthLayout } from '@/components/AuthLayout'
import { DashboardLista } from '@/components/DashboardLista'
import { DashboardResumo } from '@/components/DashboardResumo'
import { EvolucaoMapas } from '@/components/EvolucaoMapas'
import type { Mapa } from '@/types'
import { CabecalhoPagina } from '@/components/ui/CabecalhoPagina'

export default async function DashboardPage() {
  const supabase = createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')

  const [{ data: profile }, { data: mapasRaw }, totalMembros] = await Promise.all([
    supabase.from('profiles').select('nome').eq('id', user.id).single(),
    supabase
      .from('mapas')
      .select('*, areas(*)')
      .eq('user_id', user.id)
      .order('criado_em', { ascending: false }),
    contarMembros(),
  ])

  const mapas = (mapasRaw ?? []) as Mapa[]
  const nomeUsuario = profile?.nome ?? user.email ?? ''

  return (
    <AuthLayout nomeUsuario={nomeUsuario} totalMembros={totalMembros}>
      {/* Estreita (768px, centralizada) até lg; com a coluna lateral, larga. */}
      <div className="pagina pagina-dupla">
        <CabecalhoPagina
          titulo="Seus mapas"
          subtitulo="Acompanhe a evolução das suas áreas de vida."
        />

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          {/* Coluna principal: a lista é o conteúdo, sem gráfico empurrando-a */}
          <div className="flex min-w-0 flex-col gap-6">
            <DashboardLista mapas={mapas} />
          </div>

          {/* Coluna lateral: resumo e evolução ao lado da lista no computador */}
          <aside className="flex flex-col gap-6">
            <DashboardResumo mapas={mapas} />
            <EvolucaoMapas mapas={mapas} />
          </aside>
        </div>
      </div>
    </AuthLayout>
  )
}
