'use client'

import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowLeft, ArrowRight, Loader2 } from 'lucide-react'
import { criarMapa, type AreaInput } from '@/app/actions/mapa'
import { salvarPerfilOnboarding } from '@/app/actions/perfil'
import { MIN_OBSERVACAO } from '@/lib/validations'
import {
  FALAS_PERFIL,
  ORDEM_PILARES,
  PERGUNTAS,
  TOTAL_PERGUNTAS,
  contarRespondidas,
  falasContexto,
  montarPassos,
  type Fala,
  type Respostas,
} from '@/lib/onboarding'
import { PILARES } from '@/types'
import type { NomeArea, StatusArea } from '@/types'
import { BolhaGuia } from './BolhaGuia'
import { PassoPergunta } from './PassoPergunta'
import { PassoPerfil, type PerfilRascunho } from './PassoPerfil'
import { ProgressoConversa } from './ProgressoConversa'

type Props = {
  /** Compõe a chave do rascunho: sem isso, trocar de conta na mesma aba
   *  herdaria as respostas da conta anterior. */
  userId: string
  ehPrimeiroMapa: boolean
  pedirPerfil: boolean
}

const VERSAO_RASCUNHO = 2

/** O rascunho é por usuário: sessionStorage é por origem, não por conta. */
function chaveRascunho(userId: string): string {
  return `mapa-conversa-rascunho:${userId}`
}

type Rascunho = {
  versao: number
  indice: number
  respostas: Respostas
}

const PERFIL_VAZIO: PerfilRascunho = {
  data_nascimento: '',
  profissao: '',
  profissao_outro: '',
}

export function MapaConversa({ userId, ehPrimeiroMapa, pedirPerfil }: Props) {
  const chave = useMemo(() => chaveRascunho(userId), [userId])
  const passos = useMemo(() => montarPassos({ pedirPerfil }), [pedirPerfil])

  const [indice, setIndice] = useState(0)
  const [tentouAvancar, setTentouAvancar] = useState(false)
  useEffect(() => setTentouAvancar(false), [indice])
  const [respostas, setRespostas] = useState<Respostas>({})
  const [perfil, setPerfil] = useState<PerfilRascunho>(PERFIL_VAZIO)
  const [falasVisiveis, setFalasVisiveis] = useState(1)
  // A escrita da última fala é o que libera as opções. Sem isso, um passo de
  // fala única teria `falasVisiveis >= falas.length` verdadeiro no primeiro
  // render e as opções nasceriam fixas enquanto a pergunta era digitada.
  const [escritaConcluida, setEscritaConcluida] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [rascunhoOferecido, setRascunhoOferecido] = useState<Rascunho | null>(null)
  const [isPending, startTransition] = useTransition()

  const headingRef = useRef<HTMLHeadingElement>(null)
  const passo = passos[indice]
  /**
   * Posição no fluxo: quantas perguntas ficaram para trás. É o que move a barra
   * junto com a pessoa — contar respostas preenchidas faria a barra nascer cheia
   * quando um rascunho é restaurado, e não recuar ao voltar uma pergunta.
   */
  const perguntasConcluidas =
    passo.tipo === 'pergunta'
      ? passo.indicePergunta
      : passo.tipo === 'enviando'
      ? TOTAL_PERGUNTAS
      : 0

  /** Quantas respostas estão completas de fato — guarda do envio. */
  const respondidas = contarRespondidas(respostas, MIN_OBSERVACAO)

  // --- Rascunho: sobrevive a um refresh acidental, não a uma nova sessão ---
  // sessionStorage de propósito: um rascunho de semanas atrás reaparecendo ao
  // refazer o mapa faria a pessoa achar que já respondeu.
  useEffect(() => {
    try {
      // Remove rascunhos de versões anteriores, que não eram isolados por conta.
      sessionStorage.removeItem('mapa-conversa-rascunho')

      const bruto = sessionStorage.getItem(chave)
      if (!bruto) return
      const salvo = JSON.parse(bruto) as Rascunho
      if (salvo.versao !== VERSAO_RASCUNHO) {
        sessionStorage.removeItem(chave)
        return
      }
      if (Object.keys(salvo.respostas ?? {}).length > 0) setRascunhoOferecido(salvo)
    } catch {
      // Navegação privada ou storage bloqueado: segue sem rascunho.
    }
  }, [chave])

  useEffect(() => {
    if (Object.keys(respostas).length === 0) return
    try {
      const dados: Rascunho = { versao: VERSAO_RASCUNHO, indice, respostas }
      sessionStorage.setItem(chave, JSON.stringify(dados))
    } catch {
      // Sem storage, o fluxo continua — é só conveniência.
    }
  }, [chave, indice, respostas])

  function limparRascunho() {
    try {
      sessionStorage.removeItem(chave)
    } catch {
      /* nada a fazer */
    }
  }

  // --- Falas encadeadas e foco ao trocar de passo ---
  useEffect(() => {
    setFalasVisiveis(1)
    setEscritaConcluida(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
    // Foca o heading, e não a primeira opção: focar o botão faria o leitor de
    // tela anunciar a resposta antes da pergunta.
    headingRef.current?.focus()
  }, [indice])

  const falas = useMemo<Fala[]>(() => {
    if (passo.tipo === 'contexto') return falasContexto(ehPrimeiroMapa)
    if (passo.tipo === 'perfil') return FALAS_PERFIL
    if (passo.tipo === 'pergunta')
      return [{ texto: PILARES[passo.pilar].perguntas[passo.area], nivel: 'titulo' as const }]
    return [{ texto: 'Montando seu mapa…' }]
  }, [passo, ehPrimeiroMapa])

  const naUltimaFala = falasVisiveis >= falas.length
  /** Só depois de a última fala terminar de ser escrita as opções aparecem. */
  const revelarInteracao = naUltimaFala && escritaConcluida

  const avancarFala = useCallback(() => setFalasVisiveis((n) => n + 1), [])
  const marcarEscritaConcluida = useCallback(() => setEscritaConcluida(true), [])

  // --- Validação do passo atual ---
  const perfilValido =
    !!perfil.data_nascimento &&
    !!perfil.profissao &&
    (perfil.profissao !== 'Outro' || perfil.profissao_outro.trim().length >= 2)

  const respostaAtual = passo.tipo === 'pergunta' ? respostas[passo.area] : undefined
  const perguntaValida =
    !!respostaAtual?.status && respostaAtual.observacao.trim().length >= MIN_OBSERVACAO

  const podeAvancar =
    passo.tipo === 'contexto'
      ? revelarInteracao
      : passo.tipo === 'perfil'
      ? perfilValido
      : passo.tipo === 'pergunta'
      ? perguntaValida
      : false

  function setStatus(area: NomeArea, status: StatusArea) {
    setRespostas((prev) => ({
      ...prev,
      [area]: { status, observacao: prev[area]?.observacao ?? '' },
    }))
  }

  function setObservacao(area: NomeArea, observacao: string) {
    setRespostas((prev) => ({
      ...prev,
      [area]: { status: prev[area]?.status ?? 'verde', observacao },
    }))
  }

  function enviarMapa() {
    setErro(null)

    // Guarda contra envio incompleto: um rascunho restaurado pode posicionar a
    // pessoa adiante sem que todas as 9 estejam preenchidas, e os acessos com
    // `!` abaixo quebrariam. O servidor revalida de todo jeito.
    if (respondidas < TOTAL_PERGUNTAS) {
      setErro('Faltam respostas. Volte e complete as 9 áreas antes de continuar.')
      setIndice(passos.findIndex((p) => p.tipo === 'pergunta'))
      return
    }

    const areas: AreaInput[] = ORDEM_PILARES.flatMap((pilar) =>
      PILARES[pilar].areas.map((area) => ({
        area,
        pilar,
        status: respostas[area]!.status,
        observacao: respostas[area]!.observacao.trim(),
      }))
    )

    startTransition(async () => {
      const resultado = await criarMapa(areas)
      if (resultado?.error) {
        setErro(resultado.error)
        setIndice(passos.length - 2) // volta à última pergunta
      } else {
        limparRascunho()
      }
    })
  }

  /** Pergunta sem o mínimo: em vez de sumir, o botão explica o que falta. */
  function tentarAvancarPergunta() {
    setTentouAvancar(true)
    if (passo.tipo !== 'pergunta') return
    const alvo = respostaAtual?.status
      ? document.getElementById(`obs-${passo.area}`)
      : document.querySelector<HTMLElement>('[role="radiogroup"] button')
    alvo?.focus()
  }

  async function avancar() {
    setErro(null)
    setTentouAvancar(false)

    // O perfil é salvo ao sair da sua tela, não junto com o mapa: um abandono no
    // meio das 9 perguntas não deve perder o dado de mentoria.
    if (passo.tipo === 'perfil') {
      const resultado = await salvarPerfilOnboarding({
        data_nascimento: perfil.data_nascimento,
        profissao: perfil.profissao as string,
        profissao_outro: perfil.profissao_outro.trim() || undefined,
      })
      if ('error' in resultado) {
        setErro(resultado.error)
        return
      }
    }

    const proximo = indice + 1
    setIndice(proximo)
    if (passos[proximo]?.tipo === 'enviando') enviarMapa()
  }

  const ehUltimaPergunta = passo.tipo === 'pergunta' && passo.indicePergunta === PERGUNTAS.length - 1

  return (
    <main
      className="flex min-h-screen flex-col px-6 py-8 bg-mt-green-dark"
      onKeyDown={(e) => {
        if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && podeAvancar) avancar()
      }}
    >
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col">
        {/* Saída do fluxo.
            O fluxo é tela cheia, sem sidebar, e o "Voltar" do rodapé só recua uma
            pergunta — sem isto não havia como sair a não ser terminando as 9. */}
        <Link
          href="/content"
          className="mb-6 inline-flex items-center gap-1.5 self-start text-sm font-medium text-mt-off-white/75 transition-colors hover:text-mt-off-white"
        >
          <ArrowLeft className="size-4" />
          Voltar para as aulas
        </Link>

        {/* Progresso — sempre visível */}
        <div className="mb-10">
          <ProgressoConversa
            perguntasConcluidas={perguntasConcluidas}
            perguntaAtual={passo.tipo === 'pergunta' ? passo.indicePergunta + 1 : undefined}
          />
        </div>

        {/* Retomar rascunho */}
        {rascunhoOferecido && (
          <div
            className="mb-8 rounded-card bg-white/[0.06] p-card"
          >
            <p className="mb-4 text-sm text-mt-off-white">
              Você já tinha começado este mapa. Quer continuar de onde parou?
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setRespostas(rascunhoOferecido.respostas)
                  setIndice(rascunhoOferecido.indice)
                  setRascunhoOferecido(null)
                }}
                className="min-h-9 rounded-full bg-mt-green px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
              >
                Continuar
              </button>
              <button
                type="button"
                onClick={() => {
                  limparRascunho()
                  setRascunhoOferecido(null)
                }}
                className="text-sm text-mt-off-white/75 underline decoration-mt-green underline-offset-4 hover:text-mt-off-white"
              >
                Começar de novo
              </button>
            </div>
          </div>
        )}

        {/* Área da conversa */}
        <div className="flex-1">
          {/* Pilar e área precisam ser legíveis de relance: em 11px, ao lado de
              uma pergunta em 26px, eles sumiam e a pessoa não sabia que área
              estava avaliando. */}
          {passo.tipo === 'pergunta' && (
            <div className="mb-6 flex flex-col gap-1.5">
              <span
                className="text-rotulo font-medium uppercase text-mt-off-white/70"
              >
                Pilar {PILARES[passo.pilar].label}
              </span>
              <span className="font-heading text-[20px] font-bold lowercase leading-[1.2] tracking-[-0.02em] text-mt-green">
                {passo.area}
              </span>
            </div>
          )}

          {/* Heading alvo do foco ao trocar de passo */}
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="sr-only"
            // O título visível é a própria fala do guia; este existe para
            // orientar leitor de tela e receber o foco sem roubar a leitura.
          >
            {passo.tipo === 'pergunta'
              ? `Pergunta ${passo.indicePergunta + 1} de ${PERGUNTAS.length}: ${passo.area}`
              : passo.tipo === 'perfil'
              ? 'Duas informações sobre você'
              : passo.tipo === 'contexto'
              ? 'Antes de começar'
              : 'Montando seu mapa'}
          </h1>

          {/* Falas encadeadas do guia */}
          <div className="flex flex-col gap-4">
            {falas.slice(0, falasVisiveis).map((fala, i) => {
              const ehAtual = i === falasVisiveis - 1
              return (
                <BolhaGuia
                  key={`${indice}-${i}`}
                  texto={fala.texto}
                  nivel={fala.nivel}
                  forte={fala.forte}
                  onConcluir={
                    ehAtual ? (naUltimaFala ? marcarEscritaConcluida : avancarFala) : undefined
                  }
                />
              )
            })}
          </div>

          {/* Conteúdo interativo do passo */}
          {passo.tipo === 'pergunta' && (
            <PassoPergunta
              area={passo.area}
              resposta={respostas[passo.area]}
              revelado={revelarInteracao}
              onStatus={(s) => setStatus(passo.area, s)}
              onObservacao={(t) => setObservacao(passo.area, t)}
              destacarFalta={tentouAvancar}
            />
          )}

          {passo.tipo === 'perfil' && (
            <PassoPerfil
              perfil={perfil}
              revelado={revelarInteracao}
              erro={erro}
              onChange={setPerfil}
            />
          )}

          {passo.tipo === 'enviando' && (
            <div className="mt-10 flex flex-col items-center gap-3">
              <Loader2 className="size-6 animate-spin text-mt-green" />
              <p className="text-sm text-mt-off-white/75">
                Analisando suas 9 áreas…
              </p>
            </div>
          )}

          {erro && passo.tipo !== 'perfil' && (
            <p role="alert" className="mt-6 text-sm text-[#E68A8A]">
              {erro}
            </p>
          )}
        </div>

        {/* Navegação */}
        {passo.tipo !== 'enviando' && (
          <div className="mt-10 flex items-center gap-4">
            {indice > 0 && (
              <button
                type="button"
                onClick={() => setIndice((i) => i - 1)}
                disabled={isPending}
                className="flex items-center gap-1.5 text-sm font-medium text-mt-off-white/75 transition-colors hover:text-mt-off-white"
              >
                <ArrowLeft className="size-4" />
                Voltar
              </button>
            )}

            {passo.tipo === 'pergunta' && !podeAvancar ? (
              <button
                type="button"
                aria-disabled="true"
                onClick={tentarAvancarPergunta}
                className="ml-auto flex min-h-11 cursor-not-allowed items-center justify-center gap-2 rounded-full bg-mt-green/40 px-6 py-3 text-base font-medium leading-tight text-white/80 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-mt-off-white"
              >
                {ehUltimaPergunta ? 'Ver meu diagnóstico' : 'Continuar'}
                <ArrowRight className="size-4" />
              </button>
            ) : (
            <AnimatePresence>
              {podeAvancar && (
                <motion.button
                  type="button"
                  onClick={avancar}
                  disabled={isPending}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                  className="ml-auto flex items-center justify-center gap-2 min-h-11 rounded-full bg-mt-green px-6 py-3 text-base font-medium leading-tight text-white transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-mt-off-white disabled:opacity-40"
                >
                  {passo.tipo === 'contexto'
                    ? 'Começar'
                    : ehUltimaPergunta
                    ? 'Ver meu diagnóstico'
                    : 'Continuar'}
                  <ArrowRight className="size-4" />
                </motion.button>
              )}
            </AnimatePresence>
            )}
          </div>
        )}
      </div>
    </main>
  )
}
