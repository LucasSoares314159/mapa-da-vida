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

  const [{ data: profile }, { data: progresso }, totalMembros] = await Promise.all([
    supabase.from('profiles').select('nome').eq('id', user.id).single(),
    supabase.from('progresso_aulas').select('modulo_id').eq('user_id', user.id),
    contarMembros(),
  ])

  const nomeUsuario = profile?.nome ?? user.email ?? ''
  const aulasConcluidas = linhasParaIndices(progresso ?? [])

  return (
    <AuthLayout nomeUsuario={nomeUsuario} totalMembros={totalMembros}>
      <div className="pagina pagina-media">
        <TrilhaConteudo nomeUsuario={nomeUsuario} aulasConcluidas={aulasConcluidas} />
      </div>
    </AuthLayout>
  )
}
