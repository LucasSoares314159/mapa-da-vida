'use client'

import Link from 'next/link'
import { Mail, Map, Menu, MessageCircle, Youtube } from 'lucide-react'

type Props = {
  nomeUsuario: string
  /** Celular: o ≡ e o avatar abrem o menu "Mais". No computador nenhum dos dois aparece como botão. */
  onMenuClick?: () => void
}

export function Header({ nomeUsuario, onMenuClick }: Props) {
  const inicial = nomeUsuario.trim().charAt(0).toUpperCase()

  return (
    <header className="flex min-h-14 shrink-0 items-center justify-between gap-3 px-4 pt-[env(safe-area-inset-top)] sm:px-5">
      {/* Logo à esquerda; no celular o ≡ fica antes, como gesto de abrir o menu. */}
      <div className="flex min-w-0 items-center gap-1">
        {onMenuClick && (
          <button
            type="button"
            onClick={onMenuClick}
            aria-label="Abrir menu"
            className="-ml-2.5 flex size-11 shrink-0 items-center justify-center rounded-full text-mt-green-dark transition-colors hover:bg-mt-off-white focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-mt-green-dark lg:hidden"
          >
            <Menu className="size-5" aria-hidden />
          </button>
        )}
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <span className="flex size-7 items-center justify-center rounded-elemento bg-mt-green">
            <Map className="size-4 text-white" aria-hidden />
          </span>
          <span className="font-heading text-[17px] font-bold lowercase tracking-[-0.02em] text-mt-green-dark">
            Trilha
          </span>
        </Link>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {/* Ordem crescente de destaque, da esquerda para a direita: o grupo é
            a ação de comunidade (entra uma vez e fica), então vem sólido e por
            último, encostado no avatar. Canal e newsletter são visita
            recorrente e dividem o mesmo peso: pílula branca com sombra. Em
            telas estreitas sobram só os ícones. */}
        <Link
          href="https://www.youtube.com/@mindtrail_co"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-white px-2.5 py-1.5 text-xs font-medium text-mt-apoio shadow-mt-1 transition-colors hover:text-[#FF0000] sm:px-3"
          aria-label="Abrir o canal no YouTube"
        >
          <Youtube className="size-3.5 shrink-0" />
          <span className="hidden sm:inline">YouTube</span>
        </Link>

        <Link
          href="https://themindtrail.substack.com/subscribe?utm_source=mapa-da-vida&utm_medium=header&utm_campaign=header-fixo"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-white px-2.5 py-1.5 text-xs font-medium text-mt-apoio shadow-mt-1 transition-colors hover:text-mt-green-dark sm:px-3"
          aria-label="Assinar a newsletter"
        >
          <Mail className="size-3.5 shrink-0" />
          <span className="hidden sm:inline">Newsletter</span>
        </Link>

        <Link
          href="https://chat.whatsapp.com/BmXD97eGDEYEgRMXI0fN7R"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-[#25D366] px-2.5 py-1.5 text-xs font-medium text-white transition-opacity hover:opacity-90 sm:px-3"
          aria-label="Entrar no grupo do WhatsApp"
        >
          <MessageCircle className="size-3.5 shrink-0" />
          <span className="hidden sm:inline">Grupo do WhatsApp</span>
        </Link>

        {/* No celular o avatar abre o menu "Mais"; no computador é só visual. */}
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Abrir menu da conta"
          className="flex size-11 items-center justify-center rounded-full focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-mt-green-dark lg:hidden"
        >
          <span className="flex size-8 items-center justify-center rounded-full bg-mt-green-sup font-heading text-sm font-bold text-mt-green-dark">
            {inicial}
          </span>
        </button>
        <div
          aria-hidden
          className="hidden size-8 items-center justify-center rounded-full bg-mt-green-sup font-heading text-sm font-bold text-mt-green-dark lg:flex"
        >
          {inicial}
        </div>
      </div>
    </header>
  )
}
