'use client'

import { useRef, useEffect, useCallback, useState, useTransition } from 'react'
import { X, Plus } from 'lucide-react'
import { PILARES, type NomeArea, type NomePilar, type StatusArea, type Mapa, type Area } from '@/types'
import { BASE_AREAS } from '@/lib/blue-zones'
import { adicionarAnotacao, type AreaAnotacao } from '@/app/actions/anotacoes'

// ─── Paleta ────────────────────────────────────────────────────────────────────
const COR: Record<StatusArea, { hex: string; bg: string; label: string }> = {
  verde:    { hex: '#57AA8F', bg: '#E8F5F1', label: 'Bem' },
  amarelo:  { hex: '#D4A843', bg: '#FBF5E6', label: 'Atenção' },
  vermelho: { hex: '#C05050', bg: '#FAECEC', label: 'Mudança urgente' },
}

const CHIP_CLASS: Record<StatusArea, string> = {
  verde:    'bg-[#E8F5F1] text-[#57AA8F]',
  amarelo:  'bg-[#FBF5E6] text-[#D4A843]',
  vermelho: 'bg-[#FAECEC] text-[#C05050]',
}

// ─── TF-IDF ───────────────────────────────────────────────────────────────────
// Stopwords portuguesas — palavras sem carga semântica que inflariam o vetor
const STOP = new Set([
  'a','ao','aos','as','até','com','como','da','das','de','dela','delas','dele',
  'deles','dem','depois','do','dos','e','ela','elas','ele','eles','em','entre',
  'era','essa','essas','esse','esses','esta','estas','este','estes','eu','foi',
  'for','foram','há','isso','isto','já','lhe','lhes','mais','mas','me','mesmo',
  'meu','meus','minha','minhas','muito','na','nas','nem','no','nos','não','nós',
  'num','numa','o','os','ou','para','pela','pelas','pelo','pelos','por','porque',
  'que','quando','quem','se','seja','sem','ser','seu','seus','si','são','sua',
  'suas','também','te','tem','ter','teu','teus','tua','tuas','tudo','um','uma',
  'umas','uns','você','vocês','à','às','é','isso','isso','foi','ser','estar',
  'isso','aqui','ali','lá','então','assim','só','bem','hoje','vez','vez','todo',
  'toda','todos','todas','qual','quais','onde','esse','isso','ainda','agora',
  'cada','nunca','sempre','talvez','mesmo','isso','isso','preciso','precisa',
])

// Tokeniza: lowercase, remove acentos para normalizar variações, split em palavras ≥3 chars
function tokenizar(texto: string): string[] {
  return texto
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')  // remove acentos
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length >= 3 && !STOP.has(w))
}

// Coleta todos os textos de uma área: anotações avulsas + observações de mapas
function textosDeArea(area: NomeArea, anotacoes: AreaAnotacao[], todosMapas: Mapa[]): { texto: string; data: string }[] {
  const resultado: { texto: string; data: string }[] = []
  for (const a of anotacoes) {
    if (a.area === area && a.texto) resultado.push({ texto: a.texto, data: a.criado_em })
  }
  for (const mapa of todosMapas) {
    const areaData = (mapa.areas ?? []).find(a => a.area === area)
    if (areaData?.observacao) resultado.push({ texto: areaData.observacao, data: mapa.criado_em })
  }
  return resultado
}

// Constrói vetor TF-IDF para um documento dado o corpus (map area→tokens)
function vetorTfIdf(tokens: string[], corpus: Map<NomeArea, string[]>): Map<string, number> {
  const N = corpus.size  // número de documentos (áreas com texto)
  const tf = new Map<string, number>()
  for (const t of tokens) tf.set(t, (tf.get(t) ?? 0) + 1)

  const vetor = new Map<string, number>()
  tf.forEach((count, term) => {
    // Quantas áreas contêm este termo
    let df = 0
    corpus.forEach(ts => { if (ts.includes(term)) df++ })
    const idf = Math.log((N + 1) / (df + 1)) + 1  // suavizado
    vetor.set(term, (count / tokens.length) * idf)
  })
  return vetor
}

// Similaridade de cosseno entre dois vetores TF-IDF
function cosseno(a: Map<string, number>, b: Map<string, number>): number {
  let dot = 0, normA = 0, normB = 0
  a.forEach((v, k) => {
    dot += v * (b.get(k) ?? 0)
    normA += v * v
  })
  b.forEach(v => { normB += v * v })
  if (normA === 0 || normB === 0) return 0
  return dot / (Math.sqrt(normA) * Math.sqrt(normB))
}

// Extrai os termos que mais contribuíram para a similaridade (para highlight)
function termosDestaque(a: Map<string, number>, b: Map<string, number>): string[] {
  const contribuicoes: { term: string; peso: number }[] = []
  a.forEach((va, term) => {
    const vb = b.get(term) ?? 0
    if (vb > 0) contribuicoes.push({ term, peso: va * vb })
  })
  return contribuicoes
    .sort((x, y) => y.peso - x.peso)
    .slice(0, 4)
    .map(c => c.term)
}

interface Conexao { area: NomeArea; similaridade: number; termosChave: string[]; textoCompleto: string; data: string }

// Limiar mínimo de similaridade de cosseno para exibir uma correlação
const LIMIAR_SIMILARIDADE = 0.04

function detectarConexoes(
  ativa: NomeArea,
  anotacoes: AreaAnotacao[],
  todosMapas: Mapa[]
): Conexao[] {
  const todasAreas = Object.values(PILARES).flatMap(p => p.areas)

  // Corpus: um documento por área = concatenação de todos os seus textos
  const corpus = new Map<NomeArea, string[]>()
  for (const area of todasAreas) {
    const textos = textosDeArea(area, anotacoes, todosMapas).map(t => t.texto).join(' ')
    const tokens = tokenizar(textos)
    if (tokens.length > 0) corpus.set(area, tokens)
  }

  if (!corpus.has(ativa)) return []

  const vetorAtiva = vetorTfIdf(corpus.get(ativa)!, corpus)
  const resultado: Conexao[] = []

  for (const outra of todasAreas) {
    if (outra === ativa || !corpus.has(outra)) continue
    const vetorOutra = vetorTfIdf(corpus.get(outra)!, corpus)
    const sim = cosseno(vetorAtiva, vetorOutra)
    if (sim < LIMIAR_SIMILARIDADE) continue

    // Pega o texto mais recente da área correlacionada que contém ao menos um termo-chave
    const chave = termosDestaque(vetorAtiva, vetorOutra)
    const candidatos = textosDeArea(outra, anotacoes, todosMapas)
      .sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime())

    // Prefere texto que contém ao menos um termo-chave; senão pega o mais recente
    const melhor = candidatos.find(c =>
      chave.some(t => tokenizar(c.texto).includes(t))
    ) ?? candidatos[0]

    if (!melhor) continue

    // Highlight dos termos-chave no texto original (antes de normalizar acentos)
    let textoHL = melhor.texto
    for (const t of chave) {
      // Reconstrói regex que casa com e sem acento via classe de chars simples
      const pattern = t.replace(/[a-z]/g, c => {
        const map: Record<string, string> = {
          a:'[aáàãâä]',e:'[eéèêë]',i:'[iíìîï]',o:'[oóòõôö]',u:'[uúùûü]',c:'[cç]',n:'[nñ]'
        }
        return map[c] ?? c
      })
      try {
        textoHL = textoHL.replace(new RegExp(`(${pattern})`, 'gi'), '<mark>$1</mark>')
      } catch { /* regex inválida, ignora */ }
    }

    resultado.push({ area: outra, similaridade: sim, termosChave: chave, textoCompleto: textoHL, data: melhor.data })
  }

  // Ordena por similaridade decrescente, retorna top 3
  return resultado.sort((a, b) => b.similaridade - a.similaridade).slice(0, 3)
}

// ─── Tipos de nó ───────────────────────────────────────────────────────────────
interface No {
  id: string
  tipo: 'root' | 'pilar' | 'area'
  label: string
  x: number
  y: number
  vx: number
  vy: number
  r: number
  color: string
  bgColor: string
  borderColor?: string
  statusColor?: string
  pilar?: NomePilar
  area?: NomeArea
  status?: StatusArea
  dragging?: boolean
}

interface Link {
  s: string
  t: string
  dist: number
  strength: number
}

// ─── Timeline unificada ────────────────────────────────────────────────────────
// Cada entrada pode vir de uma avaliação de mapa ou de uma anotação avulsa.
interface EntradaTimeline {
  tipo: 'avaliacao' | 'anotacao'
  data: string        // ISO string
  status?: StatusArea // só avaliações
  texto: string       // observacao ou texto da anotação
  mapaId?: string     // só avaliações
}

function construirTimeline(
  area: NomeArea,
  todosMapas: Mapa[],
  anotacoes: AreaAnotacao[]
): EntradaTimeline[] {
  const entradas: EntradaTimeline[] = []

  for (const mapa of todosMapas) {
    const areaData = (mapa.areas ?? []).find(a => a.area === area)
    if (!areaData) continue
    entradas.push({
      tipo: 'avaliacao',
      data: mapa.criado_em,
      status: areaData.status,
      texto: areaData.observacao ?? '',
      mapaId: mapa.id,
    })
  }

  for (const a of anotacoes) {
    if (a.area !== area) continue
    entradas.push({ tipo: 'anotacao', data: a.criado_em, texto: a.texto })
  }

  return entradas.sort((a, b) => new Date(b.data).getTime() - new Date(a.data).getTime())
}

// ─── Props ─────────────────────────────────────────────────────────────────────
interface Props {
  mapa: Mapa
  anotacoes: AreaAnotacao[]
  todosMapas: Mapa[]
  onNovoMapa?: () => void
}

export function MapaGrafo({ mapa, anotacoes: anotacoesIniciais, todosMapas, onNovoMapa }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const nodesRef = useRef<No[]>([])
  const rafRef = useRef<number>(0)
  const areaAtivaRef = useRef<NomeArea | null>(null)
  const pendingClickRef = useRef<NomeArea | null>(null)
  const conexoesCacheRef = useRef<Conexao[]>([])
  // painelArea abre o painel imediatamente; areaAtiva dispara o TF-IDF via transition
  const [painelArea, setPainelArea] = useState<NomeArea | null>(null)
  const [areaAtiva, setAreaAtiva] = useState<NomeArea | null>(null)
  const [calculandoConexoes, setCalculandoConexoes] = useState(false)
  const [anotacoes, setAnotacoes] = useState<AreaAnotacao[]>(anotacoesIniciais)
  const [addAberto, setAddAberto] = useState(false)
  const [textoAdd, setTextoAdd] = useState('')
  const [erroAdd, setErroAdd] = useState('')
  const [isPending, startTransition] = useTransition()

  // construção dos nós e links ──────────────────────────────────────────────────
  const areaMap = new Map<string, Area>()
  for (const area of mapa.areas ?? []) areaMap.set(area.area, area)

  const construirLinks = (): Link[] => {
    const links: Link[] = []
    const pilares = Object.keys(PILARES) as NomePilar[]
    pilares.forEach(p => links.push({ s: 'root', t: p, dist: 150, strength: 0.08 }))
    areaMap.forEach((area, nome) => {
      links.push({ s: area.pilar, t: nome, dist: 120, strength: 0.06 })
    })
    return links
  }

  const linksRef = useRef<Link[]>(construirLinks())

  function criarNos(W: number, H: number): No[] {
    const cx = W / 2, cy = H / 2
    const nos: No[] = []

    nos.push({
      id: 'root', tipo: 'root', label: 'Mapa da\nVida',
      x: cx, y: cy, vx: 0, vy: 0,
      r: 48, color: '#fff', bgColor: '#2A3F45',
    })

    const pilares = Object.keys(PILARES) as NomePilar[]
    pilares.forEach((p, i) => {
      const ang = (i / pilares.length) * Math.PI * 2 - Math.PI / 2
      nos.push({
        id: p, tipo: 'pilar', label: PILARES[p].label,
        x: cx + Math.cos(ang) * 160, y: cy + Math.sin(ang) * 130,
        vx: 0, vy: 0,
        r: 36, color: '#5B6F73', bgColor: '#F4F7F5', borderColor: '#c8d8d2',
        pilar: p,
      })
    })

    areaMap.forEach((area, nome) => {
      const pilarIdx = pilares.indexOf(area.pilar)
      const baseAng = (pilarIdx / pilares.length) * Math.PI * 2 - Math.PI / 2
      const spread = 0.55
      const aInPilar = pilares.map(p => PILARES[p].areas).flat()
        .filter(a => areaMap.get(a)?.pilar === area.pilar)
      const idx = aInPilar.indexOf(nome as NomeArea)
      const ang = baseAng + (idx - 1) * spread
      const dist = 260 + Math.random() * 20
      const c = COR[area.status as StatusArea] ?? COR.verde
      nos.push({
        id: nome, tipo: 'area', label: nome,
        x: cx + Math.cos(ang) * dist, y: cy + Math.sin(ang) * dist,
        vx: (Math.random() - 0.5) * 2, vy: (Math.random() - 0.5) * 2,
        r: 38, color: '#fff', bgColor: c.bg, borderColor: c.hex, statusColor: c.hex,
        area: nome as NomeArea, pilar: area.pilar, status: area.status,
      })
    })

    return nos
  }

  // simulação de força ──────────────────────────────────────────────────────────
  function step(W: number, H: number) {
    const nodes = nodesRef.current
    const links = linksRef.current
    const cx = W / 2, cy = H / 2
    const DAMPING = 0.78, REPULSION = 4000, GRAVITY = 0.012

    nodes.forEach(n => {
      if (n.dragging) return
      n.vx += (cx - n.x) * GRAVITY * 0.03
      n.vy += (cy - n.y) * GRAVITY * 0.03
    })

    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i], b = nodes[j]
        const dx = b.x - a.x, dy = b.y - a.y
        const d2 = dx * dx + dy * dy + 1
        const d = Math.sqrt(d2)
        const force = REPULSION / d2
        const fx = (dx / d) * force, fy = (dy / d) * force
        if (!a.dragging) { a.vx -= fx; a.vy -= fy }
        if (!b.dragging) { b.vx += fx; b.vy += fy }
      }
    }

    links.forEach(link => {
      const s = nodes.find(n => n.id === link.s)
      const t = nodes.find(n => n.id === link.t)
      if (!s || !t) return
      const dx = t.x - s.x, dy = t.y - s.y
      const d = Math.sqrt(dx * dx + dy * dy) || 1
      const delta = (d - link.dist) * link.strength
      const fx = (dx / d) * delta, fy = (dy / d) * delta
      if (!s.dragging) { s.vx += fx; s.vy += fy }
      if (!t.dragging) { t.vx -= fx; t.vy -= fy }
    })

    nodes.forEach(n => {
      if (n.dragging) return
      n.vx *= DAMPING; n.vy *= DAMPING
      n.x += n.vx; n.y += n.vy
      const pad = n.r + 20
      if (n.x < pad) { n.x = pad; n.vx *= -0.3 }
      if (n.x > W - pad) { n.x = W - pad; n.vx *= -0.3 }
      if (n.y < pad) { n.y = pad; n.vy *= -0.3 }
      if (n.y > H - pad) { n.y = H - pad; n.vy *= -0.3 }
    })
  }

  // renderização ────────────────────────────────────────────────────────────────
  function draw(
    ctx: CanvasRenderingContext2D,
    W: number, H: number, dpr: number,
    ativa: NomeArea | null
  ) {
    ctx.clearRect(0, 0, W, H)
    const nodes = nodesRef.current
    const links = linksRef.current
    const pending = pendingClickRef.current
    const conexoesIds = ativa
      ? conexoesCacheRef.current.map(c => c.area)
      : []

    links.forEach(link => {
      const s = nodes.find(n => n.id === link.s)
      const t = nodes.find(n => n.id === link.t)
      if (!s || !t) return
      // Só o link direto da área ativa com o seu pilar fica destacado
      const isHL = ativa && (link.s === ativa || link.t === ativa)
      const sx = s.x * dpr, sy = s.y * dpr, tx = t.x * dpr, ty = t.y * dpr
      const mx = (sx + tx) / 2, my = (sy + ty) / 2
      ctx.beginPath()
      ctx.moveTo(sx, sy)
      ctx.quadraticCurveTo(mx, my, tx, ty)
      ctx.strokeStyle = isHL ? '#57AA8F' : '#c8d8d2'
      ctx.lineWidth = isHL ? 2 * dpr : 1 * dpr
      ctx.globalAlpha = isHL ? 0.85 : 0.5
      ctx.stroke()
      ctx.globalAlpha = 1
    })

    nodes.forEach(n => {
      const x = n.x * dpr, y = n.y * dpr, r = n.r * dpr
      const isActive = n.id === ativa
      const dimmed = ativa && !isActive && n.tipo === 'area' &&
        !conexoesIds.includes(n.id as NomeArea)

      ctx.globalAlpha = dimmed ? 0.35 : 1

      if (!dimmed) {
        ctx.shadowColor = isActive ? (n.statusColor ?? '#57AA8F') : 'rgba(42,63,69,0.12)'
        ctx.shadowBlur = isActive ? 18 * dpr : 8 * dpr
      }

      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fillStyle = n.bgColor
      ctx.fill()

      if (n.borderColor) {
        ctx.strokeStyle = n.borderColor
        ctx.lineWidth = isActive ? 2.5 * dpr : 1.5 * dpr
        ctx.stroke()
      }
      ctx.shadowBlur = 0

      // anel de feedback imediato antes do re-render do painel
      if (n.area && n.area === pending && !isActive) {
        ctx.beginPath()
        ctx.arc(x, y, r + 5 * dpr, 0, Math.PI * 2)
        ctx.strokeStyle = n.borderColor ?? '#57AA8F'
        ctx.lineWidth = 2 * dpr
        ctx.globalAlpha = 0.6
        ctx.stroke()
        ctx.globalAlpha = 1
      }

      if (n.tipo === 'area' && n.statusColor) {
        ctx.beginPath()
        ctx.arc(x, y - r * 0.60, 5 * dpr, 0, Math.PI * 2)
        ctx.fillStyle = n.statusColor
        ctx.fill()
      }

      ctx.globalAlpha = dimmed ? 0.35 : 1
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'

      if (n.tipo === 'root') {
        const lines = n.label.split('\n')
        ctx.font = `600 ${11.5 * dpr}px Inter, system-ui, sans-serif`
        ctx.fillStyle = '#fff'
        lines.forEach((l, i) => {
          ctx.fillText(l, x, y + (i - (lines.length - 1) / 2) * 14 * dpr)
        })
      } else if (n.tipo === 'pilar') {
        ctx.font = `500 ${9 * dpr}px Inter, system-ui, sans-serif`
        ctx.fillStyle = '#5B6F73'
        const words = n.label.split(' ')
        const lines2: string[] = []
        let cur = ''
        words.forEach(w => {
          const test = cur ? cur + ' ' + w : w
          if (ctx.measureText(test).width > n.r * 1.6 * dpr) { lines2.push(cur); cur = w }
          else cur = test
        })
        if (cur) lines2.push(cur)
        lines2.forEach((l, i) => {
          ctx.fillText(l, x, y + (i - (lines2.length - 1) / 2) * 12 * dpr)
        })
      } else {
        const maxW = n.r * 1.6 * dpr
        const fontSize = 9.5 * dpr
        ctx.font = `500 ${fontSize}px Inter, system-ui, sans-serif`
        ctx.fillStyle = '#2A3F45'
        const words = n.label.split(' ')
        const lines2: string[] = []
        let cur = ''
        words.forEach(w => {
          const test = cur ? cur + ' ' + w : w
          if (ctx.measureText(test).width > maxW) { if (cur) lines2.push(cur); cur = w }
          else cur = test
        })
        if (cur) lines2.push(cur)
        const lineH = 13 * dpr
        const offsetY = 5 * dpr
        const totalH = lines2.length * lineH
        const startY = y + offsetY - totalH / 2 + lineH / 2
        lines2.forEach((l, i) => ctx.fillText(l, x, startY + i * lineH))
      }

      ctx.globalAlpha = 1
    })
  }

  // mount ───────────────────────────────────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current
    const wrap = wrapRef.current
    if (!canvas || !wrap) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    let W = 0, H = 0

    function resize() {
      const ow = wrap!.offsetWidth
      const oh = wrap!.offsetHeight
      const dpr = window.devicePixelRatio || 1
      canvas!.style.width = ow + 'px'
      canvas!.style.height = oh + 'px'
      W = ow * dpr
      H = oh * dpr
      canvas!.width = W
      canvas!.height = H
      // Só cria nós na primeira montagem (lista vazia).
      // Redimensionar por abertura do painel não pode recriar posições.
      if (nodesRef.current.length === 0) {
        nodesRef.current = criarNos(ow, oh)
      }
    }
    resize()

    const ro = new ResizeObserver(() => { resize() })
    ro.observe(wrap)

    function loop() {
      if (W > 0 && H > 0) {
        const dpr = window.devicePixelRatio || 1
        step(W / dpr, H / dpr)
        draw(ctx!, W, H, dpr, areaAtivaRef.current)
      }
      rafRef.current = requestAnimationFrame(loop)
    }
    loop()

    return () => {
      cancelAnimationFrame(rafRef.current)
      ro.disconnect()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // atualiza ref quando anotações mudam para draw() pegar a versão atual
  const anotacoesRef = useRef(anotacoes)
  useEffect(() => { anotacoesRef.current = anotacoes }, [anotacoes])

  // limpa o pending quando o painel React alcança o estado clicado
  useEffect(() => {
    if (pendingClickRef.current === areaAtiva) {
      pendingClickRef.current = null
    }
  }, [areaAtiva])

  // recalcula TF-IDF quando areaAtiva muda (via transition, não bloqueia abertura)
  useEffect(() => {
    if (!areaAtiva) return
    conexoesCacheRef.current = detectarConexoes(areaAtiva, anotacoes, todosMapas)
    setCalculandoConexoes(false)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [areaAtiva])

  // hit-test ────────────────────────────────────────────────────────────────────
  function hitTest(x: number, y: number): No | null {
    const nodes = nodesRef.current
    for (let i = nodes.length - 1; i >= 0; i--) {
      const n = nodes[i]
      const dx = x - n.x, dy = y - n.y
      if (dx * dx + dy * dy < n.r * n.r) return n
    }
    return null
  }

  function getXY(e: MouseEvent | TouchEvent): { x: number; y: number } {
    const rect = wrapRef.current!.getBoundingClientRect()
    if ('touches' in e) {
      return { x: e.touches[0].clientX - rect.left, y: e.touches[0].clientY - rect.top }
    }
    return { x: (e as MouseEvent).clientX - rect.left, y: (e as MouseEvent).clientY - rect.top }
  }

  // drag & click ────────────────────────────────────────────────────────────────
  const draggingRef = useRef<No | null>(null)
  const dragOffRef = useRef({ x: 0, y: 0 })
  const didDragRef = useRef(false)

  const onMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const { x, y } = getXY(e.nativeEvent)
    const hit = hitTest(x, y)
    if (hit) {
      draggingRef.current = hit
      hit.dragging = true
      dragOffRef.current = { x: x - hit.x, y: y - hit.y }
      didDragRef.current = false
    }
  }, [])

  const onMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!draggingRef.current) return
    const { x, y } = getXY(e.nativeEvent)
    draggingRef.current.x = x - dragOffRef.current.x
    draggingRef.current.y = y - dragOffRef.current.y
    draggingRef.current.vx = 0
    draggingRef.current.vy = 0
    didDragRef.current = true
  }, [])

  const handleClick = useCallback((node: No) => {
    if (node.tipo !== 'area') {
      areaAtivaRef.current = null
      pendingClickRef.current = null
      setPainelArea(null)
      setAreaAtiva(null)
      conexoesCacheRef.current = []
      return
    }
    const nome = node.area!
    if (areaAtivaRef.current === nome) {
      areaAtivaRef.current = null
      pendingClickRef.current = null
      setPainelArea(null)
      setAreaAtiva(null)
      conexoesCacheRef.current = []
    } else {
      pendingClickRef.current = nome
      areaAtivaRef.current = nome
      // Abre o painel imediatamente com título/status/histórico
      setPainelArea(nome)
      setAddAberto(false)
      setTextoAdd('')
      setErroAdd('')
      // TF-IDF calculado em transition — não bloqueia a abertura do painel
      setCalculandoConexoes(true)
      conexoesCacheRef.current = []
      startTransition(() => {
        setAreaAtiva(nome)
      })
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const onMouseUp = useCallback(() => {
    if (!draggingRef.current) return
    if (!didDragRef.current) handleClick(draggingRef.current)
    draggingRef.current.dragging = false
    draggingRef.current = null
  }, [handleClick])

  const onTouchStart = useCallback((e: React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault()
    const { x, y } = getXY(e.nativeEvent)
    const hit = hitTest(x, y)
    if (hit) {
      draggingRef.current = hit
      hit.dragging = true
      dragOffRef.current = { x: x - hit.x, y: y - hit.y }
      didDragRef.current = false
    }
  }, [])

  const onTouchMove = useCallback((e: React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault()
    if (!draggingRef.current) return
    const { x, y } = getXY(e.nativeEvent)
    draggingRef.current.x = x - dragOffRef.current.x
    draggingRef.current.y = y - dragOffRef.current.y
    draggingRef.current.vx = 0
    draggingRef.current.vy = 0
    didDragRef.current = true
  }, [])

  const onTouchEnd = useCallback(() => {
    if (!draggingRef.current) return
    if (!didDragRef.current) handleClick(draggingRef.current)
    draggingRef.current.dragging = false
    draggingRef.current = null
  }, [handleClick])

  // salvar anotação ─────────────────────────────────────────────────────────────
  function salvarAnotacao() {
    if (!areaAtiva) return
    if (textoAdd.trim().length < 10) {
      setErroAdd('A anotação precisa ter pelo menos 10 caracteres.')
      return
    }
    const area = areaAtiva
    const texto = textoAdd.trim()
    startTransition(async () => {
      const result = await adicionarAnotacao(area, texto)
      if ('error' in result) {
        setErroAdd(result.error)
      } else {
        setAnotacoes(prev => [result.data, ...prev])
        setTextoAdd('')
        setAddAberto(false)
        setErroAdd('')
      }
    })
  }

  // dados do painel — painelArea abre instantâneo, areaAtiva (via transition) traz correlações
  const dadosArea = painelArea ? areaMap.get(painelArea) : null
  const statusAtiva = dadosArea?.status ?? 'verde'
  const corAtiva = COR[statusAtiva]
  const timeline = painelArea ? construirTimeline(painelArea, todosMapas, anotacoes) : []
  const conexoes = conexoesCacheRef.current
  const baseAtiva = painelArea ? BASE_AREAS[painelArea] : null
  const pilarLabel = dadosArea ? PILARES[dadosArea.pilar].label : ''

  return (
    <div className="flex h-full overflow-hidden">
      {/* canvas */}
      <div ref={wrapRef} className="relative flex-1 overflow-hidden">
        <canvas
          ref={canvasRef}
          className="absolute left-0 top-0 cursor-grab active:cursor-grabbing touch-none select-none outline-none"
          onMouseDown={onMouseDown}
          onMouseMove={onMouseMove}
          onMouseUp={onMouseUp}
          onTouchStart={onTouchStart}
          onTouchMove={onTouchMove}
          onTouchEnd={onTouchEnd}
        />

        {/* legenda */}
        {!areaAtiva && (
          <div className="pointer-events-none absolute bottom-4 left-4 flex flex-col gap-1.5 rounded-xl bg-white px-3 py-2.5 text-xs shadow-md">
            {(['verde', 'amarelo', 'vermelho'] as StatusArea[]).map(s => (
              <div key={s} className="flex items-center gap-1.5 text-mt-apoio">
                <span className="size-2 rounded-full flex-shrink-0" style={{ background: COR[s].hex }} />
                {COR[s].label}
              </div>
            ))}
          </div>
        )}

        {/* hint */}
        {!painelArea && (
          <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-white px-3.5 py-1.5 text-xs text-mt-apoio shadow-md">
            Arraste · Clique numa área para ver histórico
          </div>
        )}
      </div>

      {/* painel lateral — abre com painelArea (imediato), correlações via areaAtiva (transition) */}
      <div
        className="flex-shrink-0 overflow-hidden border-l border-mt-border bg-white transition-[width] duration-150 ease-[cubic-bezier(.4,0,.2,1)] flex flex-row"
        style={{ width: painelArea ? 600 : 0 }}
      >
        {/* coluna principal */}
        <div className="flex h-full w-[300px] flex-shrink-0 flex-col overflow-hidden border-r border-mt-border/50">
          {/* topo */}
          <div className="flex-shrink-0 border-b border-mt-border px-5 py-4">
            <div className="mb-2.5 flex items-start justify-between gap-2.5">
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className="size-2.5 rounded-full flex-shrink-0"
                    style={{ background: corAtiva.hex }}
                  />
                  <span className="text-[17px] font-bold text-mt-green-dark">
                    {painelArea}
                  </span>
                </div>
                <div className="mt-0.5 text-[11px] text-mt-apoio">{pilarLabel}</div>
              </div>
              <button
                onClick={() => {
                  setPainelArea(null)
                  setAreaAtiva(null)
                  areaAtivaRef.current = null
                  conexoesCacheRef.current = []
                }}
                className="flex size-6 flex-shrink-0 items-center justify-center rounded-full bg-mt-off-white text-mt-apoio hover:bg-[#ddeae6] transition-colors"
                aria-label="Fechar painel"
              >
                <X className="size-3.5" />
              </button>
            </div>
            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider ${CHIP_CLASS[statusAtiva]}`}>
              {corAtiva.label}
            </span>
          </div>

          {/* scroll */}
          <div className="flex-1 overflow-y-auto px-5 pb-16 [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:rounded [&::-webkit-scrollbar-thumb]:bg-mt-border">

            {/* adicionar anotação */}
            <div className="mt-4 overflow-hidden rounded-[10px] border border-mt-border/50 bg-white shadow-sm">
              {!addAberto ? (
                <button
                  onClick={() => setAddAberto(true)}
                  className="flex w-full items-center justify-center gap-1.5 bg-mt-green px-4 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#4a9880]"
                >
                  <Plus className="size-3.5" />
                  Adicionar uma anotação
                </button>
              ) : (
                <>
                  <textarea
                    autoFocus
                    value={textoAdd}
                    onChange={e => { setTextoAdd(e.target.value); setErroAdd('') }}
                    placeholder="O que está por trás dessa área agora?"
                    className="w-full resize-none border-none bg-mt-off-white px-4 py-3.5 text-[13px] leading-relaxed text-mt-green-dark placeholder-[#a0b5b0] outline-none min-h-[88px]"
                  />
                  {erroAdd && (
                    <p className="px-4 py-1 text-[11px] text-[#C05050]">{erroAdd}</p>
                  )}
                  <div className="flex items-center justify-end gap-2 border-t border-mt-border/50 bg-mt-off-white px-3 py-2">
                    <button
                      onClick={() => { setAddAberto(false); setTextoAdd(''); setErroAdd('') }}
                      className="rounded-md px-2 py-1 text-[12px] text-mt-apoio hover:bg-[#ddeae6] hover:text-mt-green-dark transition-colors"
                    >
                      Cancelar
                    </button>
                    <button
                      onClick={salvarAnotacao}
                      disabled={isPending}
                      className="rounded-full bg-mt-green-dark px-3.5 py-1.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#1e2f33] disabled:opacity-60"
                    >
                      {isPending ? 'Salvando…' : 'Salvar'}
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* histórico */}
            <div className="mt-5">
              <div className="mb-2.5 text-[10px] font-bold uppercase tracking-widest text-mt-apoio">
                Histórico
              </div>
              {timeline.length === 0 ? (
                <p className="text-[12.5px] text-mt-apoio leading-relaxed">
                  Nenhuma avaliação ou anotação ainda.
                </p>
              ) : (
                <div className="flex flex-col">
                  {timeline.map((entrada, i) => {
                    const data = new Date(entrada.data).toLocaleDateString('pt-BR', {
                      day: 'numeric', month: 'short', year: 'numeric'
                    })
                    const corPonto = entrada.tipo === 'avaliacao' && entrada.status
                      ? COR[entrada.status].hex
                      : '#a0b5b0'
                    return (
                      <div key={`${entrada.tipo}-${entrada.data}-${i}`} className="relative flex gap-2.5 pt-3 border-b border-mt-border/50 last:border-b-0">
                        {i < timeline.length - 1 && (
                          <div className="absolute left-[3.5px] top-7 bottom-0 w-px bg-mt-border/50" />
                        )}
                        <div className="mt-1 flex-shrink-0">
                          <span className="block size-2 rounded-full" style={{ background: corPonto }} />
                        </div>
                        <div className="flex-1 min-w-0 pb-3">
                          <div className="flex items-center gap-1.5 mb-1">
                            <span className="text-[11px] text-mt-apoio">{data}</span>
                            {entrada.tipo === 'avaliacao' && entrada.status && (
                              <span className={`inline-flex items-center rounded-full px-1.5 py-0 text-[10px] font-semibold ${CHIP_CLASS[entrada.status]}`}>
                                {COR[entrada.status].label}
                              </span>
                            )}
                          </div>
                          {entrada.texto ? (
                            <div className={`rounded-[7px] px-2.5 py-2 text-[12.5px] leading-relaxed ${entrada.tipo === 'avaliacao' ? 'bg-mt-off-white text-mt-green-dark italic' : 'bg-mt-off-white text-mt-apoio'}`}>
                              {entrada.tipo === 'avaliacao' ? <>&ldquo;{entrada.texto}&rdquo;</> : entrada.texto}
                            </div>
                          ) : entrada.tipo === 'avaliacao' ? (
                            <div className="text-[12px] text-mt-apoio/60 italic">sem observação registrada</div>
                          ) : null}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {/* CTA novo mapa */}
            <button
              onClick={onNovoMapa}
              className="mt-5 flex w-full cursor-pointer items-center gap-3 rounded-[10px] border border-mt-border/50 bg-mt-off-white px-4 py-3.5 shadow-sm transition-colors hover:border-mt-green hover:shadow-md text-left"
            >
              <div className="flex-1">
                <div className="text-[13px] font-semibold text-mt-green-dark">Fazer um novo Mapa da Vida</div>
                <div className="text-[11.5px] text-mt-apoio leading-snug mt-0.5">Reavalie as 9 áreas e atualize seu diagnóstico</div>
              </div>
              <span className="flex size-7 flex-shrink-0 items-center justify-center rounded-full bg-mt-green-dark text-white">
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                  <path d="M2.5 6h7M6.5 3l3 3-3 3" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </span>
            </button>

            {/* base científica */}
            {baseAtiva && (
              <div className="mt-5 mb-2">
                <div className="mb-2.5 text-[10px] font-bold uppercase tracking-widest text-mt-apoio">
                  Base científica
                </div>
                <div className="border-l-[2.5px] border-mt-green bg-[#E8F5F11A] py-2.5 pl-3 pr-2 rounded-r-[7px] text-[12.5px] leading-relaxed text-mt-apoio">
                  {baseAtiva.destaque}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* coluna de correlações — leitura apenas, sem navegação */}
        <div className="flex h-full w-[300px] flex-shrink-0 flex-col overflow-hidden bg-mt-off-white">
          <div className="flex-shrink-0 border-b border-mt-border px-5 py-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-mt-apoio">
              Registros relacionados
            </div>
            <div className="mt-0.5 text-[11px] text-mt-apoio/70 leading-snug">
              Temas que aparecem em outras áreas
            </div>
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-5 pb-10 [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-thumb]:rounded [&::-webkit-scrollbar-thumb]:bg-mt-border">
            {calculandoConexoes ? (
              <div className="flex items-center gap-2 text-[12px] text-mt-apoio">
                <span className="size-3.5 rounded-full border-2 border-mt-green border-t-transparent animate-spin flex-shrink-0" />
                Analisando registros…
              </div>
            ) : conexoes.length === 0 ? (
              <p className="text-[12.5px] text-mt-apoio leading-relaxed">
                Nenhum tema em comum identificado ainda entre as suas avaliações e anotações.
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                {conexoes.map(c => {
                  const areaConexao = areaMap.get(c.area)
                  const corC = areaConexao ? COR[areaConexao.status] : COR.verde
                  const pilarC = areaConexao ? PILARES[areaConexao.pilar].label : ''
                  return (
                    <div
                      key={c.area}
                      className="rounded-[10px] border border-mt-border/50 bg-white p-3.5 shadow-sm"
                    >
                      <div className="mb-2 flex items-center gap-2">
                        <span className="size-2 rounded-full flex-shrink-0" style={{ background: corC.hex }} />
                        <span className="flex-1 text-[12px] font-semibold text-mt-green-dark">{c.area}</span>
                        <span className="text-[10px] text-mt-apoio">{pilarC}</span>
                      </div>
                      {c.data && (
                        <div className="mb-1.5 text-[10px] text-mt-apoio/70">
                          {new Date(c.data).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </div>
                      )}
                      <div
                        className="text-[12px] italic leading-relaxed text-mt-green-dark [&_mark]:not-italic [&_mark]:font-semibold [&_mark]:bg-[#FBF5E6] [&_mark]:text-[#8A6A1A] [&_mark]:rounded [&_mark]:px-0.5"
                        dangerouslySetInnerHTML={{ __html: c.textoCompleto }}
                      />
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
