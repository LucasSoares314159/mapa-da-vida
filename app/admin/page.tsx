import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { contarMembros } from '@/lib/membros'
import { carregarMetricas, periodoDe, type IdPeriodo, PERIODOS, DIAS_RISCO } from '@/lib/metricas'
import { AuthLayout } from '@/components/AuthLayout'
import { Kpi } from '@/components/admin/Kpi'
import { PainelMetricas } from '@/components/admin/PainelMetricas'
import { TabelaAlunos } from '@/components/admin/TabelaAlunos'

// Métricas sempre frescas — sem cache entre visitas.
export const dynamic = 'force-dynamic'

export default async function AdminPage({
  searchParams,
}: {
  searchParams: { periodo?: string }
}) {
  const supabase = createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')

  const periodoId = (PERIODOS.find((p) => p.id === searchParams.periodo)?.id ??
    'tudo') as IdPeriodo

  const [{ data: profile }, totalMembros, m] = await Promise.all([
    supabase.from('profiles').select('nome').eq('id', user.id).single(),
    contarMembros(),
    carregarMetricas(periodoDe(periodoId)),
  ])

  const nomeUsuario = profile?.nome ?? user.email ?? ''

  // Drop-off só é informativo onde há volume suficiente para significar algo.
  const piorModulo = [...m.porModulo]
    .filter((x) => x.chegaram >= 3)
    .sort((a, b) => b.dropoff - a.dropoff)[0]

  return (
    <AuthLayout titulo="Back Office" subtitulo="Visão geral da plataforma." nomeUsuario={nomeUsuario} totalMembros={totalMembros}>
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-6 py-8">

        <Link
          href="/admin/modulos"
          className="flex w-fit items-center gap-1.5 text-sm font-medium text-mt-green-dark transition-colors hover:text-mt-green"
        >
          Editar conteúdo dos módulos →
        </Link>

        {/* Base */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Kpi rotulo="Base paga" valor={m.totalAlunos} sublabel="Turma 1 + Turma 2" />
          <Kpi rotulo="Turma 1" valor={m.turma1.total} sublabel="até julho" />
          <Kpi rotulo="Turma 2" valor={m.turma2.total} sublabel="desde 17/08" />
          <Kpi
            rotulo="Em risco"
            valor={m.turma2.emRisco}
            sublabel={`Turma 2 · ${DIAS_RISCO}+ dias parada`}
            tom={m.turma2.emRisco > m.turma2.total * 0.45 ? 'critico' : 'alerta'}
          />
        </div>

        {/* Monitor de Hábitos: só agregados, nunca o nome dos hábitos. */}
        <section className="flex flex-col gap-3">
          <div>
            <h2 className="font-heading text-subtitulo font-medium text-mt-green-dark">Monitor de Hábitos</h2>
            <p className="text-sm text-mt-apoio">
              {m.habitos.lancamento
                ? <>Primeiro hábito criado em {m.habitos.lancamento.split('-').reverse().join('/')}. Adesão baixa logo após o lançamento é esperada, não é gargalo.</>
                : <>Nenhum aluno criou hábito ainda.</>}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Kpi
              rotulo="Criaram hábito"
              valor={m.habitos.adotaram}
              sublabel={m.totalAlunos ? `${Math.round((m.habitos.adotaram / m.totalAlunos) * 100)}% da base` : undefined}
            />
            <Kpi rotulo="Marcaram em 7 dias" valor={m.habitos.ativos7d} sublabel="marcou ao menos um hábito" />
            <Kpi rotulo="Hábitos por pessoa" valor={m.habitos.mediaAtivos.toLocaleString('pt-BR')} sublabel="ativos, entre quem criou" />
            <Kpi
              rotulo="Constância média"
              valor={m.habitos.constanciaMedia === null ? '—' : `${m.habitos.constanciaMedia}%`}
              sublabel={m.habitos.comConstancia ? `${m.habitos.comConstancia} com semana fechada` : 'ainda sem semana fechada'}
            />
          </div>
        </section>

        <Suspense fallback={<div className="h-64 rounded-elemento border border-mt-border bg-mt-surface" />}>
          <PainelMetricas metricas={m} periodo={periodoId} />
        </Suspense>

        {/* Conteúdo, base inteira */}
        <section className="flex flex-col gap-3">
          <div>
            <h2 className="font-heading text-subtitulo font-medium text-mt-green-dark">
              Drop-off por módulo
            </h2>
            <p className="text-sm text-mt-apoio">
              Base inteira. De quem chegou ao módulo, quantos não o concluíram.
              {piorModulo && piorModulo.dropoff > 0 ? (
                <> Maior queda: <strong>{piorModulo.titulo.replace(/ —.*/, '')}</strong>.</>
              ) : (
                <> Ainda sem volume para apontar um gargalo.</>
              )}
            </p>
          </div>
          <div className="overflow-x-auto rounded-elemento border border-mt-border bg-mt-surface">
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="border-b border-mt-border bg-mt-off-white">
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-mt-apoio">Módulo</th>
                  <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-mt-apoio">Chegaram</th>
                  <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-mt-apoio">Concluíram</th>
                  <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-mt-apoio">Drop-off</th>
                </tr>
              </thead>
              <tbody>
                {m.porModulo.map((mod) => (
                  <tr key={mod.id} className="border-b border-mt-border last:border-0">
                    <td className="px-4 py-3 text-mt-green-dark">
                      {mod.titulo.replace(/ —/, ' ·')}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-mt-apoio">{mod.chegaram}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-mt-apoio">{mod.concluiram}</td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {mod.chegaram === 0 ? (
                        <span className="text-xs text-mt-apoio">—</span>
                      ) : (
                        <span
                          className="rounded-full px-2 py-1 text-xs font-medium"
                          style={
                            mod.dropoff > 30
                              ? { backgroundColor: '#F6E0E0', color: '#C05050' }
                              : mod.dropoff > 15
                              ? { backgroundColor: '#FBF1DA', color: '#8a6d20' }
                              : { backgroundColor: '#E8F1EC', color: '#3F8C74' }
                          }
                        >
                          {mod.dropoff}%
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Alunos */}
        <section className="flex flex-col gap-3">
          <div>
            <h2 className="font-heading text-subtitulo font-medium text-mt-green-dark">
              Alunos
            </h2>
            <p className="text-sm text-mt-apoio">
              Quem puxar hoje. Sem observações do Mapa nem texto de objetivos.
            </p>
          </div>
          <TabelaAlunos alunos={m.alunos} />
        </section>

      </div>
    </AuthLayout>
  )
}
