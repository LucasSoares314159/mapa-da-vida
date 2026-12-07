'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createServerSupabaseClient } from '@/lib/supabase-server'

const schema = z.object({
  planejamento_semanal: z.boolean(),
  lembrete_mensal: z.boolean(),
  lembrete_objetivo: z.boolean(),
  frequencia_objetivo: z.enum(['semanal', 'quinzenal', 'mensal']).nullable(),
  momento_revisao: z.boolean(),
  objetivo_concluido: z.boolean(),
})

export async function salvarPreferenciasEmail(
  input: unknown
): Promise<{ error: string } | { ok: true }> {
  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Sua sessão expirou. Entre de novo.' }

  const result = schema.safeParse(input)
  if (!result.success) return { error: 'Confira as opções escolhidas.' }

  // RLS garante que só a própria linha é gravada; .select() confirma que gravou.
  const { data, error } = await supabase
    .from('preferencias_email')
    .upsert(
      { user_id: user.id, ...result.data, atualizado_em: new Date().toISOString() },
      { onConflict: 'user_id' }
    )
    .select('user_id')

  if (error || !data?.length) return { error: 'Não conseguimos salvar agora. Tente de novo.' }

  revalidatePath('/configuracoes/emails')
  return { ok: true }
}
