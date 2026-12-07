import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { contarMembros } from '@/lib/membros'
import { AuthLayout } from '@/components/AuthLayout'
import { MomentoContexto } from '@/components/MomentoContexto'
import { ObjetivosLista } from '@/components/objetivos/ObjetivosLista'
import type { Conquista } from '@/lib/conquistas'
import type { Objetivo, MomentoVida } from '@/types'

export const dynamic = 'force-dynamic'

export default async function ObjetivosPage() {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')

  const [{ data: profile }, { data: objetivosRaw }, { data: arquivadosRaw }, { data: rotinaRaw }, { data: momentoRaw }, totalMembros] = await Promise.all([
    supabase.from('profiles').select('nome').eq('id', user.id).single(),
    supabase
      .from('objetivos')
      .select('*')
      .eq('user_id', user.id)
      .neq('status', 'arquivado')
      // Ordem manual primeiro; sem ordem (objetivo anterior à feature) cai no fim.
      .order('ordem', { ascending: true, nullsFirst: false })
      .order('criado_em', { ascending: false }),
    // Concluídos que depois foram arquivados continuam contando nas conquistas.
    supabase
      .from('objetivos')
      .select('id, texto, pilar, concluido_em')
      .eq('user_id', user.id)
      .eq('status', 'arquivado')
      .not('concluido_em', 'is', null),
    supabase
      .from('rotinas')
      .select('percentual_livre, zona')
      .eq('user_id', user.id)
      .maybeSingle(),
    supabase
      .from('momentos_vida')
      .select('*')
      .eq('user_id', user.id)
      .eq('ativo', true)
      .maybeSingle(),
    contarMembros(),
  ])

  const nomeUsuario = profile?.nome ?? user.email ?? ''
  const objetivos = (objetivosRaw ?? []) as Objetivo[]
  const arquivadosConcluidos = (arquivadosRaw ?? []) as Conquista[]
  const momento = (momentoRaw as MomentoVida | null) ?? null

  const zona = (rotinaRaw?.zona as 'privilegio' | 'sacrificio' | undefined) ?? 'privilegio'

  return (
    <AuthLayout titulo="Meus Objetivos" largura="dupla" subtitulo={<MomentoContexto momento={momento} />} nomeUsuario={nomeUsuario} totalMembros={totalMembros}>
      <ObjetivosLista objetivos={objetivos} arquivadosConcluidos={arquivadosConcluidos} zona={zona} momento={momento} />
    </AuthLayout>
  )
}
