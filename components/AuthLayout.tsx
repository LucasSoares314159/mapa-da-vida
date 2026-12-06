'use client'

import { useState } from 'react'
import { Sidebar } from './Sidebar'
import { Header } from './Header'
import { NavInferior } from './NavInferior'
import { MenuConta } from './MenuConta'
import { RegistroServiceWorker } from './RegistroServiceWorker'

type Props = {
  /** Título da página. Vazio/ausente quando a própria tela já traz o título.
      Renderizado como h1 grande dentro do conteúdo, não mais no Header. */
  titulo?: string
  nomeUsuario: string
  /** Total de cadastrados, exibido no MenuConta. */
  totalMembros?: number | null
  children: React.ReactNode
}

// Computador: rail de ícones (Sidebar) à esquerda, e a partir de lg o app inteiro
// fica dentro de uma moldura flutuante arredondada (D1) sobre um fundo mais escuro.
// Celular: sem moldura, menu inferior (NavInferior), e o ≡ e o avatar do Header
// abrem o menu "Mais" (MenuConta) com o que não coube nas abas.
//
// h-dvh, não h-screen: no iPhone, 100vh inclui a barra do Safari e o menu
// inferior nasceria escondido atrás dela.
export function AuthLayout({ titulo = '', nomeUsuario, totalMembros, children }: Props) {
  const [menuAberto, setMenuAberto] = useState(false)

  return (
    <div className="flex h-dvh lg:bg-muted lg:p-casca">
      {/* Moldura flutuante (lg+): o app vira um container arredondado com sombra.
          No mobile é tela cheia; o scroll continua dentro do main (a moldura não rola). */}
      <div className="flex h-full w-full overflow-hidden bg-mt-off-white lg:rounded-casca lg:shadow-mt-3">
        {/* Rail de ícones — visível apenas em lg+ */}
        <div className="hidden h-full lg:flex">
          <Sidebar />
        </div>

        {/* Conteúdo principal */}
        <div className="flex flex-1 flex-col overflow-hidden">
          <Header nomeUsuario={nomeUsuario} onMenuClick={() => setMenuAberto(true)} />
          <main className="flex-1 overflow-y-auto">
            {titulo ? (
              <div className="mx-auto w-full max-w-2xl px-6 pt-8">
                <h1 className="font-heading text-titulo text-mt-green-dark">{titulo}</h1>
              </div>
            ) : null}
            {children}
          </main>
          <NavInferior />
        </div>
      </div>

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
