'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Mail, Map, Menu, MessageCircle, Users, Youtube } from 'lucide-react'
import { Dica } from '@/components/Dica'
import { ABAS } from '@/lib/navegacao'
import { cn } from '@/lib/utils'

type Props = {
  nomeUsuario: string
  /** Total de membros: aparece na cápsula de ações do topo (computador). */
  totalMembros?: number | null
  /** Celular: o ≡ e o avatar abrem o menu "Mais". No computador o avatar fica no rodapé do rail. */
  onMenuClick?: () => void
}

export function Header({ nomeUsuario, totalMembros, onMenuClick }: Props) {
  const inicial = nomeUsuario.trim().charAt(0).toUpperCase()
  const pathname = usePathname()

  return (
    <>
    <header className="flex min-h-14 lg:hidden shrink-0 items-center justify-between gap-3 px-4 pt-[env(safe-area-inset-top)] sm:px-5">
      {/* Mobile: ≡ + logo. No desktop o logo vive no topo do rail. */}
      <div className="flex min-w-0 items-center gap-1 lg:hidden">
        {onMenuClick && (
          <button
            type="button"
            onClick={onMenuClick}
            aria-label="Abrir menu"
            className="-ml-2.5 flex size-11 shrink-0 items-center justify-center rounded-full text-mt-green-dark transition-colors hover:bg-mt-off-white focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-mt-green-dark"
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

        {/* No celular o avatar abre o menu "Mais"; no desktop o avatar está no rail. */}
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
      </div>
    </header>

    <BarraTopo pathname={pathname} totalMembros={totalMembros} />
    </>
  )
}

// Barra de topo do computador, como na referência: logo em pílula à esquerda
// (alinhado ao rail), abas em pílula no centro (os 5 pontos principais) e as
// ações externas numa cápsula à direita. A conta fica no rodapé do rail.
const ICONE_LINK =
  'flex size-10 items-center justify-center rounded-full text-mt-apoio transition-colors hover:bg-mt-green-sup hover:text-mt-green-dark focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-mt-green-dark'

function BarraTopo({ pathname, totalMembros }: { pathname: string; totalMembros?: number | null }) {
  return (
    <header className="hidden shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-4 px-4 pb-4 pt-4 lg:grid">
      <Link
        href="/dashboard"
        className="flex items-center gap-2.5 justify-self-start rounded-full bg-white py-2 pl-2.5 pr-5 shadow-mt-1 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-mt-green-dark"
      >
        <span className="flex size-9 items-center justify-center rounded-full bg-mt-green">
          <Map className="size-[18px] text-white" aria-hidden />
        </span>
        <span className="font-heading text-[17px] font-bold lowercase tracking-[-0.02em] text-mt-green-dark">Trilha</span>
      </Link>

      <nav aria-label="Seções principais" className="flex items-center gap-1 rounded-full bg-white p-1.5 shadow-mt-1">
        {ABAS.map(({ href, label, ativa }) => {
          const atual = ativa(pathname)
          return (
            <Link
              key={href}
              href={href}
              aria-current={atual ? 'page' : undefined}
              className={cn(
                'rounded-full px-5 py-2.5 text-sm font-medium transition-colors duration-200 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-mt-green-dark',
                atual ? 'bg-mt-green-dark text-white' : 'text-mt-apoio hover:bg-mt-green-sup hover:text-mt-green-dark'
              )}
            >
              {label}
            </Link>
          )
        })}
      </nav>

      <div className="flex items-center gap-1 justify-self-end rounded-full bg-white p-1.5 shadow-mt-1">
        {typeof totalMembros === 'number' && (
          <div className="group relative">
            <div
              tabIndex={0}
              aria-label={`${totalMembros.toLocaleString('pt-BR')} ${totalMembros === 1 ? 'membro' : 'membros'} na comunidade`}
              className="flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-mt-apoio focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-mt-green-dark"
            >
              <Users className="size-5" strokeWidth={1.9} aria-hidden />
              {totalMembros.toLocaleString('pt-BR')}
            </div>
            <Dica posicao="abaixo">{`${totalMembros.toLocaleString('pt-BR')} ${totalMembros === 1 ? 'membro' : 'membros'} na comunidade`}</Dica>
          </div>
        )}

        <div className="group relative">
          <Link href="https://www.youtube.com/@mindtrail_co" target="_blank" rel="noopener noreferrer" aria-label="Abrir o canal no YouTube" className={ICONE_LINK}>
            <Youtube className="size-5" strokeWidth={1.9} aria-hidden />
          </Link>
          <Dica posicao="abaixo">Ver o canal no YouTube</Dica>
        </div>

        <div className="group relative">
          <Link
            href="https://themindtrail.substack.com/subscribe?utm_source=mapa-da-vida&utm_medium=header&utm_campaign=header-fixo"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Assinar a newsletter"
            className={ICONE_LINK}
          >
            <Mail className="size-5" strokeWidth={1.9} aria-hidden />
          </Link>
          <Dica posicao="abaixo">Assinar a newsletter</Dica>
        </div>

        <div className="group relative">
          <Link
            href="https://chat.whatsapp.com/BmXD97eGDEYEgRMXI0fN7R"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Entrar no grupo do WhatsApp"
            className="flex size-10 items-center justify-center rounded-full bg-[#25D366] text-white transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-mt-green-dark"
          >
            <MessageCircle className="size-5" strokeWidth={1.9} aria-hidden />
          </Link>
          <Dica posicao="abaixo-fim">Entrar no grupo do WhatsApp</Dica>
        </div>
      </div>
    </header>
  )
}
