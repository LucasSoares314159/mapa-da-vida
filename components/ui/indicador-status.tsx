import { cn } from '@/lib/utils'
import { CORES_STATUS, type TomStatus } from '@/lib/cores-status'

// Bolinha + label do semáforo do produto, padrão único.
//
// As cores saem de lib/cores-status.ts (fonte única), que por sua vez aponta
// para os tokens mt-* do tailwind.config.
//
// O label textual é obrigatório de propósito: status nunca é comunicado só por
// cor (mesma regra da acessibilidade do Mapa).

type Props = {
  tom: TomStatus
  label: string
  /** sm: 11px, para linha de chips · md: 12px, para uso isolado */
  tamanho?: 'sm' | 'md'
  className?: string
}

export function IndicadorStatus({ tom, label, tamanho = 'sm', className }: Props) {
  const t = CORES_STATUS[tom]
  const sm = tamanho === 'sm'

  return (
    <span
      className={cn('inline-flex items-center gap-1.5 rounded-badge font-medium', className)}
      style={{
        background: t.fundo,
        border: `1px solid ${t.borda}`,
        color: t.texto,
        fontSize: sm ? '11px' : '12px',
        padding: sm ? '3px 10px' : '4px 11px',
      }}
    >
      <PontoStatus tom={tom} />
      {label}
    </span>
  )
}

/** Só a bolinha, para quando o label já está ao lado no layout. */
export function PontoStatus({ tom }: { tom: TomStatus }) {
  return (
    <span
      aria-hidden
      className="inline-block shrink-0 rounded-full"
      style={{ width: 7, height: 7, background: CORES_STATUS[tom].ponto }}
    />
  )
}
