'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Check, ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PassosInstalacao } from '@/components/PassosInstalacao'
import { useInstalacaoApp } from '@/hooks/useInstalacaoApp'
import {
  ORDEM_PASSOS,
  passoAgora,
  progressoBarra,
  type IdPasso,
  type ProgressoServidor,
} from '@/lib/onboarding-passos'

const URL_WHATSAPP = 'https://chat.whatsapp.com/BmXD97eGDEYEgRMXI0fN7R'

type Props = {
  userId: string
  /** Índices das aulas concluídas (estado vivo da tela de Aulas). */
  aulasConcluidas: number[]
  servidor: ProgressoServidor
}

const TEXTOS: Record<IdPasso, { titulo: string; apoio: string; acao: string }> = {
  prefacio: {
    titulo: 'Assistir à aula de Prefácio',
    apoio: 'Seis minutos para entender como o método funciona.',
    acao: 'Assistir agora',
  },
  mapa: {
    titulo: 'Fazer o seu Mapa da Vida',
    apoio: 'Um diagnóstico de como estão as 9 áreas da sua vida hoje.',
    acao: 'Fazer o mapa',
  },
  whatsapp: {
    titulo: 'Entrar no grupo do WhatsApp',
    apoio: 'Tire dúvidas e acompanhe a comunidade.',
    acao: 'Entrar no grupo',
  },
  app: {
    titulo: 'Instalar a Trilha como app',
    apoio: 'Abre direto na sua tela de início, como qualquer app.',
    acao: 'Instalar',
  },
  momento: {
    titulo: 'Definir o seu Momento de Vida',
    apoio: 'A fase que você está vivendo guia todo o resto.',
    acao: 'Definir momento',
  },
  objetivo: {
    titulo: 'Criar o seu primeiro objetivo',
    apoio: 'Um objetivo coerente com o seu momento.',
    acao: 'Criar objetivo',
  },
  habito: {
    titulo: 'Criar o seu primeiro hábito',
    apoio: 'Pequeno o bastante para caber num dia ruim.',
    acao: 'Criar hábito',
  },
}

const HREF: Partial<Record<IdPasso, string>> = {
  prefacio: '/content/modulo/modulo-0',
  mapa: '/mapa/novo',
  momento: '/momento',
  objetivo: '/objetivos',
  habito: '/habitos/novo',
}

// Marcas que não deixam rastro no banco (WhatsApp, app) e a dispensa do card ficam
// no navegador, por conta: sem migration, e nada aqui é dado de negócio.
function useMarcasLocais(userId: string) {
  const chave = useCallback((nome: string) => `onb:${userId}:${nome}`, [userId])
  // Só no cliente. Até montar, o card não aparece: evita piscar e sumir.
  const [pronto, setPronto] = useState(false)
  const [marcas, setMarcas] = useState<Record<string, boolean>>({})

  useEffect(() => {
    const lidas: Record<string, boolean> = {}
    try {
      for (const nome of ['whatsapp', 'app', 'dispensado']) {
        lidas[nome] = window.localStorage.getItem(chave(nome)) === '1'
      }
    } catch {
      // Sem storage, as marcas valem só até recarregar.
    }
    setMarcas(lidas)
    setPronto(true)
  }, [chave])

  function desmarcar(nome: string) {
    setMarcas((m) => ({ ...m, [nome]: false }))
    try {
      window.localStorage.removeItem(chave(nome))
    } catch {
      // idem
    }
  }

  function marcar(nome: string) {
    setMarcas((m) => ({ ...m, [nome]: true }))
    try {
      window.localStorage.setItem(chave(nome), '1')
    } catch {
      // idem
    }
  }

  return { pronto, marcas, marcar, desmarcar }
}

export function ComecePorAqui({ userId, aulasConcluidas, servidor }: Props) {
  const { pronto, marcas, marcar, desmarcar } = useMarcasLocais(userId)
  const app = useInstalacaoApp()
  const [passosAbertos, setPassosAbertos] = useState(false)

  const concluidoPor: Record<IdPasso, boolean> = {
    prefacio: aulasConcluidas.includes(0),
    mapa: servidor.mapa,
    whatsapp: !!marcas.whatsapp,
    app: app.instalado || !!marcas.app,
    momento: servidor.momento,
    objetivo: servidor.objetivo,
    habito: servidor.habito,
  }
  const estados = useMemo(
    () => ORDEM_PASSOS.map((id) => ({ id, concluido: concluidoPor[id] })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [aulasConcluidas, servidor, marcas, app.instalado],
  )
  const agora = passoAgora(estados)
  const { feitos, total } = progressoBarra(estados)

  if (!pronto) return null

  // Dispensado, mas ainda com passos pendentes: um caminho discreto de volta.
  if (marcas.dispensado) {
    return agora ? (
      <button
        type="button"
        onClick={() => desmarcar('dispensado')}
        className="self-start text-sm font-medium text-mt-green-dark underline decoration-mt-green underline-offset-4 hover:decoration-2"
      >
        Mostrar o passo a passo ({feitos} de {total})
      </button>
    ) : null
  }

  async function instalar() {
    if (await app.abrirDialogoNativo()) return
    if (app.plataforma === 'ios' || app.plataforma === 'android') setPassosAbertos(true)
  }

  // No computador sem diálogo de instalação não há o que instalar: o passo vira "já fiz / pular".
  const semComoInstalar = !app.podeInstalar && !app.instalado

  function acaoDoPasso(id: IdPasso, principal: boolean) {
    const t = TEXTOS[id]
    const variante = principal ? 'default' : 'ghost'
    const classeGhost = principal ? undefined : 'text-mt-off-white hover:bg-white/10'
    const tamanho = principal ? 'default' : 'sm'
    if (id === 'whatsapp') {
      return (
        <Button asChild variant={variante} size={tamanho} className={classeGhost}>
          <a href={URL_WHATSAPP} target="_blank" rel="noopener noreferrer" onClick={() => marcar('whatsapp')}>
            {t.acao}
            <ArrowRight className="size-4" aria-hidden />
          </a>
        </Button>
      )
    }
    if (id === 'app') {
      return semComoInstalar ? (
        <Button variant={variante} size={tamanho} className={classeGhost} onClick={() => marcar('app')}>
          Já instalei / pular
        </Button>
      ) : (
        <Button variant={variante} size={tamanho} className={classeGhost} onClick={instalar}>
          {t.acao}
        </Button>
      )
    }
    return (
      <Button asChild variant={variante} size={tamanho} className={classeGhost}>
        <Link href={HREF[id]!}>
          {t.acao}
          <ArrowRight className="size-4" aria-hidden />
        </Link>
      </Button>
    )
  }

  return (
    <>
      {/* Superfície escura de propósito: o onboarding é temporário e de instrução, e
          não pode se confundir com os cards brancos de conteúdo permanente da tela. */}
      <section aria-labelledby="comece-titulo" className="rounded-card bg-mt-green-dark p-card-lg text-mt-off-white shadow-mt-2">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 id="comece-titulo" className="font-heading text-titulo-card text-mt-off-white">
              Comece por aqui
            </h2>
            <p className="apoio mt-0.5 text-base text-mt-off-white/70">
              {agora ? 'Sete passos, nesta ordem. Um de cada vez.' : 'Tudo pronto. Agora é seguir a trilha.'}
            </p>
          </div>
          <span className="shrink-0 text-sm tabular-nums text-mt-off-white/70" aria-label={`${feitos} de ${total} passos`}>
            {feitos} de {total}
          </span>
        </div>

        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={feitos}
          className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-white/15"
        >
          <div className="h-full rounded-full bg-mt-green transition-all duration-300" style={{ width: `${(feitos / total) * 100}%` }} />
        </div>

        <ol className="mt-5 flex flex-col">
          {/* Progresso dado de partida: a conta já está criada. */}
          <li className="flex items-center gap-3 py-2.5 text-sm text-mt-off-white/60">
            <Check className="size-5 rounded-full bg-mt-green p-1 text-white" aria-hidden />
            <span>Criar sua conta</span>
          </li>

          {ORDEM_PASSOS.map((id, i) => {
            const t = TEXTOS[id]
            const feito = concluidoPor[id]
            const atual = agora === id
            return (
              <li
                key={id}
                aria-current={atual ? 'step' : undefined}
                className={
                  atual
                    ? 'my-1 flex flex-col gap-3 rounded-card bg-white/10 p-4 sm:flex-row sm:items-center sm:justify-between'
                    : 'flex items-center justify-between gap-3 py-2.5'
                }
              >
                <div className="flex min-w-0 items-start gap-3">
                  {feito ? (
                    <Check className="mt-0.5 size-5 shrink-0 rounded-full bg-mt-green p-1 text-white" aria-hidden />
                  ) : (
                    <span
                      aria-hidden
                      className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-medium ${
                        atual ? 'bg-mt-off-white text-mt-green-dark' : 'border border-white/30 text-mt-off-white/60'
                      }`}
                    >
                      {i + 1}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p
                      className={`text-sm ${
                        feito ? 'text-mt-off-white/50 line-through' : atual ? 'font-medium text-mt-off-white' : 'text-mt-off-white/85'
                      }`}
                    >
                      {t.titulo}
                    </p>
                    {atual && <p className="mt-0.5 text-sm text-mt-off-white/70">{t.apoio}</p>}
                  </div>
                </div>
                {!feito && (
                  // Celular: só o passo "agora" tem ação; os seguintes esperam a vez.
                  <div className={atual ? 'shrink-0' : 'hidden shrink-0 sm:block'}>{acaoDoPasso(id, atual)}</div>
                )}
              </li>
            )
          })}
        </ol>

        <div className="mt-3 flex justify-end">
          <Button variant="ghost" size="sm" className="text-mt-off-white hover:bg-white/10" onClick={() => marcar('dispensado')}>
            {agora ? 'Dispensar' : 'Fechar'}
          </Button>
        </div>
      </section>

      {(app.plataforma === 'ios' || app.plataforma === 'android') && (
        <PassosInstalacao
          aberto={passosAbertos}
          onFechar={() => {
            setPassosAbertos(false)
            marcar('app')
          }}
          plataforma={app.plataforma}
        />
      )}
    </>
  )
}
