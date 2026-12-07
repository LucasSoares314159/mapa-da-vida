'use client'

import { useMemo, useState } from 'react'
import {
  anosComConquistas,
  conquistasDoAno,
  contagemPorMes,
  anoMes,
  type Conquista,
} from '@/lib/conquistas'

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
const INICIAIS = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D']
const PILARES = { corpo: 'Corpo', mente: 'Mente', espirito: 'Espírito' } as const

function dataCurta(iso: string) {
  const { mes } = anoMes(iso)
  const dia = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', day: 'numeric' }).format(new Date(iso))
  return `${dia} ${MESES[mes]}.`
}

// Cartão compacto: cabe numa coluna de ~340px ao lado da lista, sem rolar a
// página. A lista interna rola sozinha quando passa de ~5 itens.
export function ConquistasAno({ conquistas }: { conquistas: Conquista[] }) {
  const anos = useMemo(() => anosComConquistas(conquistas), [conquistas])
  const anoAtual = anoMes(new Date().toISOString()).ano
  const [escolhido, setEscolhido] = useState<number | null>(null)
  const ano = escolhido ?? anoAtual

  const doAno = useMemo(() => conquistasDoAno(conquistas, ano), [conquistas, ano])
  const porMes = useMemo(() => contagemPorMes(doAno), [doAno])
  const maximo = Math.max(1, ...porMes)
  const opcoesAnos = anos.includes(anoAtual) ? anos : [anoAtual, ...anos]

  return (
    <section aria-labelledby="conquistas-titulo" className="card-mt p-card">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="conquistas-titulo" className="font-heading text-titulo-card text-mt-green-dark">
            Conquistas de {ano}
          </h2>
          <p className="apoio mt-0.5 text-base">
            {doAno.length > 0
              ? `${doAno.length} objetivo${doAno.length > 1 ? 's' : ''} concluído${doAno.length > 1 ? 's' : ''}.`
              : 'Seu primeiro objetivo concluído aparece aqui.'}
          </p>
        </div>
        {opcoesAnos.length > 1 && (
          <select
            aria-label="Ano"
            value={ano}
            onChange={(e) => setEscolhido(Number(e.target.value))}
            className="shrink-0 cursor-pointer rounded-full border-linha border-mt-border bg-white px-3 py-1 text-sm text-mt-green-dark outline-none focus-visible:ring-[3px] focus-visible:ring-mt-green/25"
          >
            {opcoesAnos.map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
        )}
      </div>

      {doAno.length > 0 && (
        <>
          <ol className="mt-5 grid grid-cols-12 items-end gap-1" aria-label={`Concluídos por mês em ${ano}`}>
            {porMes.map((n, i) => (
              <li key={i} className="flex flex-col items-center gap-1">
                <span className="text-[11px] tabular-nums text-mt-apoio">{n > 0 ? n : ' '}</span>
                <span
                  className={`w-full rounded-full ${n > 0 ? 'bg-mt-green' : 'bg-mt-border'}`}
                  style={{ height: n > 0 ? 6 + (n / maximo) * 24 : 4 }}
                  aria-hidden
                />
                <span className="text-[11px] text-mt-apoio" aria-hidden>{INICIAIS[i]}</span>
                <span className="sr-only">{MESES[i]}: {n} concluído{n === 1 ? '' : 's'}</span>
              </li>
            ))}
          </ol>

          <ul className="mt-4 max-h-40 divide-y divide-mt-border overflow-y-auto border-t-linha border-mt-border">
            {doAno.map((c) => (
              <li key={c.id} className="py-2.5">
                <p className="text-sm text-mt-black">{c.texto}</p>
                <p className="text-xs text-mt-apoio">
                  {PILARES[c.pilar]} · {dataCurta(c.concluido_em)}
                </p>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
