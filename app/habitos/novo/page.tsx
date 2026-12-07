import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { contarMembros } from '@/lib/membros'
import { LIMITE_HABITOS_ATIVOS, podeCriarHabito } from '@/lib/habitos'
import { AuthLayout } from '@/components/AuthLayout'
import { Button } from '@/components/ui/button'
import { FormularioHabito } from '@/components/habitos/FormularioHabito'
import { statusDoUltimoMapa } from '../ultimo-mapa'
import { CabecalhoPagina } from '@/components/ui/CabecalhoPagina'

export const dynamic = 'force-dynamic'

export default async function NovoHabitoPage() {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/auth/login')

  const [{ data: profile }, { count }, statusPorArea, totalMembros] = await Promise.all([
    supabase.from('profiles').select('nome').eq('id', user.id).single(),
    supabase
      .from('habitos')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .is('arquivado_em', null),
    statusDoUltimoMapa(supabase, user.id),
    contarMembros(),
  ])

  return (
    <AuthLayout nomeUsuario={profile?.nome ?? user.email ?? ''} totalMembros={totalMembros}>
      {podeCriarHabito(count ?? 0) ? (
        <FormularioHabito statusPorArea={statusPorArea} />
      ) : (
        <div className="pagina pagina-estreita flex flex-col items-start gap-4">
          <CabecalhoPagina
            semMargem
            titulo={<>Você já tem {LIMITE_HABITOS_ATIVOS} hábitos</>}
            subtitulo="Poucos hábitos cumpridos valem mais que muitos evitados. Arquive um para começar outro."
          />
          <Button asChild>
            <Link href="/habitos">Voltar aos hábitos</Link>
          </Button>
        </div>
      )}
    </AuthLayout>
  )
}
