'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useFormStatus } from 'react-dom'
import { LogOut, Map, Clock, Target, BookOpen, Compass, CircleCheck, Plus, Users } from 'lucide-react'
import { logout } from '@/app/actions/auth'
import { cn } from '@/lib/utils'

type Props = {
  onClose?: () => void
  totalMembros?: number | null
  nomeUsuario: string
  /** Abre o MenuConta (item "Conta" no rodapé do rail). */
  onAbrirConta?: () => void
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
      className="flex w-full items-center gap-2.5 rounded-full px-3 py-2.5 text-sm text-mt-apoio transition-colors duration-200 hover:bg-mt-green-sup hover:text-mt-green-dark disabled:opacity-60"
    >
      <LogOut className="size-5 shrink-0" aria-hidden />
      {pending ? 'Saindo…' : 'Sair'}
    </button>
  )
}

// Rail de ícones (desktop), mais largo para caber o rótulo ao lado do ícone:
// logo no topo, cápsula de navegação no meio e, no rodapé, conta (avatar),
// contagem de membros e sair. O item ativo fica em verde-suave.
export function Sidebar({ onClose, totalMembros, nomeUsuario, onAbrirConta }: Props) {
  const pathname = usePathname()
  const inicial = nomeUsuario.trim().charAt(0).toUpperCase()

  return (
    <aside className="flex h-full w-rail flex-col gap-3 p-4">
      {/* Logo */}
      <Link href="/dashboard" className="flex items-center gap-2.5 px-2 py-1.5">
        <span className="flex size-7 items-center justify-center rounded-elemento bg-mt-green">
          <Map className="size-4 text-white" aria-hidden />
        </span>
        <span className="font-heading text-[17px] font-bold lowercase tracking-[-0.02em] text-mt-green-dark">
          Trilha
        </span>
      </Link>

      {/* Cápsula 1 — navegação principal */}
      <nav
        aria-label="Menu principal"
        className="flex flex-1 flex-col gap-1 overflow-y-auto rounded-card bg-white p-2 shadow-mt-1"
      >
        {ITENS_NAV.map(({ href, label, icone: Icone }) => {
          const ativo = pathname === href

          return (
            <Link
              key={href}
              href={href}
              onClick={onClose}
              aria-current={ativo ? 'page' : undefined}
              className={cn(
                'flex items-center gap-2.5 rounded-full px-3 py-2.5 text-sm font-medium transition-colors duration-200',
                ativo
                  ? 'bg-mt-green-sup text-mt-green-dark'
                  : 'text-mt-apoio hover:bg-mt-green-sup hover:text-mt-green-dark'
              )}
            >
              <Icone className="size-5 shrink-0" strokeWidth={1.9} aria-hidden />
              {label}
            </Link>
          )
        })}

        <Link
          href="/mapa/preparacao"
          onClick={onClose}
          className="mt-2 flex min-h-11 items-center justify-center gap-2 rounded-full bg-mt-green px-3 py-2.5 text-sm font-medium text-white transition-opacity duration-200 hover:opacity-90"
        >
          <Plus className="size-5" strokeWidth={2} aria-hidden />
          Novo mapa
        </Link>
      </nav>

      {/* Cápsula 2 — conta, contagem de membros e sair */}
      <div className="flex flex-col gap-1 rounded-card bg-white p-2 shadow-mt-1">
        <button
          type="button"
          onClick={onAbrirConta}
          className="flex items-center gap-2.5 rounded-full px-3 py-2.5 text-sm font-medium text-mt-green-dark transition-colors duration-200 hover:bg-mt-green-sup"
        >
          <span className="flex size-8 items-center justify-center rounded-full bg-mt-green-sup font-heading text-sm font-bold text-mt-green-dark">
            {inicial}
          </span>
          Conta
        </button>

        {typeof totalMembros === 'number' && (
          <div
            className="flex items-center gap-2 px-3 py-1 text-xs text-mt-apoio"
            title={`${totalMembros.toLocaleString('pt-BR')} ${totalMembros === 1 ? 'membro' : 'membros'}`}
          >
            <Users className="size-3.5 shrink-0" aria-hidden />
            {totalMembros.toLocaleString('pt-BR')}
          </div>
        )}

        <form action={logout}>
          <BotaoSair />
        </form>
      </div>
    </aside>
  )
}
