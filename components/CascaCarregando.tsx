'use client'

import { Header } from './Header'
import { NavInferior } from './NavInferior'
import { Sidebar } from './Sidebar'

type Props = {
  /** Título do Header, quando a rota já o conhece; sem ele, um esqueleto. */
  titulo?: string
  children: React.ReactNode
}

// Moldura dos `loading.tsx` das telas com AuthLayout. O AuthLayout é montado por
// cada página, não por um layout de rota: sem esta casca, a tela de carregamento
// mostraria só o esqueleto, e o Header e o menu inferior sumiriam e voltariam a
// cada troca de tela. Com ela, o toque numa aba acende a aba de destino na hora
// (o NavInferior lê o pathname novo) e só o miolo espera o servidor.
export function CascaCarregando({ titulo, children }: Props) {
  return (
    <div className="flex h-dvh lg:bg-muted lg:p-casca">
      <div className="flex h-full w-full overflow-hidden bg-mt-off-white lg:rounded-casca lg:shadow-mt-3">
        <div className="hidden h-full lg:flex">
          <Sidebar />
        </div>

        <div className="flex flex-1 flex-col overflow-hidden">
          <Header
            nomeUsuario=""
            // O ≡ aparece também aqui, para o título não pular de lugar quando a tela chega.
            onMenuClick={() => {}}
          />
          <main className="flex-1 overflow-y-auto" aria-busy="true">
            <div className="mx-auto w-full max-w-2xl px-6 pt-8">
              {titulo ? (
                <h1 className="font-heading text-titulo text-mt-green-dark">{titulo}</h1>
              ) : (
                <span className="block h-9 w-56 animate-pulse rounded-elemento bg-mt-border/50" />
              )}
            </div>
            {children}
          </main>
          <NavInferior />
        </div>
      </div>
    </div>
  )
}
