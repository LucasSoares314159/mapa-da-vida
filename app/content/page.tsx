import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { contarMembros } from '@/lib/membros'
import { linhasParaIndices } from '@/lib/progresso'
import { AuthLayout } from '@/components/AuthLayout'
import { TrilhaConteudo } from '@/components/TrilhaConteudo'

export default async function ContentPage() {
  const supabase = createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')

  const existe = (tabela: string) =>
    supabase.from(tabela).select('id', { count: 'exact', head: true }).eq('user_id', user.id)

  const [{ data: profile }, { data: progresso }, mapas, momentos, objetivos, habitos, totalMembros] = await Promise.all([
    supabase.from('profiles').select('nome').eq('id', user.id).single(),
    supabase.from('progresso_aulas').select('modulo_id').eq('user_id', user.id),
    existe('mapas'),
    existe('momentos_vida').eq('ativo', true),
    existe('objetivos'),
    existe('habitos'),
    contarMembros(),
  ])

  const nomeUsuario = profile?.nome ?? user.email ?? ''
  const aulasConcluidas = linhasParaIndices(progresso ?? [])

  return (
    <AuthLayout nomeUsuario={nomeUsuario} totalMembros={totalMembros}>
      <div className="pagina pagina-media">
        <TrilhaConteudo
          userId={user.id}
          nomeUsuario={nomeUsuario}
          aulasConcluidas={aulasConcluidas}
          onboarding={{
            mapa: (mapas.count ?? 0) > 0,
            momento: (momentos.count ?? 0) > 0,
            objetivo: (objetivos.count ?? 0) > 0,
            habito: (habitos.count ?? 0) > 0,
          }}
        />
      </div>
    </AuthLayout>
  )
}
