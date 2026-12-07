import { cn } from '@/lib/utils'

type Props = {
  /** H1 da tela. */
  titulo: React.ReactNode
  /** H2 de apoio (Lora minúscula, `.apoio`). Opcional. */
  subtitulo?: React.ReactNode
  /** Linha pequena acima do H1 (ex.: "Aula 2 de 8"). Opcional. */
  sobretitulo?: React.ReactNode
  /** Conteúdo à direita (navegação, contador). Opcional. */
  acao?: React.ReactNode
  /** Sem a margem inferior padrão (mb-titulo). */
  semMargem?: boolean
  className?: string
}

/**
 * Cabeçalho padrão das telas internas: H1 (Satoshi, `text-titulo`) seguido do H2
 * de apoio (`.apoio`). Toda tela usa este componente — não escreva H1/H2 soltos.
 */
export function CabecalhoPagina({ titulo, subtitulo, sobretitulo, acao, semMargem, className }: Props) {
  return (
    <header className={cn('flex items-start justify-between gap-4', !semMargem && 'mb-titulo', className)}>
      <div className="flex min-w-0 flex-col gap-1">
        {sobretitulo ? <span className="text-sm text-mt-apoio">{sobretitulo}</span> : null}
        <h1 className="font-heading text-titulo text-mt-green-dark">{titulo}</h1>
        {subtitulo ? <h2 className="apoio max-w-[640px] font-normal">{subtitulo}</h2> : null}
      </div>
      {acao ? <div className="shrink-0">{acao}</div> : null}
    </header>
  )
}
