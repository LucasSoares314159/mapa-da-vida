'use server'

import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import { createAdminSupabaseClient } from '@/lib/supabase-admin'
import { alterarSenhaSchema } from '@/lib/validations'

export type ContaState =
  | { errors?: Record<string, string[]>; message?: string; ok?: boolean }
  | undefined

// Troca de senha de quem já está logado: exige a senha atual, para que uma
// sessão deixada aberta não baste para tomar a conta.
export async function alterarSenha(_: ContaState, formData: FormData): Promise<ContaState> {
  const result = alterarSenhaSchema.safeParse({
    senhaAtual: formData.get('senhaAtual'),
    senha: formData.get('senha'),
    confirmarSenha: formData.get('confirmarSenha'),
  })
  if (!result.success) {
    return { errors: result.error.flatten().fieldErrors as Record<string, string[]> }
  }

  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user?.email) redirect('/auth/login')

  const { error: erroAtual } = await supabase.auth.signInWithPassword({
    email: user.email,
    password: result.data.senhaAtual,
  })
  if (erroAtual) return { errors: { senhaAtual: ['Senha atual incorreta'] } }

  const { error } = await supabase.auth.updateUser({ password: result.data.senha })
  if (error) return { message: 'Não foi possível trocar a senha agora. Tente de novo.' }

  return { ok: true }
}

// Exclusão definitiva. Confirma pela senha e remove o usuário do Supabase Auth;
// as linhas ligadas a ele saem por ON DELETE CASCADE. Compras ficam (user_id
// vira null): são registro financeiro.
export async function excluirConta(_: ContaState, formData: FormData): Promise<ContaState> {
  const senha = String(formData.get('senha') ?? '')
  if (!senha) return { errors: { senha: ['Informe a senha para confirmar'] } }

  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user?.email) redirect('/auth/login')

  const { error: erroSenha } = await supabase.auth.signInWithPassword({ email: user.email, password: senha })
  if (erroSenha) return { errors: { senha: ['Senha incorreta'] } }

  const admin = createAdminSupabaseClient()
  const { error } = await admin.auth.admin.deleteUser(user.id)
  if (error) {
    console.error('[excluir-conta] Falha ao excluir', user.id, error.message)
    return { message: 'Não foi possível excluir a conta agora. Fale com a gente para concluir.' }
  }

  await supabase.auth.signOut()
  redirect('/auth/login')
}
