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
  /** Abre o MenuConta (avatar no rodapé do rail). */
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

// Rótulo que aparece à direita do ícone no hover/foco (a "segunda camada" do
// menu, como na referência). Sem isso o rail só de ícone não se explica.
function Dica({ texto }: { texto: string }) {
  return (
    <span className="pointer-events-none absolute left-full z-50 ml-3 whitespace-nowrap rounded-full bg-mt-green-dark px-3 py-1 text-xs font-medium text-white opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
      {texto}
    </span>
  )
}

function BotaoSair() {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      aria-label="Sair"
      className="group relative flex size-11 items-center justify-center rounded-full text-mt-apoio transition-colors duration-200 hover:bg-mt-off-white hover:text-mt-green-dark disabled:opacity-60"
    >
      <LogOut className="size-5 shrink-0" aria-hidden />
      <Dica texto={pending ? 'Saindo…' : 'Sair'} />
    </button>
  )
}

// Rail de ícones (desktop): logo no topo, cápsula de navegação no meio e, no
// rodapé, avatar (abre o MenuConta), contagem de membros e sair. Só ícone; o
// rótulo aparece no hover/foco via tooltip, e como aria-label sempre.
export function Sidebar({ onClose, totalMembros, nomeUsuario, onAbrirConta }: Props) {
  const pathname = usePathname()
  const inicial = nomeUsuario.trim().charAt(0).toUpperCase()

  return (
    <aside className="flex h-full w-rail flex-col items-center gap-3 px-2 py-4">
      {/* Logo — alinhado ao rail; a palavra-marca vive no tooltip. */}
      <Link
        href="/dashboard"
        aria-label="Trilha — início"
        className="group relative flex size-10 items-center justify-center rounded-elemento bg-mt-green text-white transition-opacity hover:opacity-90"
      >
        <Map className="size-5" aria-hidden />
        <Dica texto="Trilha" />
      </Link>

      {/* Cápsula 1 — navegação principal */}
      <nav
        aria-label="Menu principal"
        className="flex flex-1 flex-col items-center gap-1 rounded-full bg-white py-3 shadow-mt-1"
      >
        {ITENS_NAV.map(({ href, label, icone: Icone }) => {
          const ativo = pathname === href

          return (
            <Link
              key={href}
              href={href}
              onClick={onClose}
              aria-label={label}
              className={cn(
                'group relative flex size-11 items-center justify-center rounded-full transition-colors duration-200',
                ativo
                  ? 'bg-mt-green-dark text-white'
                  : 'text-mt-apoio hover:bg-mt-green-sup hover:text-mt-green-dark'
              )}
            >
              <Icone className="size-5" strokeWidth={1.9} aria-hidden />
              <Dica texto={label} />
            </Link>
          )
        })}

        <Link
          href="/mapa/preparacao"
          onClick={onClose}
          aria-label="Novo mapa"
          className="group relative mt-2 flex size-11 items-center justify-center rounded-full bg-mt-green text-white transition-opacity duration-200 hover:opacity-90"
        >
          <Plus className="size-5" strokeWidth={2} aria-hidden />
          <Dica texto="Novo mapa" />
        </Link>
      </nav>

      {/* Cápsula 2 — conta, contagem de membros e sair */}
      <div className="flex flex-col items-center gap-1 rounded-full bg-white py-2 shadow-mt-1">
        <button
          type="button"
          onClick={onAbrirConta}
          aria-label="Conta"
          className="group relative flex size-11 items-center justify-center rounded-full focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-mt-green-dark"
        >
          <span className="flex size-8 items-center justify-center rounded-full bg-mt-green-sup font-heading text-sm font-bold text-mt-green-dark">
            {inicial}
          </span>
          <Dica texto="Conta" />
        </button>

        {typeof totalMembros === 'number' && (
          <div
            className="flex items-center gap-1 text-[11px] font-medium text-mt-apoio"
            title={`${totalMembros.toLocaleString('pt-BR')} ${totalMembros === 1 ? 'membro' : 'membros'}`}
          >
            <Users className="size-3 shrink-0" aria-hidden />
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
