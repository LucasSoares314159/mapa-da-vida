// Fonte única das cores de status (semáforo verde/amarelo/vermelho) do produto.
//
// Antes reimplementadas em vários lugares com hex/rgba soltos: o pill de
// contagem (DashboardLista, página de diagnóstico, RevelacaoDiagnostico) repetia
// o mesmo rgba(...,0.15) em três arquivos. As bases são os tokens mt-green,
// mt-yellow e mt-red do tailwind.config; os textos escurecidos existem porque o
// token puro reprova no AA como cor de texto sobre fundo claro.

export type TomStatus = 'verde' | 'amarelo' | 'vermelho' | 'neutro'

export const CORES_STATUS: Record<
  TomStatus,
  {
    /** Cor do ponto e do texto forte (o token puro). */
    ponto: string
    /** Versão escurecida do token, para texto sobre fundo claro (AA). */
    texto: string
    /** Fundo do chip com borda (IndicadorStatus). */
    fundo: string
    /** Contorno do chip com borda. */
    borda: string
    /** Fundo do pill de contagem, sem borda (um pouco mais saturado). */
    pill: string
  }
> = {
  verde: {
    ponto: '#57AA8F',
    texto: '#3d8f72',
    fundo: 'rgba(87,170,143,0.12)',
    borda: 'rgba(87,170,143,0.28)',
    pill: 'rgba(87,170,143,0.15)',
  },
  amarelo: {
    ponto: '#D4A843',
    texto: '#b88a30',
    fundo: 'rgba(212,168,67,0.14)',
    borda: 'rgba(212,168,67,0.32)',
    pill: 'rgba(212,168,67,0.15)',
  },
  vermelho: {
    ponto: '#C05050',
    texto: '#C05050',
    fundo: 'rgba(192,80,80,0.10)',
    borda: 'rgba(192,80,80,0.28)',
    pill: 'rgba(192,80,80,0.15)',
  },
  neutro: {
    ponto: '#c8d8d2',
    texto: '#6f8f87',
    fundo: 'transparent',
    borda: '#c8d8d2',
    pill: 'transparent',
  },
}
