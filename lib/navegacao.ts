import { BarChart3, BookOpen, CircleCheck, Clock, Compass, Map, Target, type LucideIcon } from 'lucide-react'

// Fonte única da navegação da plataforma.
// · ABAS: os 5 pontos principais. Menu inferior no celular e abas em pílula na
//   barra de topo do computador.
// · ITENS_RAIL: todas as seções, no rail de ícones do computador (rótulo no tooltip).

export type ItemNav = {
  href: string
  label: string
  icone: LucideIcon
  ativa: (pathname: string) => boolean
}

const dentro = (p: string, base: string) => p === base || p.startsWith(base + '/')

export const ABAS: ItemNav[] = [
  {
    href: '/habitos',
    label: 'Hábitos',
    icone: CircleCheck,
    ativa: (p) => dentro(p, '/habitos') && !dentro(p, '/habitos/progresso'),
  },
  { href: '/habitos/progresso', label: 'Consistência', icone: BarChart3, ativa: (p) => dentro(p, '/habitos/progresso') },
  { href: '/content', label: 'Trilha', icone: BookOpen, ativa: (p) => dentro(p, '/content') },
  { href: '/objetivos', label: 'Objetivos', icone: Target, ativa: (p) => dentro(p, '/objetivos') },
  {
    href: '/dashboard',
    label: 'Mapa',
    icone: Map,
    ativa: (p) => dentro(p, '/dashboard') || dentro(p, '/mapa') || dentro(p, '/diagnostico'),
  },
]

// Ordem do rail: a trilha primeiro, depois as ferramentas na sequência em que o
// método as usa (momento define a intenção → rotina mostra o espaço real →
// objetivos saem dos dois), e os mapas por último, como histórico.
export const ITENS_RAIL: ItemNav[] = [
  { href: '/content', label: 'Conteúdo', icone: BookOpen, ativa: (p) => dentro(p, '/content') },
  { href: '/habitos', label: 'Meus hábitos', icone: CircleCheck, ativa: (p) => dentro(p, '/habitos') },
  { href: '/momento', label: 'Momento de vida', icone: Compass, ativa: (p) => dentro(p, '/momento') },
  { href: '/rotina', label: 'Minha rotina', icone: Clock, ativa: (p) => dentro(p, '/rotina') },
  { href: '/objetivos', label: 'Meus objetivos', icone: Target, ativa: (p) => dentro(p, '/objetivos') },
  {
    href: '/dashboard',
    label: 'Meus mapas',
    icone: Map,
    ativa: (p) => dentro(p, '/dashboard') || dentro(p, '/mapa') || dentro(p, '/diagnostico'),
  },
]
