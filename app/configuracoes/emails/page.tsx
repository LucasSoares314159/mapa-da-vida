import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { contarMembros } from '@/lib/membros'
import { AuthLayout } from '@/components/AuthLayout'
import { PreferenciasEmailForm } from '@/components/configuracoes/PreferenciasEmailForm'
import { PREFERENCIAS_PADRAO, type PreferenciasEmail } from '@/lib/preferencias-email'

export const dynamic = 'force-dynamic'

export default async function ConfiguracoesEmailsPage() {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const [{ data: profile }, { data: prefs }, totalMembros] = await Promise.all([
    supabase.from('profiles').select('nome').eq('id', user.id).single(),
    supabase.from('preferencias_email').select('*').eq('user_id', user.id).maybeSingle(),
    contarMembros(),
  ])

  const inicial: PreferenciasEmail = { ...PREFERENCIAS_PADRAO, ...(prefs ?? {}) }

  return (
    <AuthLayout nomeUsuario={profile?.nome ?? user.email ?? ''} totalMembros={totalMembros}>
      <PreferenciasEmailForm inicial={inicial} />
    </AuthLayout>
  )
}
