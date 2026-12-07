// Tooltip de ícone: aparece no hover e no foco de teclado do pai (.group).
// Todo ícone sem rótulo visível leva uma Dica e um aria-label.
// · direita: ao lado do ícone (rail lateral)
// · abaixo: embaixo, centralizada (barra de topo)
// · abaixo-fim: embaixo, alinhada à borda direita (último item do topo)
const POSICAO = {
  direita: 'left-full top-1/2 ml-3 -translate-y-1/2',
  abaixo: 'left-1/2 top-full mt-3 -translate-x-1/2',
  'abaixo-fim': 'right-0 top-full mt-3',
} as const

export function Dica({ children, posicao = 'direita' }: { children: string; posicao?: keyof typeof POSICAO }) {
  return (
    <span
      role="tooltip"
      className={`pointer-events-none absolute z-50 whitespace-nowrap rounded-full bg-mt-green-dark px-3 py-1.5 text-xs font-medium text-white opacity-0 shadow-mt-2 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100 ${POSICAO[posicao]}`}
    >
      {children}
    </span>
  )
}
