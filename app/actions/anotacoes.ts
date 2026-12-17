'use server'

import { revalidatePath } from 'next/cache'
import { createServerSupabaseClient } from '@/lib/supabase-server'
import type { NomeArea } from '@/types'

export interface AreaAnotacao {
  id: string
  user_id: string
  area: string
  texto: string
  criado_em: string
}

export async function adicionarAnotacao(
  area: NomeArea,
  texto: string
): Promise<{ error: string } | { data: AreaAnotacao }> {
  const textoTrimmed = texto.trim()
  if (textoTrimmed.length < 10) return { error: 'A anotação precisa ter pelo menos 10 caracteres.' }
  if (textoTrimmed.length > 2000) return { error: 'A anotação é muito longa.' }

  const supabase = createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Não autenticado.' }

  const { data, error } = await supabase
    .from('area_anotacoes')
    .insert({ user_id: user.id, area, texto: textoTrimmed })
    .select()
    .single()

  if (error || !data) return { error: 'Não foi possível salvar a anotação.' }

  revalidatePath('/mapa', 'layout')
  return { data: data as AreaAnotacao }
}

export async function buscarAnotacoes(userId: string): Promise<AreaAnotacao[]> {
  const supabase = createServerSupabaseClient()
  const { data } = await supabase
    .from('area_anotacoes')
    .select('*')
    .eq('user_id', userId)
    .order('criado_em', { ascending: false })

  return (data ?? []) as AreaAnotacao[]
}
