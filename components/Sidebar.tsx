'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useFormStatus } from 'react-dom'
import { LogOut, Map, Clock, Target, BookOpen, Compass, CircleCheck, Plus } from 'lucide-react'
import { logout } from '@/app/actions/auth'
import { cn } from '@/lib/utils'

type Props = {
  onClose?: () => void
}

// Ordem da navegação: a trilha primeiro, depois as ferramentas na sequência em
// que o método as usa (momento define a intenção → rotina mostra o espaço real →
// objetivos saem dos dois), e os mapas por último, como histórico.
const ITENS_NAV = [
  { href: '/content',   label: 'Conteúdo',        icone: BookOpen },
  { href: '/habitos',   label: 'Meus Hábitos',    icone: CircleCheck },
  { href: '/momento',   label: 'Momento de Vida', icone: Compass },
  { href: '/rotina',    label: 'Minha Rotina',    icone: Clock },
  { href: '/objetivos', label: 'Meus Objetivos',  icone: Target },
  { href: '/dashboard', label: 'Meus Mapas',      icone: Map },
] as const

function BotaoSair() {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      aria-label="Sair"
      title="Sair"
      className="flex size-11 items-center justify-center rounded-full text-mt-apoio transition-colors duration-200 hover:bg-mt-off-white hover:text-mt-green-dark disabled:opacity-60"
    >
      <LogOut className="size-5 shrink-0" aria-hidden />
    </button>
  )
}

// Rail de ícones (desktop): duas cápsulas brancas flutuantes, só ícone. O item
// ativo é um círculo mt-green-dark com ícone branco (o círculo escuro da
// referência, na nossa paleta); hover usa mt-green-sup. O rótulo vira title +
// aria-label, para não perder a descoberta nem a acessibilidade.
export function Sidebar({ onClose }: Props) {
  const pathname = usePathname()

  return (
    <aside className="flex h-full w-rail flex-col gap-3 px-2 py-4">
      {/* Cápsula 1 — navegação principal */}
      <nav
        aria-label="Menu principal"
        className="flex flex-1 flex-col items-center gap-1 overflow-y-auto rounded-full bg-white py-3 shadow-mt-1"
      >
        {ITENS_NAV.map(({ href, label, icone: Icone }) => {
          const ativo = pathname === href

          return (
            <Link
              key={href}
              href={href}
              onClick={onClose}
              aria-label={label}
              title={label}
              className={cn(
                'flex size-11 items-center justify-center rounded-full transition-colors duration-200',
                ativo
                  ? 'bg-mt-green-dark text-white'
                  : 'text-mt-apoio hover:bg-mt-green-sup hover:text-mt-green-dark'
              )}
            >
              <Icone className="size-5" strokeWidth={1.9} aria-hidden />
            </Link>
          )
        })}

        <Link
          href="/mapa/preparacao"
          onClick={onClose}
          aria-label="Novo mapa"
          title="Novo mapa"
          className="mt-2 flex size-11 items-center justify-center rounded-full bg-mt-green text-white transition-opacity duration-200 hover:opacity-90"
        >
          <Plus className="size-5" strokeWidth={2} aria-hidden />
        </Link>
      </nav>

      {/* Cápsula 2 — sair (a conta/contagem de membros vive no MenuConta) */}
      <div className="flex flex-col items-center gap-1 rounded-full bg-white py-2 shadow-mt-1">
        <form action={logout}>
          <BotaoSair />
        </form>
      </div>
    </aside>
  )
}
