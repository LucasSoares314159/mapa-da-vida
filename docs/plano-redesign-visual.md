# Plano — Upgrade visual da TRILHA (referência "Monetra")

Status: **em execução** (branch `style/redesign-visual`, empilhada sobre o PR #25).
Fases concluídas: 1 (tokens), 2 (layout: moldura + rail + título na página),
3 parcial (dashboard 75/25 + sweep de borda D4), 4 (leitores). Faltam:
metric cards por tela e alargar/arejar hábitos, objetivos, momento, rotina e
conteúdo (follow-up), e confirmações D2/D3.

## 1. Contexto

Upgrade de estética das telas internas: espaçamento, raios, distribuição, menus,
leitores e disposição na tela. **Mantém** cores, branding e tipografia já definidos
(sistema da LP `/trilha`). Fora de escopo: LP, checkout, e-mails, Supabase/dados.

## 2. O que a referência realmente mostra

Dashboard financeiro "Monetra" (mockup de Dribbble), claro, 2048×1536. As medidas
abaixo são **estimadas a olho sobre a imagem** (não extraídas do CSS, que não
existe); servem de proporção, não de valor final. Valores finais são calibrados
na fase 1 comparando screenshot lado a lado.

### Estrutura
1. **Moldura flutuante** — o app inteiro é um container arredondado (~40px) com
   sombra suave sobre um fundo cinza. *É chrome de mockup; ver decisão D1.*
2. **Barra superior** — logo à esquerda, **abas em pílulas brancas** no centro
   (a ativa um pouco mais marcada), à direita botões circulares (sino, engrenagem)
   e avatar circular colorido.
3. **Rail esquerdo, duas cápsulas brancas flutuantes** (não é uma coluna colada na
   borda): cápsula de cima com 5 ícones de navegação; cápsula de baixo com
   configurações, ajuda e sair. **Só ícones, sem rótulo.** Item ativo = **círculo
   escuro com ícone branco** (não é verde).
4. **Cabeçalho da página dentro do conteúdo** — saudação grande ("Good morning,
   Oripio", ~44px, peso médio, preto) + subtítulo cinza + campo de busca em pílula
   à direita. O título sai do Header e vai para a página.
5. **Grade do conteúdo** — coluna principal larga (~75%) + **coluna direita
   estreita (~25%)** com 3 cards empilhados.
   - Linha de cima: 1 card hero (valor grande + CTA pílula + 3 atalhos em tiles
     cinza) ao lado de 4 cards de métrica em 2×2.
   - Card grande de gráfico embaixo: título, valor, abas em pílula, seletor
     "Yearly", **barras com topo arredondado**, as inativas quase brancas e a
     **ativa em degradê limão com tooltip preto**.
   - Coluna direita: avatares, cartão escuro, botões Deposit/Transfer, grade de 3
     ações rápidas, card de plano com CTA pílula de largura total.

### Linguagem visual
- **Cards brancos sem contorno**, sombra quase imperceptível, sobre fundo
  cinza-claro. Hoje usamos `border-linha` + `shadow-mt-1`.
- **Dois níveis de raio**: card grande ~28px (display) e **tile interno cinza-claro
  (#F6F6F6) ~20px**. Tudo que é botão/aba/campo é **pílula completa**.
- **Padding interno é modesto** (~20px display) comparado ao raio. O "arejado" vem
  dos **vãos entre cards (~22–32px)** e da margem externa, não de padding gordo.
- **Card de métrica**: ícone em círculo + título + menu "···" no topo; valor grande
  embaixo + **chip de variação** pequeno (verde ↑ / vermelho ↓).
- **Tipografia**: sans neutra, pesos 400/500, preto puro nos títulos, numerais
  grandes, parte decimal em cinza (`19,820.00` com `.00` claro).
- **Acento limão** só em: CTA principal, ícone do logo, barra ativa do gráfico,
  avatar ativo. Todo o resto é branco, cinza e preto.

### Correções ao que eu tinha dito antes (v1 do plano)
- "Barra de progresso fina" era na verdade **a barra ativa do gráfico**.
- "Card central de raio ~66px" era a **moldura externa**, não um card.
- "Rail com menu e rótulo no hover": o rail da referência **não tem rótulo
  nenhum** e é feito de **duas cápsulas separadas**.
- Os valores de padding da v1 (card 24→28, painel 48→56) foram chutados da
  geometria e **estavam errados na direção**: a referência tem padding interno
  pequeno e vãos grandes. Corrigido na seção 5.

## 3. Decisões já tomadas (mantidas)

1. **Acento**: manter `mt-green` (#57AA8F). Nenhuma cor nova; o limão da referência
   é só o "papel" do acento.
2. **Raio**: agressivo.
3. **Menu desktop**: rail de ícones.

## 4. O que mantemos (intocável)

- Paleta `mt-*` (incl. `mt-green-dark` #2A3F45, `mt-off-white` #EDF2EF,
  `mt-green-sup`, `mt-apoio`) e `lib/cores-status.ts`.
- Fontes Satoshi (títulos, minúsculo), DM Sans (texto), Lora (apoio).
- `font-semibold` e a escala de hero de `TelaTexto`.
- Nomes dos aliases (`rounded-card`, `p-card`, `gap-pilha` etc.): os componentes
  só herdam valores novos.

## 5. Escala de tokens revisada

`app/globals.css` (`:root` + bloco mobile). Atual → novo:

| Token | Atual | v1 | **v2 (recalibrado)** | Por quê |
|---|---|---|---|---|
| `--raio-sm` (tile/elemento) | 12 | 14 | **16** | tile interno ≈ 20/28 do card |
| `--raio-card` | 16 | 20 | **24** | card ≈ 28 display, ~24 em app real |
| `--raio-painel` | 24 | 28 | **32** | contêiner maior que card |
| botão/aba/campo | `rounded-full` | — | `rounded-full` | já está; manter |
| `--pad-card` | 24 | 28 | **24 (não muda)** | ref. tem padding modesto |
| `--pad-card-lg` | 32 | 36 | **32 (não muda)** | idem |
| `--pad-painel` | 48 | 56 | **48 (não muda)** | idem |
| `--gap-pilha` | 12 | 16 | **16** | vão vertical entre cards ≈ 18–22 |
| `--gap-grade` | 24 | 28 | **28** | vão horizontal ≈ 26–30 |
| `--espaco-titulo` | 40 | 44 | **40 (não muda)** | — |
| mobile painel / grade | 20 / 16 | — | **24 / 20** | proporcional |

Novos tokens: `--raio-casca` (moldura, só `lg+`, 0 no mobile), `--margem-casca`
(~24px `lg+`, 0 no mobile), `--largura-rail` (~72px).

**Contorno e sombra (muda uma regra do design system):** nas telas internas o card
deixa de ter `border-linha` e fica só com sombra mais suave. A regra "contorno
sempre `border-linha`" continua valendo para **divisórias e campos**, só deixa de
valer para **card em superfície clara**. Isso exige atualizar o skill
`auditoria-de-drift-de-design` (os greps) e o comentário do `:root`.
Hoje há **47** usos de `border-*-linha`, **148** de `rounded-card/painel/elemento`,
**27** de `shadow-mt-*`, **10** de raio literal `rounded-[Npx]`.

## 6. Mudanças por área

### 6.1 Casca e fundo (`AuthLayout`)
- Fundo da área de conteúdo: manter `mt-off-white`; cards brancos por cima.
- Gap externo entre rail, conteúdo e coluna direita (~16–24px), em vez de painéis
  colados com `border-r`.
- **Moldura flutuante (D1 = sim, só no web):** a partir de `lg`, o app inteiro
  fica dentro de um container `--raio-casca` (~36px) com sombra suave, margem
  externa ~24px e fundo de página um tom mais escuro que `mt-off-white`.
  **Abaixo de `lg` (celular/tablet): sem moldura**, tela cheia, sem margem
  externa nem raio na borda da tela, mantendo `NavInferior`, safe-area e `h-dvh`.
  O scroll continua dentro do `main` (a moldura não rola).

### 6.2 Rail de ícones (`Sidebar`) — mudança real de navegação
- Largura ~72px, **duas cápsulas brancas** `rounded-full`, flutuando com gap.
- Cápsula 1: os 6 itens atuais (Conteúdo, Hábitos, Momento, Rotina, Objetivos,
  Mapas) só com ícone; `title` + tooltip acessível (`aria-label`) no lugar do rótulo.
- **Ativo = círculo `mt-green-dark` com ícone branco** (o círculo escuro da
  referência, na nossa paleta). Hover = `mt-green-sup`.
- "+ Novo mapa" vira botão circular `mt-green` no rail.
- Cápsula 2 (base): conta/ajuda e sair. **Contagem de membros** sai do rail
  (sem espaço) → vai para o `MenuConta`. *Confirmar em D3.*
- Logo (ícone + "trilha") sobe para o Header, como na referência.
- Rail só em `lg+`; celular continua `NavInferior` + `MenuConta`.

### 6.3 Header
- Logo à esquerda; no meio, **abas em pílula** só onde a tela tem seções
  (ex.: abas internas de Hábitos); à direita: YouTube/Newsletter/WhatsApp
  reestilizados como botões-pílula brancos com sombra (WhatsApp mantém o verde
  do canal) e avatar circular.
- **Título da página sai do Header** e vira saudação/título grande dentro do
  conteúdo (`h1` Satoshi minúsculo, ~40–44px desktop, subtítulo em `mt-apoio`).
  Não adicionar sino, busca ou engrenagem sem função real (ver D2).

### 6.4 Telas internas (grade: principal ~70–75% + lateral ~25–30%)
- `/dashboard` (Meus Mapas), `/content`, `/habitos`, `/objetivos`, `/momento`,
  `/rotina`.
- Padrão de card de métrica da referência (ícone em círculo + título + valor
  grande + chip de variação) aplicado onde já há número: progresso de módulos,
  hábitos da semana, evolução dos mapas.
- Tiles internos cinza-claro (`rounded-elemento`) para atalhos/ações.
- Gráficos (`EvolucaoMapas`, progresso de hábitos): barras de topo arredondado,
  inativas em tom quase branco, **ativa em `mt-green`** (degradê para
  `mt-green-sup`) com tooltip `mt-green-dark`.
- Coluna lateral só onde há conteúdo real para ela (próxima ação, progresso,
  CTA). Tela sem conteúdo lateral fica em coluna única, sem card vazio.

### 6.5 Leitores
- `LeituraModuloOverlay`: manter coluna `max-w-[640px]`, raios novos, vão maior,
  barra de progresso em pílula fina.
- `ConteudoModulo`, `ModuloAula`, `MaterialApoioPagina`, `ModulosSidebar`:
  nova escala, tiles cinza para listas de aulas, botões em pílula. **Sem mudar
  conteúdo nem texto.**

### 6.6 Componentes de UI (`components/ui`)
- Botão primário, aba, campo e chip em pílula (`rounded-full`); chip de variação
  usa `lib/cores-status.ts`, sem cor nova.

## 7. Fases de execução

0. **Linha de base** — screenshots das telas atuais em 1440px e 390px, para
   comparar antes/depois. (Sem escrita em produção; ver riscos.)
1. **Tokens** — `app/globals.css` + comentário do `:root`. Commit `style:`.
2. **Layout base** — `AuthLayout`, `Sidebar` (rail), `Header`, `NavInferior`,
   `MenuConta`.
3. **Telas internas** — uma por commit.
4. **Leitores** — overlay, aula, material, sidebar de módulos.
5. **Verificação** — `npm run lint`, `npm run build`, greps do skill de drift
   (atualizado), screenshots lado a lado com a referência, PR para `main`.

Regras: branch dedicada (feita `style/redesign-visual`, a partir de
`style/design-drift` porque o clean-up do PR #25 — `lib/cores-status.ts` e a
normalização de tokens — é pré-requisito) + PR; commits `style:`/`refactor:`;
nada em Supabase, LP ou checkout; sem biblioteca nova; interface e comentários
em pt-BR.

## 8. Decisões pendentes

- **D1 — Moldura flutuante: FECHADA.** Reproduzir no web (`lg+`), adaptar no
  mobile (sem moldura). Risco: gasta ~48px de largura/altura úteis em notebook
  pequeno; se apertar em 1280px, reduzo a margem para 12–16px.
- **D2 — Itens decorativos da referência** (sino, busca, engrenagem, avatares
  "quick send", cartão escuro): *recomendo não incluir* nada que não tenha
  função hoje. O cartão escuro vira, no máximo, um card escuro `mt-green-dark`
  de destaque (ex.: próxima aula).
- **D3 — Contagem de membros e "Sair":** membros vai para `MenuConta`; "Sair"
  fica no rail inferior. Confirmar.
- **D4 — Contorno dos cards: FECHADA.** Remover `border-linha` dos cards
  internos, só sombra suave, e atualizar o skill de drift.
- **D5 — Texto sobre `mt-green`: FECHADA.** Texto branco sobre `mt-green` só em
  ≥18px/600 (CTAs grandes). Botões e chips pequenos usam `mt-green-dark` sobre
  `mt-green-sup`. Vale para as pílulas de CTA do card hero e do card lateral.

## 9. Riscos

- Projeto Supabase único: dev/preview escrevem em dados reais. Esta mudança é
  só visual; os screenshots usam login real, então **não criar/alterar dados**
  durante a verificação.
- Rail só com ícone reduz descoberta (os 6 itens perdem rótulo). Mitigar com
  tooltip, `aria-label` e destaque do ativo; revisar com 2–3 alunos antes de
  publicar.
- Remover contorno dos cards afeta 47 pontos; fazer por commit para reverter fácil.
