'use client'

import { useState } from 'react'
import { Sidebar } from './Sidebar'
import { Header } from './Header'
import { NavInferior } from './NavInferior'
import { MenuConta } from './MenuConta'
import { RegistroServiceWorker } from './RegistroServiceWorker'
import { CabecalhoPagina } from '@/components/ui/CabecalhoPagina'

type Props = {
  /** Título da página. Vazio/ausente quando a própria tela já traz o título.
      Renderizado como h1 grande dentro do conteúdo, não mais no Header. */
  titulo?: string
  /** H2 de apoio abaixo do título. */
  subtitulo?: React.ReactNode
  nomeUsuario: string
  /** Total de cadastrados, exibido no rail (rodapé) e no MenuConta. */
  totalMembros?: number | null
  /** Largura do contêiner do título; use a mesma largura do conteúdo da tela. */
  largura?: 'estreita' | 'media' | 'larga' | 'dupla'
  children: React.ReactNode
}

// Computador: rail de ícones (Sidebar) à esquerda. Celular: menu inferior
// (NavInferior), e o ≡ e o avatar do Header abrem o menu "Mais" (MenuConta).
//
// h-dvh, não h-screen: no iPhone, 100vh inclui a barra do Safari e o menu
// inferior nasceria escondido atrás dela.
export function AuthLayout({ titulo = '', subtitulo, nomeUsuario, totalMembros, largura = 'media', children }: Props) {
  const [menuAberto, setMenuAberto] = useState(false)

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-mt-off-white">
      <Header nomeUsuario={nomeUsuario} totalMembros={totalMembros} onMenuClick={() => setMenuAberto(true)} />

      <div className="flex min-h-0 flex-1">
        {/* Rail de ícones — visível apenas em lg+ */}
        <div className="hidden h-full lg:flex">
          <Sidebar
            nomeUsuario={nomeUsuario}
            onAbrirConta={() => setMenuAberto(true)}
          />
        </div>

        <main className="flex-1 overflow-y-auto">
          {titulo ? (
            <div className={`pagina pagina-${largura} !pb-0`}>
              <CabecalhoPagina titulo={titulo} subtitulo={subtitulo} semMargem />
            </div>
          ) : null}
          {children}
        </main>
      </div>

      <NavInferior />

      <RegistroServiceWorker />
      <MenuConta
        aberto={menuAberto}
        onFechar={() => setMenuAberto(false)}
        nomeUsuario={nomeUsuario}
        totalMembros={totalMembros}
      />
    </div>
  )
}
