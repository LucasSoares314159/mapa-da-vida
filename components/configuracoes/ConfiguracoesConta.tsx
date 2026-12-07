'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useFormState, useFormStatus } from 'react-dom'
import { Bell, ChevronRight, KeyRound, Trash2, Volume2 } from 'lucide-react'
import { alterarSenha, excluirConta, type ContaState } from '@/app/actions/conta'
import { gravarSomLigado, lerSomLigado } from '@/hooks/useCelebracao'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

const LINHA = 'flex min-h-14 w-full items-center gap-3 px-4 text-left text-base text-mt-green-dark'
const CAMPO =
  'min-h-11 w-full rounded-elemento border-linha border-mt-border bg-white px-3 text-base text-mt-green-dark'

function Grupo({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="px-1 text-sm font-medium uppercase tracking-wide text-mt-apoio">{titulo}</h2>
      <div className="flex flex-col divide-y divide-mt-border rounded-elemento border-linha border-mt-border bg-white">
        {children}
      </div>
    </section>
  )
}

function Botao({ texto, carregando, perigo }: { texto: string; carregando: string; perigo?: boolean }) {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      className={cn(
        'min-h-12 rounded-elemento px-6 text-base font-medium text-white disabled:opacity-60',
        perigo ? 'bg-red-600' : 'bg-mt-green-dark'
      )}
    >
      {pending ? carregando : texto}
    </button>
  )
}

function Erro({ texto }: { texto?: string[] }) {
  return texto?.[0] ? <p className="text-sm text-red-600">{texto[0]}</p> : null
}

function FormSenha() {
  const [estado, acao] = useFormState<ContaState, FormData>(alterarSenha, undefined)
  return (
    <form action={acao} className="flex flex-col gap-3 p-4">
      <input type="password" name="senhaAtual" placeholder="Senha atual" autoComplete="current-password" className={CAMPO} />
      <Erro texto={estado?.errors?.senhaAtual} />
      <input type="password" name="senha" placeholder="Nova senha" autoComplete="new-password" className={CAMPO} />
      <Erro texto={estado?.errors?.senha} />
      <input type="password" name="confirmarSenha" placeholder="Repita a nova senha" autoComplete="new-password" className={CAMPO} />
      <Erro texto={estado?.errors?.confirmarSenha} />
      {estado?.message && <p className="text-sm text-red-600">{estado.message}</p>}
      {estado?.ok && <p role="status" className="text-sm text-mt-apoio">Senha alterada.</p>}
      <div><Botao texto="Trocar senha" carregando="Salvando…" /></div>
    </form>
  )
}

function FormExcluir({ aberto, onFechar }: { aberto: boolean; onFechar: () => void }) {
  const [estado, acao] = useFormState<ContaState, FormData>(excluirConta, undefined)
  return (
    <Dialog open={aberto} onOpenChange={(v) => !v && onFechar()}>
      <DialogContent className="sm:max-w-[420px]">
        <form action={acao} className="flex flex-col gap-4 p-card">
          <DialogTitle className="pr-10 text-subtitulo text-mt-green-dark">Excluir minha conta</DialogTitle>
          <DialogDescription className="text-base text-mt-apoio">
            Isso apaga seu mapa, objetivos, hábitos, rotina e progresso nas aulas. Não dá para desfazer.
            Digite sua senha para confirmar.
          </DialogDescription>
          <input type="password" name="senha" placeholder="Sua senha" autoComplete="current-password" className={CAMPO} />
          <Erro texto={estado?.errors?.senha} />
          {estado?.message && <p className="text-sm text-red-600">{estado.message}</p>}
          <div className="flex items-center gap-3">
            <Botao texto="Excluir definitivamente" carregando="Excluindo…" perigo />
            <button type="button" onClick={onFechar} className="min-h-12 px-4 text-base text-mt-apoio">Cancelar</button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function ConfiguracoesConta({ email }: { email: string }) {
  const [som, setSom] = useState(true)
  const [senhaAberta, setSenhaAberta] = useState(false)
  const [excluirAberto, setExcluirAberto] = useState(false)

  useEffect(() => setSom(lerSomLigado()), [])

  function alternarSom() {
    const novo = !som
    setSom(novo)
    gravarSomLigado(novo)
  }

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6 p-card">
      <div>
        <h1 className="text-subtitulo text-mt-green-dark">Configurações</h1>
        {email && <p className="mt-1 text-base text-mt-apoio">{email}</p>}
      </div>

      <Grupo titulo="Preferências">
        <button type="button" role="switch" aria-checked={som} onClick={alternarSom} className={cn(LINHA, 'justify-between')}>
          <span className="flex items-center gap-3">
            <Volume2 className="size-5 shrink-0" aria-hidden />
            Som ao marcar hábitos
          </span>
          <span aria-hidden className={cn('relative h-7 w-12 shrink-0 rounded-full transition-colors', som ? 'bg-mt-green' : 'bg-mt-border')}>
            <span className={cn('absolute left-0 top-0.5 size-6 rounded-full bg-white shadow-mt-1 transition-transform', som ? 'translate-x-[22px]' : 'translate-x-0.5')} />
          </span>
        </button>
        <Link href="/configuracoes/emails" className={cn(LINHA, 'justify-between')}>
          <span className="flex items-center gap-3">
            <Bell className="size-5 shrink-0" aria-hidden />
            Notificações por e-mail
          </span>
          <ChevronRight className="size-5 text-mt-apoio" aria-hidden />
        </Link>
      </Grupo>

      <Grupo titulo="Conta">
        <button type="button" onClick={() => setSenhaAberta((v) => !v)} aria-expanded={senhaAberta} className={cn(LINHA, 'justify-between')}>
          <span className="flex items-center gap-3">
            <KeyRound className="size-5 shrink-0" aria-hidden />
            Alterar senha
          </span>
          <ChevronRight className={cn('size-5 text-mt-apoio transition-transform', senhaAberta && 'rotate-90')} aria-hidden />
        </button>
        {senhaAberta && <FormSenha />}
        <button type="button" onClick={() => setExcluirAberto(true)} className={cn(LINHA, 'text-red-600')}>
          <Trash2 className="size-5 shrink-0" aria-hidden />
          Excluir minha conta
        </button>
      </Grupo>

      <FormExcluir aberto={excluirAberto} onFechar={() => setExcluirAberto(false)} />
    </div>
  )
}
