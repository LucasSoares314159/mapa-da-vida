'use client'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { PRAZO_LABEL } from '@/lib/prazo'
import { ESTACOES } from '@/types'
import type {
  Objetivo,
  PrazoObjetivo,
  NomePilar,
  FrequenciaLembrete,
  MomentoVida,
} from '@/types'

const PILAR_COR: Record<NomePilar, string> = {
  corpo: '#57AA8F',
  mente: '#D4A843',
  espirito: '#6B7FD7',
}

const PILAR_LABEL: Record<NomePilar, string> = {
  corpo: 'Corpo',
  mente: 'Mente',
  espirito: 'Espírito',
}

// Alvos de toque de 44px (min-h-11) nos chips e rodapé fixo com a safe area.
const CHIP = 'min-h-11 rounded-full border px-4 text-sm font-medium transition-colors'
const RODAPE = 'shrink-0 flex-row gap-3 border-t-linha border-mt-border px-6 py-4'

const PRAZOS: PrazoObjetivo[] = ['curto', 'medio', 'longo']
const PILARES_OPCOES: NomePilar[] = ['corpo', 'mente', 'espirito']

const FREQUENCIAS: { value: FrequenciaLembrete; label: string }[] = [
  { value: 'semanal', label: 'Semanal' },
  { value: 'quinzenal', label: 'Quinzenal' },
  { value: 'mensal', label: 'Mensal' },
]

// Estado do formulário num objeto único: antes eram 9 useState no container e
// 24 props atravessando o modal até as etapas.
export type FormObjetivo = {
  texto: string
  pilar: NomePilar
  prazo: PrazoObjetivo
  motivo: string
  dataAlvo: string
  frequencia: FrequenciaLembrete | null
  radarFazSentido: boolean | null
  radarPorMim: boolean | null
}

export const FORM_VAZIO: FormObjetivo = {
  texto: '',
  pilar: 'corpo',
  prazo: 'curto',
  motivo: '',
  dataAlvo: '',
  frequencia: null,
  radarFazSentido: null,
  radarPorMim: null,
}

export function formDeObjetivo(o: Objetivo): FormObjetivo {
  return {
    texto: o.texto,
    pilar: o.pilar,
    prazo: o.prazo,
    motivo: o.motivo || '',
    dataAlvo: o.data_alvo || '',
    frequencia: o.frequencia_lembrete || null,
    radarFazSentido: o.radar_faz_sentido ?? null,
    radarPorMim: o.radar_por_mim ?? null,
  }
}

type Props = {
  aberto: boolean
  momento: MomentoVida | null
  editando: Objetivo | null
  etapa: 'objetivo' | 'radar'
  form: FormObjetivo
  onChange: <K extends keyof FormObjetivo>(campo: K, valor: FormObjetivo[K]) => void
  erro: string | null
  carregando: boolean
  onAvancar: () => void
  onVoltar: () => void
  onSalvar: () => void
  onFechar: () => void
}

export function ObjetivoModal({
  aberto, momento, editando, etapa, form, onChange,
  erro, carregando, onAvancar, onVoltar, onSalvar, onFechar,
}: Props) {
  return (
    <Dialog open={aberto} onOpenChange={(v) => { if (!v) onFechar() }}>
      <DialogContent>
        {etapa === 'objetivo' ? (
          <>
          <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain px-6 pb-5 pt-4 sm:pt-6">
            <DialogHeader>
              <DialogTitle className="pr-10">{editando ? 'Editar objetivo' : 'Novo objetivo'}</DialogTitle>
            </DialogHeader>

            <div className="flex flex-col gap-2">
              <Label className="text-rotulo font-medium uppercase text-mt-apoio">
                O que você quer alcançar?
              </Label>
              <Textarea
                value={form.texto}
                onChange={(e) => onChange('texto', e.target.value)}
                rows={3}
                placeholder="Descreva o objetivo com clareza..."
                className="resize-none"
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label className="text-rotulo font-medium uppercase text-mt-apoio">
                Prazo
              </Label>
              <div className="flex flex-wrap gap-2">
                {PRAZOS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => onChange('prazo', p)}
                    className={cn(
                      CHIP,
                      form.prazo === p
                        ? 'border-mt-green bg-mt-green text-white'
                        : 'border-mt-border text-mt-apoio hover:bg-mt-off-white'
                    )}
                  >
                    {PRAZO_LABEL[p]}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label className="text-rotulo font-medium uppercase text-mt-apoio">
                Pilar
              </Label>
              <div className="flex flex-wrap gap-2">
                {PILARES_OPCOES.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => onChange('pilar', p)}
                    className={CHIP}
                    style={{
                      background: form.pilar === p ? PILAR_COR[p] : 'transparent',
                      borderColor: form.pilar === p ? PILAR_COR[p] : '#c8d8d2',
                      color: form.pilar === p ? '#fff' : '#6f8f87',
                    }}
                  >
                    {PILAR_LABEL[p]}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label className="text-rotulo font-medium uppercase text-mt-apoio">
                Data alvo
              </Label>
              <Input
                type="date"
                value={form.dataAlvo}
                onChange={(e) => onChange('dataAlvo', e.target.value)}
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label className="text-rotulo font-medium uppercase text-mt-apoio">
                Frequência de lembrete
              </Label>
              <div className="flex flex-wrap gap-2">
                {FREQUENCIAS.map((f) => (
                  <button
                    key={f.value}
                    type="button"
                    onClick={() => onChange('frequencia', f.value)}
                    className={cn(
                      CHIP,
                      form.frequencia === f.value
                        ? 'border-mt-green bg-mt-green text-white'
                        : 'border-mt-border text-mt-apoio hover:bg-mt-off-white'
                    )}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Label className="text-rotulo font-medium uppercase text-mt-apoio">
                Por que esse objetivo importa para você?{' '}
                <span className="text-[10px] font-normal normal-case tracking-normal">(opcional)</span>
              </Label>
              <Textarea
                value={form.motivo}
                onChange={(e) => onChange('motivo', e.target.value)}
                rows={2}
                placeholder="Escreva brevemente o motivo..."
                className="resize-none"
              />
            </div>

            {erro && <p role="alert" className="text-sm text-mt-red">{erro}</p>}
          </div>

          {/* Ações fora da área rolável: sempre à vista, no polegar */}
          <DialogFooter className={RODAPE}>
            <Button onClick={onFechar} variant="outline">
              Cancelar
            </Button>
            <Button onClick={onAvancar} className="flex-1">
              Continuar
            </Button>
          </DialogFooter>
          </>
        ) : (
          <EtapaRadar
            momento={momento}
            editando={editando}
            form={form}
            onChange={onChange}
            erro={erro}
            carregando={carregando}
            onVoltar={onVoltar}
            onSalvar={onSalvar}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

// Etapa 2: a pausa reflexiva antes de salvar.
function EtapaRadar({
  momento, editando, form, onChange, erro, carregando, onVoltar, onSalvar,
}: Pick<Props, 'momento' | 'editando' | 'form' | 'onChange' | 'erro' | 'carregando' | 'onVoltar' | 'onSalvar'>) {
  const est = momento ? ESTACOES[momento.estacao] : null
  const podeSalvar = form.radarFazSentido !== null && form.radarPorMim !== null

  return (
    <>
    <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto overscroll-contain px-6 pb-5 pt-4 sm:pt-6">
      <DialogHeader>
        <DialogTitle className="flex items-center pr-10 gap-1.5 font-sans text-rotulo font-medium uppercase text-mt-apoio">
          <span aria-hidden>▶</span> Radar de Coerência
        </DialogTitle>
        <DialogDescription className="font-editorial text-[13px] leading-normal text-mt-apoio">
          Antes de salvar, uma pausa. Responda com honestidade.
        </DialogDescription>
      </DialogHeader>

      {est && momento && (
        <div
          className="flex items-center gap-2.5 rounded-elemento px-3 py-2.5"
          style={{ background: `${est.cor}14`, border: `1px solid ${est.cor}40` }}
        >
          <span
            aria-hidden
            className="flex size-7 shrink-0 items-center justify-center rounded-elemento text-sm"
            style={{ background: est.cor, boxShadow: `0 2px 6px ${est.cor}55` }}
          >
            {est.emoji}
          </span>
          <p className="m-0 text-[12.5px] leading-snug text-mt-apoio">
            Seu momento é{' '}
            <span className="font-editorial font-medium" style={{ color: est.cor }}>
              {momento.frase}
            </span>
          </p>
        </div>
      )}

      <div className="flex flex-col gap-3">
        <Label className="text-base font-medium text-mt-black">
          Esse objetivo faz sentido com o meu momento de vida?
        </Label>
        <div className="flex gap-2">
          {[{ value: true, label: 'Sim' }, { value: false, label: 'Não' }].map((opt) => (
            <button
              key={String(opt.value)}
              type="button"
              onClick={() => onChange('radarFazSentido', opt.value)}
              className={cn(
                'min-h-12 flex-1 rounded-full border px-4 text-sm font-medium transition-colors',
                form.radarFazSentido === opt.value
                  ? 'border-mt-green bg-mt-green text-white'
                  : 'border-mt-border text-mt-apoio hover:bg-mt-off-white'
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <Label className="text-base font-medium text-mt-black">
          Estou fazendo isso por mim ou para outras pessoas?
        </Label>
        <div className="flex flex-wrap gap-2">
          {[{ value: true, label: 'Por mim' }, { value: false, label: 'Para outras pessoas' }].map((opt) => (
            <button
              key={String(opt.value)}
              type="button"
              onClick={() => onChange('radarPorMim', opt.value)}
              className={cn(
                'min-h-12 flex-1 rounded-full border px-4 text-sm font-medium transition-colors',
                form.radarPorMim === opt.value
                  ? 'border-mt-green bg-mt-green text-white'
                  : 'border-mt-border text-mt-apoio hover:bg-mt-off-white'
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <p className="m-0 text-center font-editorial text-[13px] text-mt-apoio">
        A comparação é a ladra da alegria.
      </p>

      {erro && <p role="alert" className="text-sm text-mt-red">{erro}</p>}
    </div>

    <DialogFooter className={RODAPE}>
      <Button onClick={onVoltar} variant="outline">
        Voltar
      </Button>
      <Button onClick={onSalvar} disabled={carregando || !podeSalvar} className="flex-1">
        {carregando ? 'Salvando...' : editando ? 'Atualizar objetivo' : 'Salvar objetivo'}
      </Button>
    </DialogFooter>
    </>
  )
}
