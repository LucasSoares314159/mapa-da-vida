import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'

// Indicador visual de "concluído" — fonte única da regra que estava
// reimplementada na lista de aulas (TrilhaConteudo) e no checklist do leitor
// (ConteudoModulo), antes com cores soltas: feito = mt-green com check branco;
// senão = contorno na hairline. É presentacional e aria-hidden; o estado é
// anunciado pelo controle que o envolve (aria-label/aria-pressed), para o leitor
// de tela não repetir. A interação fica com quem chama, porque o alvo de clique
// difere: na aula o próprio indicador é o botão; no checklist, a linha inteira.

type Props = {
  feito: boolean
  /** círculo (aula) ou quadrado (item de checklist). */
  forma?: 'circulo' | 'quadrado'
  /** realça a borda no hover — para quando o próprio indicador é o alvo de clique. */
  comHover?: boolean
  className?: string
}

export function IndicadorConcluido({ feito, forma = 'circulo', comHover = false, className }: Props) {
  return (
    <span
      aria-hidden
      className={cn(
        'flex shrink-0 items-center justify-center transition-colors',
        forma === 'circulo' ? 'size-5 rounded-full' : 'size-4 rounded-[4px]',
        feito ? 'bg-mt-green' : 'border-[1.5px] border-mt-border',
        !feito && comHover && 'hover:border-mt-green',
        className
      )}
    >
      {feito && (
        <Check className={cn('text-white', forma === 'circulo' ? 'size-3' : 'size-2.5')} strokeWidth={3} />
      )}
    </span>
  )
}
