import Link from 'next/link'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'

// Botão flutuante de "adicionar" do celular: o mesmo em toda tela que cria algo
// (objetivos, mapas…). Canto inferior direito, acima do menu inferior e da safe
// area do iPhone. No computador cada tela tem seu botão no próprio layout.
const POSICAO = 'fixed bottom-24 right-5 z-30 shadow-mt-2 lg:hidden'
const ESTILO = { marginBottom: 'env(safe-area-inset-bottom)' }

type Props = { rotulo: string } & ({ href: string; onClick?: never } | { onClick: () => void; href?: never })

export function BotaoAdicionar({ rotulo, href, onClick }: Props) {
  const icone = <Plus className="size-5" aria-hidden />

  if (href) {
    return (
      <Button asChild size="icon" className={POSICAO} style={ESTILO}>
        <Link href={href} aria-label={rotulo}>{icone}</Link>
      </Button>
    )
  }
  return (
    <Button type="button" size="icon" onClick={onClick} aria-label={rotulo} className={POSICAO} style={ESTILO}>
      {icone}
    </Button>
  )
}
