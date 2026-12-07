'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useFormStatus } from 'react-dom'
import { LogOut, Plus } from 'lucide-react'
import { Dica } from '@/components/Dica'
import { logout } from '@/app/actions/auth'
import { ITENS_RAIL } from '@/lib/navegacao'
import { cn } from '@/lib/utils'

type Props = {
  nomeUsuario: string
  /** Abre o MenuConta (avatar no rodapé do rail). */
  onAbrirConta?: () => void
}

// Rail de ícones do computador (o contador de membros fica na barra de topo), como na referência: duas cápsulas brancas
// flutuando sobre o fundo, só com ícones. Item ativo = círculo escuro com ícone
// branco. Todo item tem tooltip (hover e foco de teclado) e aria-label, porque
// sem rótulo visível o ícone sozinho não se explica.
const BOTAO =
  'flex size-11 items-center justify-center rounded-full transition-colors duration-200 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-mt-green-dark'

function BotaoSair() {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      aria-label="Sair"
      className={cn(BOTAO, 'text-mt-apoio hover:bg-mt-green-sup hover:text-mt-green-dark disabled:opacity-60')}
    >
      <LogOut className="size-5 -scale-x-100" strokeWidth={1.9} aria-hidden />
    </button>
  )
}

export function Sidebar({ nomeUsuario, onAbrirConta }: Props) {
  const pathname = usePathname()
  const inicial = nomeUsuario.trim().charAt(0).toUpperCase()

  return (
    <aside className="flex h-full w-rail flex-col justify-between px-4 pb-4">
      {/* Cápsula 1 — navegação */}
      <nav aria-label="Menu lateral" className="flex flex-col items-center gap-1.5 rounded-full bg-white p-2.5 shadow-mt-1">
        {ITENS_RAIL.map(({ href, label, icone: Icone, ativa }) => {
          const atual = ativa(pathname)
          return (
            <div key={href} className="group relative">
              <Link
                href={href}
                aria-label={label}
                aria-current={atual ? 'page' : undefined}
                className={cn(
                  BOTAO,
                  atual ? 'bg-mt-green-dark text-white' : 'text-mt-apoio hover:bg-mt-green-sup hover:text-mt-green-dark'
                )}
              >
                <Icone className="size-5" strokeWidth={1.9} aria-hidden />
              </Link>
              <Dica>{label}</Dica>
            </div>
          )
        })}

        <div className="group relative mt-1">
          <Link href="/mapa/preparacao" aria-label="Novo mapa" className={cn(BOTAO, 'bg-mt-green text-white hover:opacity-90')}>
            <Plus className="size-5" strokeWidth={2.2} aria-hidden />
          </Link>
          <Dica>Novo mapa</Dica>
        </div>
      </nav>

      {/* Cápsula 2 — conta, membros e sair */}
      <div className="flex flex-col items-center gap-1.5 rounded-full bg-white p-2.5 shadow-mt-1">
        <div className="group relative">
          <button type="button" onClick={onAbrirConta} aria-label="Conta e configurações" className={cn(BOTAO, 'hover:bg-mt-green-sup')}>
            <span className="flex size-9 items-center justify-center rounded-full bg-mt-green-sup font-heading text-sm font-bold text-mt-green-dark">
              {inicial}
            </span>
          </button>
          <Dica>Conta e configurações</Dica>
        </div>

        <form action={logout} className="group relative">
          <BotaoSair />
          <Dica>Sair</Dica>
        </form>
      </div>
    </aside>
  )
}
