import Link from 'next/link'
import { AlertTriangle, CircleCheck, Map, Plus, Sparkles, type LucideIcon } from 'lucide-react'
import { CORES_STATUS } from '@/lib/cores-status'
import { calcularResumoEvolucao } from '@/lib/resumo-evolucao'
import type { Mapa } from '@/types'

type Props = { mapas: Mapa[] }

function sinal(n: number): string {
  return n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '0'
}

type Variacao = { texto: string; tom: 'verde' | 'vermelho' | 'neutro' }

/** Variação colorida pelo efeito: verde = melhorou, vermelho = piorou, cinza = igual. */
function variacao(delta: number, maisEhMelhor: boolean): Variacao {
  if (delta === 0) return { texto: '0', tom: 'neutro' }
  return { texto: sinal(delta), tom: delta > 0 === maisEhMelhor ? 'verde' : 'vermelho' }
}

// Padrão de métrica da referência: ícone em círculo + valor grande + rótulo
// pequeno em cinza. Sem cor nova.
function Metrica({
  icone: Icone,
  valor,
  rotulo,
  detalhe,
}: {
  icone: LucideIcon
  valor: string | number
  rotulo: string
  detalhe?: Variacao
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-mt-green-sup text-mt-green-dark">
        <Icone className="size-5" strokeWidth={1.9} aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="font-heading text-2xl font-bold leading-none text-mt-green-dark">
          {valor}
          {detalhe && (
            <span
              className="ml-2 text-sm font-semibold"
              style={detalhe.tom === 'neutro' ? undefined : { color: CORES_STATUS[detalhe.tom].texto }}
            >
              {detalhe.texto}
            </span>
          )}
        </p>
        <p className="mt-0.5 text-sm text-mt-apoio">{rotulo}</p>
      </div>
    </div>
  )
}

/** Coluna lateral do dashboard: evolução dos últimos 12 meses e o CTA de novo mapa. */
export function DashboardResumo({ mapas }: Props) {
  const r = calcularResumoEvolucao(mapas)

  return (
    <div className="card-mt flex flex-col gap-5 p-card-lg">
      <div className="flex flex-col gap-1">
        <h2 className="font-sans text-rotulo font-medium uppercase text-mt-apoio">Resumo</h2>
        <p className="text-sm text-mt-apoio">Últimos 12 meses</p>
      </div>

      <div className="flex flex-col gap-4">
        <Metrica
          icone={Map}
          valor={r.mapasNoPeriodo}
          rotulo={r.mapasNoPeriodo === 1 ? 'mapa no período' : 'mapas no período'}
        />
        {r.mapasNoPeriodo > 0 && (
          <>
            <Metrica
              icone={CircleCheck}
              valor={r.verdes}
              detalhe={r.temTrajetoria ? variacao(r.deltaVerdes, true) : undefined}
              rotulo="áreas verdes hoje"
            />
            <Metrica
              icone={AlertTriangle}
              valor={r.urgentes}
              detalhe={r.temTrajetoria ? variacao(r.deltaUrgentes, false) : undefined}
              rotulo="mudanças urgentes hoje"
            />
          </>
        )}
      </div>

      {r.temTrajetoria ? (
        <ul className="flex flex-col gap-1.5 text-sm text-mt-green-dark">
          <li>
            {r.melhoraram} {r.melhoraram === 1 ? 'área melhorou' : 'áreas melhoraram'} e {r.pioraram}{' '}
            {r.pioraram === 1 ? 'piorou' : 'pioraram'} desde o primeiro mapa.
          </li>
          {r.maiorAvanco && <li>Maior avanço: {r.maiorAvanco}.</li>}
          {r.urgentePersistente && (
            <li>Urgente em todos os mapas: {r.urgentePersistente}.</li>
          )}
        </ul>
      ) : (
        <p className="flex items-start gap-2 text-sm text-mt-apoio">
          <Sparkles className="mt-0.5 size-4 shrink-0" aria-hidden />
          {r.mapasNoPeriodo === 0
            ? 'Crie um mapa para começar a acompanhar sua evolução.'
            : 'Faça outro mapa para ver o que mudou ao longo do ano.'}
        </p>
      )}

      <div className="border-t-linha border-mt-border pt-5">
        {/* CTA grande: texto branco sobre mt-green só ≥18px/600 (D5). */}
        <Link
          href="/mapa/preparacao"
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-mt-green px-6 text-[18px] font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-mt-green-dark"
        >
          <Plus className="size-5" aria-hidden />
          Criar novo mapa
        </Link>
      </div>
    </div>
  )
}
