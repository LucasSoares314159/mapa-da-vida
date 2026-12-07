import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { contarMembros } from '@/lib/membros'
import { AuthLayout } from '@/components/AuthLayout'
import { ConfiguracoesConta } from '@/components/configuracoes/ConfiguracoesConta'

export const dynamic = 'force-dynamic'

export default async function ConfiguracoesPage() {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const [{ data: profile }, totalMembros] = await Promise.all([
    supabase.from('profiles').select('nome').eq('id', user.id).single(),
    contarMembros(),
  ])

  return (
    <AuthLayout nomeUsuario={profile?.nome ?? user.email ?? ''} totalMembros={totalMembros}>
      <ConfiguracoesConta email={user.email ?? ''} />
    </AuthLayout>
  )
}
