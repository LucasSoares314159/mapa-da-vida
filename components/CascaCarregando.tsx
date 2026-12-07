'use client'

import { Header } from './Header'
import { NavInferior } from './NavInferior'
import { Sidebar } from './Sidebar'
import { CabecalhoPagina } from '@/components/ui/CabecalhoPagina'

type Props = {
  /** Título do Header, quando a rota já o conhece; sem ele, um esqueleto. */
  titulo?: string
  /** Mesma largura que a tela real usa no AuthLayout (evita o salto ao carregar). */
  largura?: 'estreita' | 'media' | 'larga' | 'dupla'
  /** A tela real põe o título dentro do próprio conteúdo: a casca não desenha cabeçalho. */
  semCabecalho?: boolean
  children: React.ReactNode
}

// Moldura dos `loading.tsx` das telas com AuthLayout. O AuthLayout é montado por
// cada página, não por um layout de rota: sem esta casca, a tela de carregamento
// mostraria só o esqueleto, e o Header e o menu inferior sumiriam e voltariam a
// cada troca de tela. Com ela, o toque numa aba acende a aba de destino na hora
// (o NavInferior lê o pathname novo) e só o miolo espera o servidor.
export function CascaCarregando({ titulo, largura = 'media', semCabecalho, children }: Props) {
  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-mt-off-white">
      <Header
        nomeUsuario=""
        // O ≡ aparece também aqui, para o título não pular de lugar quando a tela chega.
        onMenuClick={() => {}}
      />

      <div className="flex min-h-0 flex-1">
        <div className="hidden h-full lg:flex">
          <Sidebar nomeUsuario="" />
        </div>

        <main className="flex-1 overflow-y-auto" aria-busy="true">
          {!semCabecalho && (
            <div className={`pagina pagina-${largura} !pb-0`}>
              {titulo ? (
                <CabecalhoPagina titulo={titulo} semMargem />
              ) : (
                <span className="block h-9 w-56 animate-pulse rounded-elemento bg-mt-border/50" />
              )}
            </div>
          )}
          {children}
        </main>
      </div>

      <NavInferior />
    </div>
  )
}
