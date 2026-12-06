import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { contarMembros } from '@/lib/membros'
import { AuthLayout } from '@/components/AuthLayout'
import { DashboardLista } from '@/components/DashboardLista'
import { DashboardResumo } from '@/components/DashboardResumo'
import { EvolucaoMapas } from '@/components/EvolucaoMapas'
import type { Mapa } from '@/types'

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
      <div className="mx-auto w-full max-w-6xl px-6 py-8">
        <h1 className="font-heading text-titulo text-mt-green-dark">Seus mapas</h1>
        <p className="apoio mt-1">Acompanhe a evolução das suas áreas de vida.</p>

        <div className="mt-8 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          {/* Coluna principal */}
          <div className="flex flex-col gap-6">
            {/* Evolução do balanço ao longo do tempo */}
            <EvolucaoMapas mapas={mapas} />

            {/* Lista de mapas */}
            <DashboardLista mapas={mapas} />
          </div>

          {/* Coluna lateral */}
          <aside className="flex flex-col gap-6">
            <DashboardResumo mapas={mapas} />
          </aside>
        </div>
      </div>
    </AuthLayout>
  )
}
