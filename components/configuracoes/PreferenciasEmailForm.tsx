'use client'

import { useState, useTransition } from 'react'
import { salvarPreferenciasEmail } from '@/app/actions/preferencias-email'
import { FREQUENCIAS, type PreferenciasEmail, type TipoEmail } from '@/lib/preferencias-email'
import type { FrequenciaLembrete } from '@/types'
import { cn } from '@/lib/utils'

const ITENS: { tipo: TipoEmail; titulo: string; descricao: string; comFrequencia?: boolean }[] = [
  {
    tipo: 'planejamento_semanal',
    titulo: 'Planejamento semanal',
    descricao: 'Um convite no domingo para planejar a semana.',
  },
  {
    tipo: 'lembrete_objetivo',
    titulo: 'Revisão de objetivos',
    descricao: 'Lembrete dos objetivos que você marcou para acompanhar.',
    comFrequencia: true,
  },
  {
    tipo: 'momento_revisao',
    titulo: 'Revisão do Momento de Vida',
    descricao: 'Aviso quando chega a data de revisar o seu momento.',
  },
  {
    tipo: 'lembrete_mensal',
    titulo: 'Hora de um novo mapa',
    descricao: 'Lembrete depois de 1 mês do seu último mapa.',
  },
  {
    tipo: 'objetivo_concluido',
    titulo: 'Objetivo concluído',
    descricao: 'Um e-mail de parabéns quando você conclui um objetivo.',
  },
]

function Chave({ ligada, onChange, rotulo }: { ligada: boolean; onChange: (v: boolean) => void; rotulo: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ligada}
      aria-label={rotulo}
      onClick={() => onChange(!ligada)}
      className={cn(
        'relative h-7 w-12 shrink-0 rounded-full transition-colors focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-mt-green-dark',
        ligada ? 'bg-mt-green' : 'bg-mt-border'
      )}
    >
      <span
        aria-hidden
        className={cn(
          'absolute left-0 top-0.5 size-6 rounded-full bg-white shadow-mt-1 transition-transform',
          ligada ? 'translate-x-[22px]' : 'translate-x-0.5'
        )}
      />
    </button>
  )
}

export function PreferenciasEmailForm({ inicial }: { inicial: PreferenciasEmail }) {
  const [prefs, setPrefs] = useState(inicial)
  const [salvo, setSalvo] = useState(inicial)
  const [pendente, iniciar] = useTransition()
  const [mensagem, setMensagem] = useState<{ texto: string; erro: boolean } | null>(null)

  const mudou = JSON.stringify(prefs) !== JSON.stringify(salvo)

  function salvar() {
    setMensagem(null)
    iniciar(async () => {
      const r = await salvarPreferenciasEmail(prefs)
      if ('error' in r) return setMensagem({ texto: r.error, erro: true })
      setSalvo(prefs)
      setMensagem({ texto: 'Preferências salvas.', erro: false })
    })
  }

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6 p-card">
      <div>
        <h1 className="text-subtitulo text-mt-green-dark">E-mails</h1>
        <p className="mt-1 text-base text-mt-apoio">
          Escolha o que você quer receber. O e-mail de acesso à plataforma sempre é enviado.
        </p>
      </div>

      <ul className="flex flex-col divide-y divide-mt-border rounded-elemento border-linha border-mt-border">
        {ITENS.map((item) => {
          const ligada = prefs[item.tipo]
          return (
            <li key={item.tipo} className="flex flex-col gap-3 p-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="font-medium text-mt-green-dark">{item.titulo}</p>
                  <p className="text-sm text-mt-apoio">{item.descricao}</p>
                </div>
                <Chave
                  ligada={ligada}
                  rotulo={item.titulo}
                  onChange={(v) => setPrefs((p) => ({ ...p, [item.tipo]: v }))}
                />
              </div>

              {item.comFrequencia && ligada && (
                <label className="flex flex-col gap-1 text-sm text-mt-apoio">
                  Frequência
                  <select
                    value={prefs.frequencia_objetivo ?? ''}
                    onChange={(e) =>
                      setPrefs((p) => ({
                        ...p,
                        frequencia_objetivo: (e.target.value || null) as FrequenciaLembrete | null,
                      }))
                    }
                    className="min-h-11 rounded-elemento border-linha border-mt-border bg-white px-3 text-base text-mt-green-dark"
                  >
                    <option value="">Como defini em cada objetivo</option>
                    {FREQUENCIAS.map((f) => (
                      <option key={f.valor} value={f.valor}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </li>
          )
        })}
      </ul>

      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={salvar}
          disabled={pendente || !mudou}
          className="min-h-12 rounded-elemento bg-mt-green-dark px-6 text-base font-medium text-white transition-opacity disabled:opacity-50"
        >
          {pendente ? 'Salvando…' : 'Salvar'}
        </button>
        {mensagem && (
          <p role="status" className={cn('text-sm', mensagem.erro ? 'text-red-600' : 'text-mt-apoio')}>
            {mensagem.texto}
          </p>
        )}
      </div>
    </div>
  )
}
