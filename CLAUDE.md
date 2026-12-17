# Mapa da Vida — CLAUDE.md

> **Como manter este arquivo:** ele descreve o que o código **não** diz por si só —
> decisões, invariantes e armadilhas. Não duplique o que se lê na fonte: aponte para
> ela. Ao terminar uma feature, rode o checklist em [Manutenção deste arquivo](#manutenção-deste-arquivo).

---

## Produto

**Trilha da Produtividade** (MindTrail) é um programa pago que ensina a pessoa a
construir seu próprio sistema de organização pessoal. São 8 módulos (`modulo-0` a
`modulo-7`) e lives. **Fonte de verdade: `MODULOS` em `lib/modulos.ts`** — a contagem
e a duração total da trilha derivam dela.

O **Mapa da Vida** é o Módulo 3 e o AHA moment: um diagnóstico reflexivo em que a
pessoa classifica 9 áreas da vida como verde/amarelo/vermelho e recebe um
fluxograma com análise. O choque de realidade motiva a mudança.

A plataforma web hospeda a trilha e quatro ferramentas que a acompanham: **Mapa**,
**Momento de Vida**, **Objetivos** e **Calculadora de Rotina**. Os vídeos vivem no
**YouTube** (embed por `videoId`). O texto de cada aula é nativo da plataforma — ver
[Conteúdo dos módulos](#conteúdo-dos-módulos-admin-modulos) — migrado manualmente do
Notion, que deixou de ser a fonte.

### Turmas

| Turma | Cadastros | Particularidade |
|---|---|---|
| Turma 1 | até julho/2026 | progresso migrado **sem data real** |
| Turma 2 | de 17/08/2026 | nasceu com registro de data |

`profiles` contém **apenas quem pagou** — 13 pessoas. Há ~47 contas em `auth.users`
sem perfil: resíduo da época em que o Mapa era um produto aberto e gratuito, cujos
perfis foram deletados de propósito. **Nunca reconciliar `auth.users` com
`profiles`** — isso reintroduziria não-clientes nas métricas.

---

## Ambiente

- **Pasta:** `/Users/danilo/Documents/mapa-da-vida`
- **Porta:** `3001` (`npm run dev`)
- **Node.js:** v22.x — v24 é incompatível
- **Preview de e-mails:** `npm run email` (porta 3002)
- **Processos travados:** `pkill -9 -f "next dev"`
- **macOS bloqueando o servidor:** `xattr -cr .` (já roda no `postinstall`)
- O aviso `Found lockfile missing swc dependencies` no boot é cosmético; ignore.
- **Funções da Vercel em São Paulo** (`regions: ["gru1"]` no `vercel.json`), ao lado do
  Supabase (`sa-east-1`). No padrão (`iad1`, Washington), cada tela fazia pelo menos duas
  idas e voltas em sequência entre os EUA e São Paulo.

### Antes de qualquer push

```bash
npx tsc --noEmit          # tipos
npx next lint             # ESLint — o build da Vercel FALHA em erros de lint
npm run build             # só com o dev parado
```

`tsc` sozinho **não** basta: já quebrou um deploy por erros de ESLint que ele não vê.

---

## Stack

| Camada | Tecnologia |
|---|---|
| Framework | Next.js 14.2.35 (App Router) |
| Linguagem | TypeScript |
| Estilo | Tailwind CSS v3 + shadcn/ui |
| Ícones | Lucide React |
| Formulários | react-hook-form + Zod |
| Fluxograma | @xyflow/react |
| Gráficos | Recharts |
| Animação | motion |
| Banco / Auth | Supabase (PostgreSQL) |
| E-mail | react-email + nodemailer (SMTP) |
| Hospedagem | Vercel |

### Next.js 14 — diferenças que causam erro

- `params` é **síncrono** (não `await params`)
- `cookies()` **não** é async
- `useFormState` de `react-dom` (não `useActionState`)
- `middleware.ts` na raiz (não `proxy.ts`, que é Next 16+)

---

## Rotas

| Rota | Descrição | Auth |
|---|---|---|
| `/` | Landing page | pública |
| `/auth/*` | login, cadastro, esqueci/redefinir senha, verificar e-mail, callback | pública |
| `/content` | Trilha: módulos e materiais | ✅ |
| `/content/modulo/[id]` | Aula individual | ✅ |
| `/content/material/[id]` | Material de apoio — quadro do Excalidraw | ✅ |
| `/mapa/novo` → `/mapa/[id]` | Fluxo conversacional do AHA moment | ✅ |
| `/mapa/preparacao` | Redirect para `/mapa/novo` — mantida pelos links já publicados | ✅ |
| `/diagnostico/[id]` | Diagnóstico completo | ✅ |
| `/momento` | Momento de Vida | ✅ |
| `/objetivos` | Objetivos + Radar de Coerência | ✅ |
| `/rotina` | Calculadora de Rotina | ✅ |
| `/habitos` | Monitor de Hábitos: tela Hoje (grade de círculos) | ✅ |
| `/habitos/novo`, `/habitos/[id]` | Criar · editar e arquivar hábito | ✅ |
| `/habitos/progresso` | Repetições, constância, calendário de 5 semanas e placar por hábito | ✅ |
| `/dashboard` | Mapas salvos e evolução | ✅ |
| `/manifest.webmanifest`, `/sw.js`, `/offline.html` | App instalável (PWA) — ver [App instalável](#app-instalável-pwa) | pública |
| `/admin` | Back office de métricas | ✅ + `ADMIN_EMAILS` |
| `/admin/modulos`, `/admin/modulos/[id]` | Editor do conteúdo escrito das aulas | ✅ + `ADMIN_EMAILS` |
| `/api/cron/emails` | Disparo diário (21h UTC) | `CRON_SECRET` |
| `/api/abacatepay/checkout` | Cria Checkout hospedado de pagamento único | pública (POST) |
| `/api/abacatepay/webhook` | Confirma pagamento e dispara acesso | secret + HMAC AbacatePay |
| `/api/admin/compras/reenviar-acesso` | Regenera link de uma compra | ✅ + `ADMIN_EMAILS` |
| `/compra/sucesso` | Confirmação visual após o Checkout | pública |
| `/quiz/[slug]` | Funil de quiz: perguntas → diagnóstico → VSL → checkout | pública |
| `/termos-uso`, `/cancelamento` | Termos de Uso e Política de Cancelamento e Reembolso | pública |

Toda rota autenticada passa pelo `matcher` do middleware, que além de barrar
visitante também **renova a sessão**. Ao criar rota protegida, adicione ao matcher —
uma página que só se defende com `getUser()` funciona, mas perde esse refresh.

---

## Estrutura

```
/app
  /actions        auth · mapa · momento · objetivos · progresso · rotina
  /admin          back office
  /api            abacatepay · cron/emails · cron/teste · admin
  /auth /content /mapa /diagnostico /momento /objetivos /rotina /dashboard
/components
  /ui             shadcn/ui
  /admin          Kpi · Funil · PainelMetricas · TabelaAlunos · Dedicacao · DistribuicaoModulos
  /mapa           MapaFlow · RevelacaoMapa · RevelacaoDiagnostico · AreaDestaqueOverlay
  /               AuthLayout · Header · Sidebar · NavInferior · MenuConta · RegistroServiceWorker · PassosInstalacao (e o resto)
  /habitos        HabitosHoje · CirculoHabito · FormularioHabito · ProgressoHabitos · ConviteInstalar · iconesHabito
  /lp
/lib              ver tabela abaixo
/emails           6 templates react-email
/hooks            useMetaPixel · useUTMForward · useCelebracao · useMarcarHabitos · useInstalacaoApp
/types/index.ts   tipos + PILARES + ESTACOES + COR_STATUS
```

### `/lib` — onde vive cada regra

| Arquivo | Responsabilidade |
|---|---|
| `analise.ts` | Diagnóstico do Mapa em 3 camadas |
| `blue-zones.ts` | Base científica por área, usada pela camada 3 |
| `metricas.ts` | **Todas** as agregações do back office |
| `progresso.ts` | Ponte índice da UI ↔ `modulo_id` do banco |
| `modulos.ts` | Catálogo das aulas — título, duração, `videoId` (fonte de verdade) |
| `materiais.ts` | Catálogo dos materiais de apoio — título e URL do quadro |
| `conteudo-modulos.ts` | Leitura/escrita dos blocos de texto de cada módulo (tabela `modulos_conteudo`) |
| `rotina.ts` | Cálculo de horas livres e Zona |
| `habitos.ts` | Dia em Brasília, semana, constância, calendário e teto do Monitor de Hábitos |
| `onboarding.ts` | Passos, progresso e falas do Mapa conversacional |
| `prazo.ts` | Labels de prazo de objetivo |
| `membros.ts` | Contagem de cadastrados |
| `email.ts` / `email-templates.ts` | Envio e montagem |
| `abacatepay.ts` | Cliente server-side da API AbacatePay v2 |
| `acesso-compra.ts` | Emissão, hash, validação e envio de links de acesso |
| `cron-auth.ts` | Validação do `CRON_SECRET` |
| `checkout/` | Abstração do provider de pagamento — ver [Funil de quiz](#funil-de-quiz) |
| `quiz/` | Motor de pontuação, passos, sessão e configs dos quizzes |
| `tracking/` | `track()` do funil, ponte React do Pixel (`meta.ts`), GA4 com carregamento adiado (`ga.ts`), "a página está visível?" (`visibilidade.ts`), captura de atribuição, Conversions API (`capi.ts`) e contrato do Purchase compartilhado por browser e servidor (`purchase.ts`) |
| `supabase.ts` / `-server.ts` / `-admin.ts` | Clientes browser / server / service-role |
| `utils.ts` | `cn()` com os tokens do sistema visual registrados no `tailwind-merge` |
| `validations.ts` | Schemas Zod |
| `empresa.ts` | Razão social, CNPJ, endereço e contato das páginas legais |

---

## Modelo de dados

Fonte de verdade: os arquivos `SUPABASE_*_MIGRATION.md`, `migracao_*.sql` na raiz e
as novas migrações versionadas em `supabase/migrations`.

| Tabela | Campos-chave |
|---|---|
| `profiles` | `id`, `nome`, `criado_em`, `aulas_concluidas` (legado), `excluir_das_metricas`, `data_nascimento`, `profissao`, `profissao_outro` |
| `mapas` | `id`, `user_id`, `titulo`, `criado_em` |
| `areas` | `mapa_id`, `pilar`, `area`, `status`, `observacao` |
| `objetivos` | `texto`, `pilar`, `prazo`, `status`, `data_alvo`, `motivo`, `frequencia_lembrete`, `radar_faz_sentido`, `radar_por_mim`, `ritmo`, `ordem` |
| `rotinas` | `horas_sono/trabalho/basicas/tela`, `dias_trabalho`, `percentual_livre`, `zona` — 1 por usuário |
| `momentos_vida` | `estacao`, `frase`, `duracao`, `data_revisao`, `ativo` — 1 ativo por usuário |
| `progresso_aulas` | `user_id`, `modulo_id`, `concluido_em`, `data_confiavel` |
| `modulos_conteudo` | `modulo_id` (PK, texto), `blocos` (jsonb), `atualizado_em` |
| `habitos` | `nome` (3–48), `icone`, `area`, `meta_semanal` (1–7), `ancora`, `ordem`, `criado_em`, `arquivado_em` |
| `habito_registros` | PK `(habito_id, dia)`, `user_id`, `dia` (date, Brasília), `status` (`feito`/`pulado`) |
| `compras` | provedor/checkout, `external_id`, e-mail, status, `user_id`, método, parcelas, datas do funil e `meta_purchase_enviado_em` |
| `checkout_atribuicao` | `external_id` (PK), `fbp`, `fbc`, `client_ip`, `client_user_agent`, `source_url`, `source` — gravada na criação da cobrança |
| `tokens_acesso_compra` | hash do token, expiração, uso e invalidação |
| `payment_webhook_events` | IDs de evento por provedor para idempotência |

### Invariantes que não podem ser quebrados

**`progresso_aulas.data_confiavel`** — `false` marca linhas migradas do array antigo,
cuja data é estimada (data de cadastro). Métricas de **tempo** filtram `true`; as de
**contagem** usam tudo. Sem isso, quem concluiu 7 módulos apareceria como tendo feito
tudo no mesmo segundo e destruiria as médias de ritmo.

**`profiles.aulas_concluidas`** é legado, não é mais escrito. Só remover depois de
validar o back office em produção.

**Links de compra** — apenas o SHA-256 do token é persistido. Um novo envio invalida
todos os links anteriores ainda ativos; `used_at` impede reutilização depois do cadastro.
`payment_webhook_events (provider, event_id)` impede e-mail duplicado quando o provedor reenvia eventos.

**`compras.meta_purchase_enviado_em IS NULL` significa "a Meta nunca recebeu o Purchase"**,
e não "pendente de envio". O webhook só manda Purchase no processamento que **libera o
acesso**; compra já liberada sai antes. É isso que mantém as duas vendas anteriores ao
Pixel atual (31/10 e 04/11/2026) fora da Meta para sempre — não têm atribuição, e
reenviá-las semanas depois contaria como venda de hoje. Não "complete" essas linhas nem
crie rotina de reenvio para nulos.

**`profiles.excluir_das_metricas`** — contas internas somem do back office e do
contador de membros, mas a plataforma funciona normal para elas. Apagar dados de conta
interna seria o oposto do pretendido.

**`objetivos.ritmo IS NULL` significa "nunca declarou"**, não "está parado". É o que faz
o card mostrar "Definir ritmo" em tom neutro em vez de vermelho. Os objetivos anteriores à
feature ficam nulos de propósito — derivar o ritmo do prazo inventaria uma declaração que a
pessoa nunca fez. Mesmo padrão do Radar de Coerência e de `profiles.data_nascimento`.

**`habito_registros.dia` é o dia de Brasília, calculado no servidor** (`diaDeHoje()` em
`lib/habitos.ts`). Nunca grave a data do cliente nem `now()::date` do banco (UTC): marcar
às 22h cairia no dia seguinte. Desmarcar **apaga a linha**; não existe estado "desfeito".
Hábito nunca é apagado pelo usuário, só arquivado (`arquivado_em`), para o histórico seguir
contando.

**`objetivos.ordem` é por `(user_id, prazo)`**, não global. Reordenar numa aba não mexe nas
outras. `NULL` cai no fim da lista (`nullsFirst: false` na query), nunca no topo.

**`modulo_id` é texto** (`'modulo-3'`), não índice. Índice é posicional: reordenar
módulos corromperia o progresso de todos. `modulos_conteudo.modulo_id` usa o mesmo
texto, sem FK — ver [Conteúdo dos módulos](#conteúdo-dos-módulos-admin-modulos).

O texto protege contra **reordenar**, não contra **renumerar**: se o id passa a
designar outra aula, o progresso continua válido apontando para a coisa errada. Foi o
caso da fusão de outubro/2026 (`supabase/migrations/20261012120000_remapeia_modulos_6_7.sql`),
em que o antigo `modulo-8` virou `modulo-7` — sem o remapeamento, quem concluiu
"O Segredo da Consistência" apareceria como tendo concluído um módulo que saiu da
trilha. Mexer na cauda de `MODULOS` exige migração de `progresso_aulas` **e** de
`modulos_conteudo`.

---

## Pilares e áreas

9 áreas em 3 pilares. **Fonte de verdade: `PILARES` em `types/index.ts`** — nomes,
áreas e perguntas reflexivas. Não duplique aqui; edite lá.

- **Corpo** — Exercícios Físicos, Alimentação, Hobbies
- **Mente** — Rede de Apoio, Trabalho, Finanças
- **Espírito** — Propósito, Experiências, Espiritualidade

Status: 🟢 verde (bem) · 🟡 amarelo (atenção) · 🔴 vermelho (mudança urgente).
Observação **obrigatória** (mínimo 40 caracteres): *"O que está por trás dessa escolha?"*
Ver [Mapa conversacional](#mapa-conversacional).

---

## Diagnóstico do Mapa (`lib/analise.ts`)

Substituiu a versão antiga, que escolhia entre 9 textos fixos pela maioria de cor.
Agora o texto é **composto** a partir das áreas que a pessoa marcou como críticas,
em três camadas:

1. **Seleção** — áreas mais graves (vermelho antes de amarelo), sem trava por pilar.
   Se as três piores forem do mesmo pilar, o texto foca nele: fidelidade ao relato
   vale mais que equilíbrio narrativo.
2. **Projeção temporal** — onde esse padrão chega, e onde chegaram as populações que
   cuidaram dessas áreas. Sempre na **moldura de ganho** (quanto a mais se vive),
   nunca de perda.
3. **Base científica** — por área, de `lib/blue-zones.ts`.

O ganho estimado usa um **número agregado** do estudo Blue Zones, não a soma dos
ganhos por área: os achados vêm de populações e metodologias diferentes e seus
efeitos se sobrepõem.

---

## Mapa conversacional

Feature de **outubro/2026**. O Mapa deixou de ser um questionário de 3 telas (uma por
pilar) e virou um fluxo conversacional: **uma pergunta por tela**, com animação de escrita
e revelação progressiva das opções. As 9 perguntas continuam vindo de `PILARES` —
`lib/onboarding.ts` só as achata na ordem corpo → mente → espírito.

**O Mapa é opcional (dezembro/2026).** Até então um gate no middleware (cookie `mapa_ok`,
`lib/gate-mapa.ts`) barrava contas criadas a partir de 08/10/2026 até o primeiro mapa. Foi
removido: o primeiro acesso cai nas aulas (`/content`) — login, redefinição de senha e
callback de e-mail mandam quem não tem mapa para `/content`, e quem já tem para
`/objetivos`. O Mapa segue disponível (Sidebar, dashboard, e-mails) e o fluxo
`/mapa/novo` tem sempre o link "Voltar para as aulas". Não existe mais cookie `mapa_ok`
(cookies antigos no navegador são inofensivos).

**`/mapa/preparacao` virou redirect.** A tela de preparação foi absorvida pelas falas de
abertura (`falasContexto()`). A rota permanece porque é o destino de links já publicados:
os dois crons de e-mail, a Sidebar, o dashboard, a calculadora e a landing page. Manter
duas telas de "antes de começar" seria repetir a mesma mensagem em dois lugares.

**Observação obrigatória, coluna nullable.** O mínimo de 40 caracteres (`MIN_OBSERVACAO`,
fonte única em `lib/validations.ts`) é validado no cliente *e* em `criarMapa()`, mas
`areas.observacao` segue aceitando nulo no banco: pôr `NOT NULL` invalidaria
retroativamente os mapas anteriores à feature. Mesmo padrão do Radar de Coerência.
Quarenta força uma frase com sujeito e motivo — dez aceitavam `"sei la nao"`, que cumpria
a regra sem dizer nada a quem lesse depois, inclusive a própria pessoa ao comparar mapas.

**A revelação abre com o retrato do próprio mapa, não com o ganho do estudo.** A primeira
tela mostra as 9 áreas **em três colunas, uma por pilar**, e só então liga o resultado ao
dado das Blue Zones. Abrir com o número agregado punha algo abstrato antes de a pessoa ver
o próprio resultado; empilhar as 9 na vertical passava de 1200px, exigia rolagem e matava
a leitura de conjunto, que é o ponto de um mapa.

**O indicador "toque para continuar" fica no fluxo, não em `absolute`.** Sobreposto, ele
colidia com o texto nas telas mais altas e sumia no meio da leitura.

**A tela de projeção foi removida da revelação.** `montarProjecao()` compõe texto a partir
de **contagens** de cor, sem nunca citar as áreas da pessoa — servia para qualquer mapa com
o mesmo placar. As telas por área, que vêm logo depois, dizem o mesmo com nome e base
científica específicos. `diagnostico.projecao` continua existindo e é usado em
`/diagnostico/[id]`; só saiu da sequência rápida.

**A tela do mapa tem saídas explícitas.** "Ver diagnóstico completo" e "Ir para o conteúdo
da Trilha" como botões grandes abaixo do fluxograma: antes a única saída era um link de
12px no header, e não havia rota de volta para a Trilha.

**Pilar e área aparecem em 20px no preenchimento.** Em 11px, ao lado de uma pergunta em
26px, a pessoa não percebia qual área estava avaliando.

**A abertura explica o Mapa antes de pedir qualquer resposta.** Quatro beats em
`falasContexto()`: o que é → em que se baseia (Blue Zones) → para que serve (termômetro do
impacto da Trilha, repetível) → tempo e foco. A pessoa chega sem contexto nenhum; sem
isso, responde 9 perguntas íntimas sem saber para quê. A Blue Zones entra como
credibilidade da metodologia, **nunca** como promessa de anos de vida — o número do ganho
é enquadramento do diagnóstico, não gancho de abertura.

**A tela é um chat, não uma landing.** A hierarquia das falas é só tamanho e peso
(`nivel` e `forte` em `BolhaGuia`). Eyebrow maiúsculo, borda à esquerda e itálico
editorial foram deliberadamente removidos: ornamento quebra a ilusão de conversa.

**As opções só aparecem depois de a pergunta terminar de ser escrita.** O gatilho é a
conclusão da digitação da última fala, não a contagem de falas visíveis — num passo de
fala única a contagem já nasce satisfeita e as opções apareceriam fixas durante a escrita.

**O fluxograma carrega sob demanda.** `MapaFlow` entra por `next/dynamic` dentro de
`RevelacaoMapa`: importado estaticamente, ele puxava `@xyflow/react` e ninguém via o
diagnóstico até o fluxograma inteiro baixar — mesmo sem nunca abrir aquela aba. O First
Load de `/mapa/[id]` caiu de 210 kB para 143 kB.

**Rascunho em `sessionStorage`, não `localStorage`.** Nove respostas são trabalho demais
para se perder num F5. Mas um rascunho de semanas atrás reaparecendo quando a pessoa vai
**refazer** o mapa seria pior que perder: ela acharia que já respondeu. A retomada é
sempre oferecida, nunca aplicada em silêncio.

A chave **inclui o `user_id`** (`mapa-conversa-rascunho:<id>`): `sessionStorage` é por
origem, não por conta, então sem isso trocar de usuário na mesma aba herdaria as respostas
do anterior — e `logout()` não tem como limpá-lo, porque é server action e o storage é do
browser.

**A barra de progresso mede a posição no fluxo, não as respostas preenchidas.** Contar
respostas completas fazia a barra nascer cheia (e travar em "último passo") quando um
rascunho era restaurado, além de não recuar ao voltar uma pergunta. A contagem de respostas
continua existindo, como guarda contra envio incompleto.

**Tempo é expectativa, não cronômetro.** `estimarTempoRestante()` mostra "~4 min", nunca
contagem regressiva ao vivo: cronômetro correndo induz resposta rápida, o oposto da
reflexão que o Mapa pede. O total anunciado na abertura deriva da mesma constante, então
os dois números não podem divergir.

**Perfil (nascimento + profissão) é gravado ao sair da sua tela**, não junto com o mapa —
abandono no meio das 9 perguntas não deve perder o dado de mentoria. Vai pelo **cliente
admin**, como todo write em `profiles`: um UPDATE sem policy de RLS correspondente
retornaria sucesso com zero linhas, falhando em silêncio; a action confere a linha afetada.

**`profiles.data_nascimento IS NULL` significa "nunca respondeu"**, não "não quis". É o
que faz a tela de perfil aparecer. As 13 contas anteriores à feature ficam nulas de
propósito — preenchê-las com estimativa criaria segmentação falsa de mentoria.

**Acessibilidade:** a animação de escrita respeita `prefers-reduced-motion` (texto
completo no primeiro frame) e é interrompível com um clique. O span animado é
`aria-hidden`; o texto completo vai num nó `sr-only`, para o leitor de tela anunciar a
frase uma vez em vez de letra por letra. As 3 opções são um `radiogroup` navegável por
setas, e o status nunca é comunicado só por cor.

---

## Monitor de Hábitos

Feature de **novembro/2026**: tela Hoje (`/habitos`), criação e edição, progresso,
menu inferior no celular e app instalável. Protótipo aprovado:
grade de círculos, segurar para marcar, celebração forte. **Adesão baixa nas primeiras
semanas é esperada**, não gargalo; o `/admin` mostra a data do primeiro hábito criado.

**Recompensa sem punição.** A celebração ao marcar é deliberadamente forte; falhar não
tem consequência visual nenhuma. Nada zera: não há streak. O número de destaque do
progresso é o de **repetições totais**, que só cresce. Streak que zera é o motivo mais
citado de abandono de apps de hábito.

**Meta semanal, não dias fixos.** "3x por semana, em qualquer dia": dia livre não é falha.

**Constância = feitos ÷ esperado nos últimos 30 dias** (`constancia()` em
`lib/habitos.ts`). Por hábito, o esperado é `meta_semanal ÷ 7` por dia de vida na janela;
o geral soma os placares, então cada hábito pesa pela própria meta. Decisões:
- **Janela de 30 dias corridos, não semanas fechadas.** Antes eram as 4 semanas completas
  antes da atual, e uma semana boa só aparecia no número na segunda seguinte — tirava o
  retorno justo de quem estava indo bem. Agora cada marcação move o ponteiro.
- **Hoje só entra se ajudar.** Se o hábito foi marcado hoje, a janela termina hoje; senão,
  ontem. Sempre contar hoje faria o número cair toda manhã, antes de a pessoa marcar.
- **O excedente compensa dentro da janela, limitado a 100% por hábito.** Sem semanas, não
  há `min(feitos, meta)` semanal: 5x numa semana e 1x na outra, com meta 3x, fecham o
  esperado. Reverte a regra antiga de que a semana forte não cobria a fraca.
- **Hábito com menos de 7 dias de vida na janela não tem constância** (`MIN_DIAS_CONSTANCIA`):
  um check a mais ou a menos oscilaria entre 0% e 100%. Sem nenhum hábito elegível, `null`
  ("começou agora"), nunca 0%; a tela cai para a constância dos últimos 7 dias.
- **O número oscila sozinho** quando um dia antigo sai da janela. É inerente a janela móvel.
- A comparação (`anterior`/`variacao`) usa os 30 dias imediatamente antes. A tela precisa
  ler 60 dias de registros: `inicioDoRecorteConstancia()`.
- **O cartão explica a conta num diálogo aberto por toque**, não num tooltip: o app é
  mobile-first e tooltip depende de hover (e é ruim para leitor de tela).

**O calendário conta, em cada dia, só os hábitos que existiam nele.** Criar um hábito
hoje não pode apagar os "dias completos" do passado.

**Teto de 5 hábitos ativos** (`LIMITE_HABITOS_ATIVOS`), checado na action. Diferente dos
Objetivos, que perderam o teto: hábito tem custo diário, objetivo não.

**A action recebe o estado desejado** (`definirHabitoHoje(id, feito)`), não um "alternar":
a tela marca de forma otimista, e dois toques rápidos com "alternar" podem chegar fora
de ordem e inverter o resultado.
Além disso, `HabitosHoje` enfileira as gravações **por hábito**: cada chamada espera a
anterior do mesmo hábito. Se a gravação falhar, a tela desfaz a marcação só se ainda
mostrar o estado que falhou.

**Toda action de hábito chama `revalidatePath`** depois de gravar (`/habitos` como layout e
`/content`, que já mostrou uma faixa de hábitos). Sem isso, o Router Cache do Next 14 guarda por ~30s a tela baixada
antes da marcação: a pessoa marca, vai para a Trilha, volta pelo menu e vê o hábito
desmarcado, embora o banco tenha o registro. Foram as primeiras actions do projeto a
revalidar; outra tela otimista que mostre o mesmo sintoma (Objetivos, por exemplo) pede o
mesmo remédio. `app/actions/habitos.test.ts` trava isso.

**Segurar ~0,5s para marcar** (`TEMPO_SEGURAR_MS` em `CirculoHabito`), não tocar. O
círculo é grande e fica onde o polegar rola a tela: toque simples marcaria sem querer.
E a espera, com o círculo enchendo de verde, faz parte da recompensa. Toque curto mostra
"segure o círculo para marcar"; teclado (Enter/Espaço) marca direto, porque teclado não
tem "segurar". A duração também está na classe `duration-[550ms]` do preenchimento.

**Som ligado por padrão**, preferência no `localStorage` (`habitos-som`), não no banco: é
conforto do aparelho. Vibração só existe no Android (o iPhone não implementa
`navigator.vibrate`). Animações têm `motion-reduce:animate-none`.

**O nome abaixo do círculo é o link de edição; o círculo só marca.** Dar dois papéis ao
mesmo alvo (toque curto edita, segurar marca) faria quem tenta marcar com um toque cair
no formulário. O toque curto no círculo ensina o gesto.

**A bolinha da área no formulário é a cor do último Mapa** (`app/habitos/ultimo-mapa.ts`),
sem o nome do status escrito: só a cor, com o status no `aria-label`. Quem ainda não fez o Mapa
pode não ter cor; aí os chips aparecem sem bolinha.

**As repetições do progresso são contadas desde sempre**, numa consulta de contagem à
parte; o resto da tela lê só as últimas 8 semanas. É o número que "só cresce": recortá-lo
faria ele cair com o tempo.

**Queda na constância aparece em tom neutro, nunca vermelho** ("−5 pontos sobre os 30
dias anteriores"). Vermelho ali seria a punição que a feature evita; a informação continua lá.

**Além da meta (dezembro/2026).** Marcar depois de bater a meta semanal sempre foi
possível (um registro por dia, nada bloqueia), mas era invisível: o anel para na meta e o
rótulo ficava em "semana cumprida". Agora o excedente vira recompensa própria: selo "+N"
com foguete no círculo, comemoração `alem` (som e vibração próprios, foguete decolando) e
o aviso "+1 além da meta! Você é incrível, ninguém vence a pessoa consistente." No
progresso, o foguete marca os dias além da meta no calendário e na janela do dia.
- **O excedente conta na constância só até completar o esperado dos 30 dias** (teto de 100%
  por hábito); o foguete é prêmio à parte.
- **Quais dias são "além" segue a ordem do calendário, não a da marcação**
  (`chavesAlemDaMeta()` em `lib/habitos.ts`): marcar um dia antigo depois não muda quais
  dias da semana ganham o foguete.
- **Continua um registro por dia.** "5x na semana" é 5 dias; duas vezes no mesmo dia
  exigiria mudar a PK de `habito_registros` e a regra de contagem.
- Meta 7x nunca tem foguete: não existe dia além do sétimo.
- "Dia completo" tem prioridade sobre o aviso do foguete quando os dois coincidem.

### Navegação no celular (novembro/2026)

No celular, a plataforma tem **menu inferior** (`NavInferior`: Hábitos · Progresso ·
Trilha · Objetivos · Mapa), e o **≡ e o avatar do Header abrem o menu "Mais"**
(`MenuConta`: Momento de Vida, Rotina, novo mapa, som dos hábitos, sair). O drawer da
Sidebar saiu do celular; no computador a Sidebar segue igual. O ≡ voltou porque só o
avatar como gatilho escondia Momento de Vida e Rotina de quem conhecia a gaveta antiga.
O menu "Mais" não repete as abas: dois menus completos disputariam o mesmo papel. É o primeiro passo do
app instalável: a mesma navegação serve ao PWA da plataforma inteira.

- **O menu inferior está no fluxo do layout, não em `fixed`** — é o último filho do
  flex-col de `AuthLayout`. Fixo, ele cobriria o fim de toda página e cada tela teria de
  reservar padding. Avisos (`fixed`) sobem para `bottom-24` no celular para não cair nele.
- **`h-dvh`, não `h-screen`**, no `AuthLayout`: no iPhone `100vh` inclui a barra do
  Safari e o menu nasceria escondido atrás dela.
- **`viewport-fit=cover` é global** (`app/layout.tsx`): sem ele o iOS reporta safe area
  zero. Header e menu inferior compensam com `env(safe-area-inset-*)`.
- **`/rotina` e `/mapa/*` não usam `AuthLayout` e ficam sem menu**: o Mapa é um fluxo
  focado, e a Calculadora tem fundo e volta próprios.
- **Toda rota com `AuthLayout` precisa de `loading.tsx` dentro de `CascaCarregando`.** O
  `AuthLayout` é montado por cada página, não por um layout de rota, então um `loading.tsx`
  solto mostra o esqueleto sem Header nem menu, e a moldura pisca a cada troca de tela. Sem
  `loading.tsx` é pior: o toque deixa a tela antiga parada até o servidor responder, e o
  Next não tem o que pré-carregar de uma rota dinâmica. Foi o caso de `/habitos/*` até
  novembro/2026: tocar em Hábitos ou Progresso parecia não funcionar.
- **A aba acende no toque** (`pendente` em `NavInferior`), antes da tela chegar, e pulsa
  até o `pathname` mudar. As abas, os itens do menu "Mais" e os cards-link têm estado
  `active:`: no iPhone não existe hover, e sem ele o toque não dava retorno nenhum.

### App instalável (PWA)

Desde **novembro/2026** a plataforma é instalável no celular como **"Trilha"**
(`app/manifest.ts`). Decisões:

- **O app é a plataforma inteira, não só os hábitos.** O menu inferior leva à Trilha, aos
  Objetivos e ao Mapa; num app com escopo só de `/habitos`, esses toques sairiam do app e
  abririam o navegador. `scope: '/'`.
- **Instalado, abre em `/habitos`** (`start_url`): o gesto diário a um toque. Pelo
  navegador, o login continua levando a `/content`. Quem abre o app deslogado passa pelo
  login e cai em `/content` — aceito, acontece uma vez.
- **O service worker (`public/sw.js`) não guarda nada em cache além de `offline.html`.**
  As telas são autenticadas e por pessoa; servir versão guardada mostraria os hábitos de
  ontem como se fossem de hoje. Ele só intercepta navegações, e só para cair na página
  offline quando a rede falha. Trocar `offline.html` exige subir a versão do `CACHE`.
- **`offline.html` é HTML puro com o símbolo embutido em SVG**: sem rede, nem a imagem do
  ícone carregaria.
- **Registro só em produção e só nas telas autenticadas** (`RegistroServiceWorker` dentro
  do `AuthLayout`): no `next dev` atrapalharia o recarregamento, e a LP e o quiz não
  precisam dele para nada.
- **Dois caminhos para instalar, só no celular:** o convite no topo de `/habitos`
  (`ConviteInstalar`, "Agora não" esconde por 14 dias) e o item fixo **"Instalar o app"** no
  menu "Mais" (`MenuConta`), para quem dispensou o convite ou nunca passou por `/habitos`.
  Quem já abriu pelo app instalado não vê nenhum dos dois. Os dois usam `useInstalacaoApp`.
- **O diálogo nativo do Chrome não é garantido.** O `beforeinstallprompt` sai uma vez por
  carregamento de página, quando o Chrome decide — às vezes não na primeira visita. Por isso
  o evento é capturado no `AuthLayout` (via `RegistroServiceWorker`) e guardado no módulo do
  hook, e o Android **sem** o evento mostra o passo a passo "menu ⋮ → Instalar app" em vez
  de esconder o convite. O Safari do iPhone nunca tem diálogo: lá é sempre o passo a passo
  pelo Compartilhar (`PassosInstalacao`).
- **`icons.apple` declarado à mão em `app/layout.tsx`.** Com `icons` definido no metadata, o
  Next deixa de gerar o link do `app/apple-icon.png`: em produção o HTML saiu sem
  `apple-touch-icon` e o iPhone usaria uma captura da página como ícone.
- **Ícones gerados do símbolo da marca** (verde sobre off-white): `public/icons/` (192, 512
  e o *maskable*, com o símbolo menor para caber na zona segura) e `app/apple-icon.png`.
- Sem notificações nesta leva. Lembrete por push fica para depois; no iPhone ele só
  funciona com o app instalado.

## Momento de Vida

Camada de intenção acima dos objetivos: a pessoa declara que fase está vivendo, e
isso guia o resto. Cinco estações — semear, construir, consolidar, recuperar,
transição — com duração de 3/6/12 meses e data de revisão.

**Fonte de verdade: `ESTACOES` e `DURACOES` em `types/index.ts`.**

Feature de **meados de agosto/2026**. Baixa adesão é esperado — não trate como
gargalo de funil, sobretudo na Turma 1, que não a tinha.

---

## Objetivos e Radar de Coerência

Objetivo tem pilar, prazo (curto/médio/longo), status e lembrete opcional.

**Não há limite de objetivos por prazo.** Existiu um teto de 3, que bloqueava a criação e
pintava o contador de vermelho. A contagem continua visível — informa sem impedir.

O **Radar de Coerência** são duas perguntas obrigatórias na criação/edição:

- `radar_faz_sentido` — "faz sentido com o meu momento de vida?"
- `radar_por_mim` — "estou fazendo por mim ou para outras pessoas?"

Qualquer `false` exibe um selo de alerta no card — sinaliza objetivo possivelmente
nascido de comparação, **sem impedir** o uso. Nullable no banco para não quebrar
objetivos anteriores à feature; obrigatório na action.

### Refatoração de outubro/2026 — ritmo, ordem e hierarquia

A tela era sobre o Momento de Vida: o card dele ocupava ~170px e tinha a frase em 18px,
contra 15px do texto do objetivo. O componente tinha sido desenhado para "reinar
visualmente" e conseguiu — a funcionalidade principal virou coadjuvante. Virou faixa de
~90px, que mantém o fundo na cor da estação mas perde o eyebrow, o rodapé de revisão e a
sombra alta. **A revisão só aparece quando está vencida:** "revisar em 48 dias" era ruído
no topo de toda visita; "passou da hora de revisar" é a única variante que pede ação.

**O ritmo é declarado, não calculado.** `ritmo` (verde avançando / amarelo travado /
vermelho parado, `RITMOS` em `types/index.ts`) é escolhido pela pessoa no card. Derivar do
prazo era a alternativa mais barata e foi descartada: prazo folgado não significa que o
objetivo está andando, e prazo apertado não significa que travou — o dado derivado mediria
o calendário, não a realidade. O custo aceito é um toque a mais por objetivo.

**O atraso pinta a data, não o semáforo.** São dois sinais que querem dizer coisas
diferentes: a bolinha é a percepção declarada, a data é o fato do calendário. Deixar o
atraso sobrescrever a bolinha apagaria a declaração da pessoa — ela marca "avançando" e o
card insiste em vermelho. O chip "Prazo passou" foi removido porque a informação migrou
para a própria data, e a linha de chips já acumulava até quatro elementos.

**O atraso agora vale para `pausado` também.** Antes só era calculado para `status ===
'ativo'`, então pausar um objetivo vencido fazia o aviso desaparecer — exatamente o caso
em que ele importa mais.

**Concluídos afundam para o fim da aba**, atrás de um separador, e saem da reordenação: a
ordem manual é sobre o que ainda exige ação. Ficam visíveis (riscados, opacidade reduzida)
em vez de escondidos atrás de um toggle — esconder a conquista tira o retorno de marcar o
checkbox.

**A reordenação é por aba, com `Reorder` do `motion`** (já instalado; nenhuma dep nova) e
**handle dedicado** em vez do card inteiro arrastável: o card tem 4 alvos de toque e, no
mobile, arrastar para rolar a página moveria o objetivo sem intenção. O handle move o item
com ↑/↓ quando focado — DnD só com ponteiro exclui quem navega por teclado.

A gravação tem **debounce de 600ms**, e três detalhes não óbvios: a aba é capturada no
momento do arrasto (não na hora de gravar, senão trocar de aba grava os ids sob o prazo
errado); o rollback guarda o estado de antes do **primeiro** arrasto da rajada; e trocar de
aba ou desmontar a tela **dispara a gravação pendente** em vez de só limpar o timer.

**A lista arrastável entra por `next/dynamic`.** `Reorder` puxa o motor de animação do
`motion` inteiro: importado estaticamente, o First Load de `/objetivos` ia de 121 kB para
180 kB numa rota que antes não usava `motion`. Mesmo motivo e mesmo padrão do `MapaFlow`
em `RevelacaoMapa`. Com o dynamic, ficou em 134 kB.

**O modal virou `components/ui/dialog.tsx`** (shadcn sobre `@radix-ui/react-dialog`, que
estava instalado e nunca tinha sido importado). Era um overlay manual de 440px em `style`
inline, sem Esc, focus trap, scroll lock nem ARIA. A largura passou a 560px na escala
Tailwind — número mágico inline é o que faz o próximo modal reinventar a medida.

Também nasceu `components/ui/indicador-status.tsx`, porque o semáforo verde/amarelo/vermelho
estava reimplementado em **seis** lugares com hex divergentes (e o `COR_STATUS` de
`types/index.ts` é código morto). Os seis usos antigos **não** foram migrados — não era o
pedido; o componente está pronto para quem encostar neles.

---

## Calculadora de Rotina

A pessoa informa horas de sono, trabalho, necessidades básicas e tela; o cálculo
devolve percentual livre e classifica em duas zonas.

A **Zona** compara a ocupação real em horas contra uma *baseline de referência* — não
contra um percentual fixo. Assim ela reflete "acima ou abaixo do padrão esperado", e
não apenas "sobrou pouco tempo porque dormiu mais".

- **Zona de Privilégio** — mais margem que a média
- **Zona de Sacrifício** — no limite; objetivo novo exige remover algo antes

Config visual em `getZonaConfig()`. Uma rotina por usuário (`unique(user_id)`).

---

## Conteúdo dos módulos (`/admin/modulos`)

Substitui o link externo que cada aula tinha para o Notion: o texto agora é nativo,
em blocos estruturados (`lib/conteudo-modulos.ts`, tipo `Bloco`), editado em
`/admin/modulos/[id]` e lido em `/content/modulo/[id]` via `ConteudoModulo`.

**Só o texto migrou para o banco — título, duração e `videoId` continuam em
`lib/modulos.ts`.** `MODULOS` é importado de forma síncrona em vários lugares,
inclusive `lib/metricas.ts` (cálculo de duração, funil, drop-off por módulo) fora de
um Server Component. Migrar esses campos também obrigaria tornar essa leitura
assíncrona e reescrever o back office. `modulos_conteudo.modulo_id` referencia o
mesmo texto (`'modulo-3''`) só por convenção, sem FK.

Upload de imagem vai para o bucket público `modulos-imagens` no Supabase Storage, via
`app/actions/admin-conteudo.ts` (service role — só a leitura do conteúdo tem policy de
RLS para usuário comum; escrita e upload passam pelo cliente admin).

**Módulos não têm mais estado "indisponível".** Antes um módulo sem link do Notion
ficava bloqueado na trilha; migrar o texto é um processo manual e gradual, então todo
módulo com `videoId` já é navegável mesmo com `blocos` vazio.

**O bloco `embed` tem allowlist de domínio** (`HOSTS_EMBED` e
`normalizarUrlEmbed()` em `lib/conteudo-modulos.ts`), hoje só Excalidraw. O bloco monta
um `iframe`, então URL livre seria código de terceiro rodando dentro da aula. A
checagem roda em três lugares de propósito: no editor (feedback), na action (um bloco
montado fora da UI não passa pelo editor) e na leitura (um bloco salvo antes da
allowlist não deve virar iframe). O campo aceita o `<iframe>` inteiro colado e extrai o
`src` — pedir que o admin garimpe a URL no HTML era atrito sem ganho.

O embed estoura a coluna de leitura de 640px até ~900px no desktop: um quadro do
Excalidraw em largura de texto fica pequeno demais para ser usado.

O bloco continua disponível no editor, mas **nenhuma aula o usa hoje**: os dois quadros
do Excalidraw ficam na seção de materiais — ver
[Materiais & Frameworks](#materiais--frameworks). `normalizarUrlEmbed()` é compartilhada
pelos dois caminhos, então a allowlist vale para ambos.

---

## Materiais & Frameworks

Compilado de material de apoio em `/content`, abaixo das aulas. Catálogo estático em
`lib/materiais.ts`; cada entrada abre em `/content/material/[id]` com o quadro do
Excalidraw embutido, validado pela allowlist de `lib/conteudo-modulos.ts`.

**Substituiu a seção de lives em outubro/2026.** Eram 3 gravações com links de Canva e
um podcast no Drive (`lib/lives.ts`, `components/LiveAula.tsx`, `/content/live/[id]` —
tudo recuperável no git). A seção já funcionava como compilado de apoio, não como
trilha: virar materiais foi nomear o que ela era.

**Não mostra duração nem contagem de itens.** A seção de aulas mostra
`{N} aulas • {duração total}` porque lá isso é o progresso da trilha; aqui seria
ruído — ninguém "assiste 1h02" de um framework. A assimetria com a seção de aulas é
deliberada: não "corrija" devolvendo os números.

**Materiais não têm tabela no banco**, ao contrário do texto das aulas
(`modulos_conteudo`). São duas URLs em catálogo estático, como `MODULOS` sempre foi;
criar tabela, RLS e tela de admin para isso seria desproporcional. O custo é real:
editar material exige commit e deploy. Se o volume crescer, o padrão de
`modulos_conteudo` é o caminho.

**Materiais não entram em métricas nem em progresso** — as lives também nunca
entraram. Não há `progresso_aulas`, funil, nem soma de duração: `MODULOS` segue sendo a
fonte única da contagem da trilha.

---

## Funil de quiz

Feature de **outubro/2026**, construída como **teste de hipótese**: anúncio →
`/quiz/[slug]` → diagnóstico → VSL vertical → checkout. É um caminho de venda
paralelo à LP `/trilha`, não um substituto — os dois apontam para o mesmo checkout.

O quiz **não captura contato**: nada de e-mail ou WhatsApp, nada gravado em banco.
As respostas vivem em `sessionStorage` e morrem com a aba. O que sobrevive é o que
vira metadado da cobrança de quem compra.

Regras, perguntas e textos são **fonte de verdade dos docs** em `docs/`
(`REGRAS DE PONTUAÇÃO DO QUIZ.md` e `[Lucas Soares] Quiz.md`). Os docs são
explícitos: não alterar a redação sem aprovação.

### Como criar um novo quiz

1. Copie `lib/quiz/configs/quiz-1.ts` para `quiz-2.ts` e mude o `slug`.
2. Edite perguntas, pesos, textos de resultado e a config da VSL.
3. Registre em `QUIZZES` de `lib/quiz/registro.ts`.
4. `npm test` — os testes de integridade conferem a config.

Pronto: `/quiz/quiz-2` existe. **Nenhuma tela nova, nenhuma rota nova.** Um
componente renderiza qualquer `ConfigQuiz`; se criar um quiz exigir escrever
componente, a config é que está com campo faltando.

Ao mudar perguntas, pesos ou a **sequência de telas** de um quiz **já no ar**,
incremente `versao`: ela invalida os rascunhos em `sessionStorage`, que de outro modo
pontuariam respostas antigas com a matriz nova — ou, com uma tela a mais ou a menos,
reabririam na tela errada, porque o índice salvo é posicional.

### Decisões que o código não explica

**Os limiares da classificação vivem na config, não no motor.** Mínimo de 4 pontos,
vantagem de 2 e ordem de desempate são "hipóteses operacionais" segundo os docs, a
recalibrar com respostas reais. No motor, recalibrar o quiz-1 mudaria o quiz-2 junto.

**O desempate dispara por vantagem insuficiente, não por empate exato.** O Exemplo 5
dos docs (A=5, B=2, C=4) espera desempate embora A e C não estejam empatadas. Ler
"empatadas" como igualdade estrita jogaria aquele caso em Análise Geral, contra o
resultado que o próprio doc declara esperado.

**A pergunta 2 não pontua em alternativa nenhuma.** Não é peso esquecido: ela
identifica o desejo principal para segmentação, e os docs proíbem usá-la como critério.
Há teste cobrindo isso, porque é o tipo de "correção" que alguém faria de boa fé.

**Q6-C soma B+2, não C+2.** Fala de rotina e imprevisto, mas a matriz a classifica
como falha de sustentação — e o Exemplo 3 só fecha assim.

**A rota é `noindex`.** O tráfego é pago e a página só faz sentido com a origem do
anúncio; indexada, competiria com a LP na busca.

**Layout sem Header, Sidebar nem rodapé.** Quem chega de anúncio tem uma tarefa.
Qualquer navegação visível aqui é uma saída do funil.

**`/quiz/*` fica fora do `matcher` do middleware.** É rota pública e sem sessão: passar
pelo middleware custaria uma consulta de auth por visita de tráfego frio, para nada.

**Estado em `useReducer`, não dois `useState`.** Índice e respostas mudam juntos ao
avançar; separados, a gravação do rascunho poderia rodar entre as duas atualizações e
persistir um par inconsistente.

**A barra mede a posição no fluxo, não as respostas preenchidas** — mesma lição do
Mapa conversacional: restaurar rascunho faria a barra nascer cheia, e voltar não a faria
recuar. O denominador conta só as perguntas; as telas de copy não são etapas que a
pessoa cumpre.

**O botão da última pergunta gruda no rodapé no mobile.** É a única pergunta sem
auto-advance, e a mais longa (contexto + 4 linhas de enunciado + opções de 2 linhas):
só apertar espaçamento não a fazia caber em ~630px, menos ainda no navegador do
WhatsApp. Encurtar a copy das opções não era opção — a redação é dos docs.

**Rascunho em `sessionStorage`, limpo ao chegar no resultado.** Perder seis respostas
num F5 é ruim, mas um rascunho antigo reaparecendo para quem volta pelo anúncio seria
pior: a pessoa veria um resultado que não respondeu agora. Restaurar um rascunho conta
como já ter começado: o `quiz_start` daquela pessoa já saiu, e não sai de novo.

### Entrada sem abertura (novembro/2026, branch `feat/quiz-sem-intro`)

A primeira campanha rodou 21h: 83 `quiz_view`, 8 `quiz_start`, 6 `quiz_complete`. Quem
começava terminava; a perda estava na entrada, e era pior no Android (3% de início,
contra 24% no iPhone). Daí três mudanças, e uma hipótese descartada.

**Naquele momento a tela de abertura saiu: quem chegava caía na pergunta 1.** O anúncio
já promete as 6 perguntas; a abertura repetia a promessa e pedia um toque sem entregar
nada — e num Android de 360×600 o botão dela ficava a 23px da borda de baixo. A copy da
TELA 01 saiu da config, e `quiz-1` foi para a `versao` 2.

**A abertura voltou na revisão de copy v2 (novembro/2026), sem reverter o resto.** Na
prática a remoção não tinha mexido nas taxas da campanha, e a TELA 01 passou a carregar a
frase mais forte do quiz ("você termina o dia cansado…") como headline. Ela volta **sem o
mascote** — a imagem `priority` (`cerebro-540.png`) era o peso que derrubava a entrada no
Android, então a abertura é agora puramente tipográfica (`TelaTexto` variante `abertura`,
`config.abertura` opcional). Medição de carregamento: o First Load JS de `/quiz/[slug]`
ficou em **102 kB antes e depois** (sem imagem nova, GA segue adiado) — o custo é um toque
a mais, não bytes. `quiz-1` foi para a `versao` 3 (o índice posicional do rascunho
deslocou de novo).

**O `quiz_start` continua saindo na primeira resposta**, imediatamente antes do
`quiz_answer` da etapa 1 — nunca no toque de "Começar meu diagnóstico". Com a abertura de
volta isso deixou de ser automático: `avancar` em `QuizConversa` só dispara o `quiz_start`
(e baixa o `gtag.js`) quando `passo.tipo === 'pergunta'`, então avançar a abertura não
conta como início. "Começar o quiz" é responder, não abrir a landing. **A taxa de início
antes e depois dessas mudanças não é comparável** (o denominador também mudou, abaixo):
compare começos por real gasto.

**`quiz_view` só com a página visível** (`lib/tracking/visibilidade.ts`). Carga em
segundo plano — aba de trás, pré-renderização, pré-carregamento do navegador de um app —
executa o JavaScript sem ninguém ver a tela. No diagnóstico o Pixel contou 58
`quiz_view` no Android contra 23 visualizações da página de destino no Gerenciador; não
foi possível confirmar que a Meta pré-carrega a página, mas esse filtro tira a dúvida
do denominador. O `PageView` do Pixel continua na carga: o Pixel não foi tocado.

**O GA4 foi adiado até a primeira resposta, e voltou à entrada em nov/2026**
(`lib/tracking/ga.ts`). Eram 177 kB de `gtag.js` numa tela cujo único trabalho é um toque, e
quem saía na abertura nunca aparecia no GA4. Com o `quiz_accept` (abaixo), `QuizConversa` chama
`carregarGa()` já na entrada: custo aceito de ~177 kB a mais na primeira tela, em troca do funil
completo no GA4. `carregarGa()` é idempotente. O Pixel ficou na entrada de propósito.

**O preload da VTurb não estava na entrada** e ficou onde estava, na tela do
diagnóstico. A hipótese de que ele pesava na primeira tela era falsa: a entrada baixava 0
byte da VTurb. Movê-lo para "depois da primeira resposta" o faria carregar *mais cedo*.

Resultado no build local, 4G lento (1,6 Mbps, 150ms) e CPU 4x: entrada de **749 kB para
508 kB**, primeiro botão respondendo em **1,19s em vez de 1,64s** — e esse botão agora já
é a resposta da pergunta 1, não um "Começar".

### Tela baixa (`celular-baixo`)

Os navegadores do Instagram e do Facebook comem altura com as barras deles: um Android
de 360×640 chega a ~600px visíveis. Sem Android real para testar, o fluxo é coberto
**pelo extremo**: a varredura roda em 360×480, 560, 600 e 640 com user agent do
Instagram Android, e em cada tela o essencial precisa estar visível sem rolar e sem
nada por cima — a pergunta e as 4 opções, o botão da ponte, o botão do diagnóstico, o
vídeo com os controles e a barra de compra. 480px é mais baixo que qualquer navegador de
app real. A primeira varredura achou quatro telas que dependiam de tela alta:

- **Perguntas 2 a 5:** a última opção ficava até ~80px abaixo da dobra. Com
  auto-advance, opção fora da tela é opção que a pessoa nem considera.
- **Ponte:** o botão ficava em ~830px — fora da dobra até em celular de 800px.
- **Diagnóstico:** o botão "Assistir à minha análise" ficava em ~1200px, em qualquer
  celular — e era o trecho que mais perdia gente (6 terminaram o quiz, 2 deram play).
- **VSL:** o 9:16 em largura total tem 640px de altura em 360px de largura; a legenda e
  os controles da VTurb ficavam fora da tela.

Consertos: o breakpoint **`celular-baixo`** (`tailwind.config.ts`, largura < 640px **e**
altura ≤ 700px — notebook baixo tem largura de sobra e fica de fora) encolhe espaçamento
e tipografia das perguntas, da ponte e da chamada da VSL; **`celular-minimo`** (altura ≤
540px) encolhe mais um degrau, para as perguntas com caixa de contexto caberem em 480px.
Os botões da ponte e do diagnóstico **grudam no rodapé** no celular, como o da pergunta
6 — a pessoa continua rolando e lendo tudo, o botão só fica sempre alcançável. O degradê
acima da barra da pergunta 6 tem a mesma altura da margem entre a opção d e o botão:
maior que ela, cobria a base da opção (a checagem de oclusão precisa contar o degradê,
que é `pointer-events-none` e passa despercebido pelo `elementFromPoint`).

**Altura em `dvh`, nunca `vh`/`min-h-screen`.** O `vh` do navegador de app conta a tela
inteira e ignora as barras do app: o layout acha que tem mais altura do que tem. O player tem a **largura limitada pela altura visível**
(`LARGURA_VSL` em `VslPlayer.tsx`, em `dvh`), descontando a chamada acima dele — mexeu
na chamada, confira o desconto. **Limite conhecido:** depois dos 282s, a barra do botão de compra cobre os ~48px de baixo
do vídeo — onde ficam o progresso e o pause da VTurb — em qualquer altura. É o
comportamento anterior, mantido de propósito: reservar o espaço desde o início encolheria
o vídeo pelos 4:42 inteiros, e encolhê-lo só na oferta faz o vídeo pular de tamanho no
momento da venda (em 480px ele cairia para ~164px de largura). Quem precisar pausar rola
um pouco: o container ganha `pb-40` com a barra.

### Visual do quiz = sistema da LP `/trilha` (novembro/2026)

Quem chega do anúncio vê o quiz, a VSL e a LP como uma página só. Desde novembro/2026
o sistema da LP é o da plataforma inteira — ver [Sistema visual](#sistema-visual--o-da-lp-trilha).

- **Abertura e ponte em verde escuro**, como o hero e a virada da LP; perguntas,
  processando e resultado no off-white. `QuizConversa` troca o fundo por passo. (A
  abertura voltou na copy v2, como hero tipográfico **sem o mascote** — ver [Entrada sem
  abertura](#entrada-sem-abertura-novembro2026-branch-featquiz-sem-intro).)
- **`*trecho*` na config é o `<em>` da LP** (Satoshi 700, `--verde` no escuro). É só
  marcação: a redação dos docs não muda, e `TextoQuiz` a remove.
- **Botão é `BotaoQuiz`** (pílula `--verde`, texto branco). Branco sobre verde é
  direcionamento de marca, o mesmo da LP: não troque por preto.

### Checkout agnóstico de provider

`startCheckout()` em `lib/checkout/` resolve o provider por `CHECKOUT_PROVIDER` e
devolve a URL de pagamento. **O quiz nunca importa o cliente AbacatePay:** chama
`/api/abacatepay/checkout` por `fetch` e recebe a URL. Os dois `<form>` da LP usam a
mesma rota e recebem um redirect `303`.

A leitura do corpo é retrocompatível: a LP posta form sem corpo e recebe `303`, o quiz
manda JSON e recebe a URL. Corpo inválido cai no caminho da LP em vez de falhar — nada
no tracking justifica impedir alguém de comprar.

O adapter ativo é `lib/checkout/abacatepay-provider.ts`: cria checkout com PIX por padrão.
Cartão em até 12 parcelas é incluído somente com `ABACATEPAY_CARD_ENABLED=true`, depois
que a modalidade estiver liberada para a loja. O adapter envia origem, perfil, UTM,
`fbp` e `fbc` em metadata. O webhook v2
valida secret e HMAC, deduplica por `(provider, event_id)`, registra a compra e envia o
convite. O `externalId` aparece também em `checkout_ref` na URL de sucesso para o Pixel e
a CAPI derivarem o mesmo `event_id` sem depender de identificadores internos do provedor.

**O tempo do checkout é medido no servidor** (novembro/2026). Cada chamada a
`/api/abacatepay/checkout` loga uma linha `[abacatepay-checkout-tempo]` (JSON) nos logs da
Vercel e devolve o header `Server-Timing`, com `leitura`, `provedor` (a criação na
AbacatePay), `atribuicao` (o insert no Supabase) e `total`, em ms, mais `fria` (primeira
invocação da instância = cold start). Se `provedor` domina, o gargalo é a AbacatePay; se
`total` é muito maior que a soma e `fria` é `true`, é cold start. No navegador o mesmo número
aparece na aba Rede (Timing). Não há dado pessoal nem segredo nessa linha.

### Tracking

`track()` em `lib/tracking/eventos.ts` manda cada evento para o **Pixel e o GA4** na
mesma chamada: o Pixel alimenta a otimização da campanha, o GA4 dá o relatório de funil
com abandono por etapa — que no Gerenciador da Meta exigiria uma conversão personalizada
por passo. No GA4 o evento entra numa fila e sai quando o `gtag.js` chega, que agora é na
entrada — ver [Entrada sem abertura](#entrada-sem-abertura-novembro2026-branch-featquiz-sem-intro).

Eventos: `quiz_view` · `quiz_accept` · `quiz_start` · `quiz_answer` (com etapa) ·
`quiz_complete` (com perfil, regra e pontuações) · `vsl_play` · `cta_visivel` · `cta_click`.

**`quiz_accept`** (`quiz_slug`, `versao`) sai no toque do COMEÇAR da abertura, 1× por carga.
Fica separado do `quiz_start` (1ª resposta) de propósito: `quiz_view − quiz_accept` é quem
viu a abertura e não clicou; `quiz_accept − quiz_start` é quem clicou e não respondeu a q1.
Rascunho restaurado não o dispara.

**Teste A/B 50/50 da Tela 01 (`braco`, desde 19/11/2026).** Dois braços só de texto: `a` =
controle (`config.abertura`), `b` = copy nova (`config.aberturaB`). Um script inline no
`app/quiz/layout.tsx` sorteia antes do 1º paint, grava o cookie `mt_quiz_braco` (30 dias) e
põe `data-braco` no wrapper; a abertura renderiza as duas copies e o CSS esconde a outra. A
página continua estática (sem middleware). `track()` injeta `braco` ('a'|'b', default 'a')
em **todo** evento do quiz — nenhum evento novo; no GA4 é a dimensão `braco` (escopo de
evento). Override de QA: `?qa=1&braco=a|b` (não grava cookie; sem `qa=1` é ignorado). Para
encerrar: a copy vencedora vira `abertura`, `aberturaB` sai e o braço deixa de existir (o
`braco` no `track()` pode ficar). Código em `lib/quiz/braco.ts` (testado em `braco.test.ts`).

**`?qa=1` na URL desliga todo o rastreio** (`lib/tracking/qa.ts`): `track()`, Pixel (o
`rastreio-meta.js` nem carrega o `fbevents.js`) e GA4 (nem fila, nem `gtag.js`). Serve para
navegar em produção sem registrar evento real. Não é persistido: vale enquanto estiver na URL.

**`cta_origem` e `vsl_fronteira_s` medem o vazamento do gate da VSL.** O botão de compra é
liberado por quatro caminhos (ver [VSL](#vsl-da-vturb-e-o-botão-de-compra)), e só um é
"assistiu de verdade". `cta_origem` registra qual, **capturado no momento da liberação, não
no clique**: `assistiu` (fronteira alcançou a oferta), `localstorage` (progresso salvo já
passava da oferta na leitura inicial), `fallback_15s` (player não deu sinal em 15s),
`fallback_sem_video` (sem `videoId`/`contaId`) e `ja_clicou` (clique repetido na mesma tela
— o 1º guarda a origem real). `vsl_fronteira_s` é a fronteira assistida em segundos (a de
`useLiberacaoPorTempo`), e separa quem viu até a oferta de quem clicou por fallback dentro
da mesma origem. Os dois viajam em `cta_click`, `cta_visivel` e no `InitiateCheckout`.
`cta_visivel` dispara quando o botão **aparece**: é o denominador (liberações por origem)
contra os cliques. A LP `/trilha` manda `InitiateCheckout` com `cta_origem='lp_tradicional'`.
Como vão em custom_data, o corte se lê na segmentação por evento do Gerenciador, sem join de
GA4/BigQuery. Nada disso muda quando/se o botão libera — é só instrumentação.

São **eventos customizados**, não padrão da Meta: mapeá-los a `Lead` ou `ViewContent`
misturaria o funil do quiz com o da lista de espera no mesmo relatório. Para virarem
objetivo de campanha, precisam de **conversão personalizada** criada no Gerenciador.

A exceção é o **`InitiateCheckout`**, padrão, disparado junto com o `cta_click`
(`trackInicioCheckout()`). É o mesmo evento e o mesmo `content_name`/valor do submit da
`/trilha`: os dois caminhos de venda levam ao mesmo checkout, e a otimização por
InitiateCheckout precisa enxergar ambos. `quiz_slug` separa a origem no relatório.

**Todos os eventos de etapa saem do navegador.** O servidor só envia o Purchase. Evento
de etapa chegando como "API de Conversões" não veio deste código. Na aba *Testar
eventos*, o navegador só aparece se o site foi aberto pelo link ou QR code da própria
aba. Testar no celular por fora dela não mostra nada ali. A visão geral do Gerenciador
também atrasa: confira `last_fired_time` do Pixel antes de concluir que um evento não chegou.

**O Purchase dispara em par:** Pixel em `/compra/sucesso` e CAPI no webhook, com
`event_id` = `eventIdDaCompra(externalId)` (`lib/tracking/purchase.ts`). O `externalId` é
gerado por nós e o único identificador que o browser também conhece (chega como
`checkout_ref`); o id interno do provedor não chega à página. A Meta deduplica e um retry
do provedor não vira segunda venda.

**Até 08/11/2026 nenhum Purchase chegou à Meta**, apesar de o código existir desde
outubro: a CAPI estava sem token (e `capiConfigurada()` desistia sem log), e o
`META_PIXEL_ID` apontava para o Pixel antigo. A série de Purchase no Gerenciador começa no
deploy da branch `feat/meta-purchase` — ausência antes disso não é queda de conversão.

**O valor vai dos dois lados, e é a receita do produto.** Dos dois eventos deduplicados a
Meta fica com um, pela ordem de chegada; se o Pixel chegasse primeiro sem valor, a venda
entrava sem receita. O servidor calcula `paidAmount − customerFee`: no cartão parcelado a
taxa é repassada ao cliente, e juros dele não são receita nossa — contá-los inflaria o
ROAS e faria a mesma venda valer mais no cartão que no PIX. O browser usa
`VALOR_TRILHA_REAIS`, que precisa bater com o preço (mesma regra do `TRILHA_PRECO`).

**A atribuição da cobrança fica em tabela nossa** (`checkout_atribuicao`), gravada em
`startCheckout()` sob o `externalId`: `fbp`/`fbc` (do form/JSON, ou dos cookies da própria
requisição), IP, user agent e página de origem (Referer). O webhook vem do servidor do
provedor e não tem nada disso, e o payload documentado do `checkout.completed` não garante
devolver o metadado. O metadado segue como reserva para cobranças anteriores à tabela.
Telefone não vai: o payload v2 não traz (o webhook lê `cellphone`/`phone` se um dia vier).

**O id do Pixel no servidor é constante** (`PIXEL_META_ID` em `lib/tracking/meta.ts`), não
variável de ambiente: o Pixel foi trocado só no browser e a CAPI ficou apontando para o
antigo. `lib/tracking/purchase.test.ts` falha se divergir de `public/js/rastreio-meta.js`.

**Simular o webhook:** `node --env-file=.env.local scripts/simular-webhook-abacatepay.mjs
--email <seu e-mail> [--repetir] [--cartao]`, com o `npm run dev` rodando. Assina como a
AbacatePay, grava a compra com `dev_mode = true` no Supabase do `.env.local` e manda o
e-mail de acesso. Recusa rodar com token da CAPI e sem `META_CAPI_TEST_CODE` — senão a
compra simulada contaria como venda real.

**A CAPI nunca lança, espera no máximo 4s e roda depois do e-mail de acesso.** Falhar ali
faria o provedor reenviar o evento e reprocessar a compra: perder um evento de tracking é
muito mais barato que duplicar uma venda ou um e-mail. Sem token, o webhook avisa no log
(`META_CAPI_ACCESS_TOKEN ausente`) em vez de desistir calado.

**A atribuição é capturada na entrada**, não no clique do CTA, que acontece várias telas
depois e já perdeu a query string. A primeira captura com origem real ganha; os cookies
do Pixel são reatualizados, porque podem ter sido gravados depois da primeira tela.

### Página de sucesso (`/compra/sucesso`)

Redesenhada em **novembro/2026** no sistema da LP. O que ela promete precisa bater
com o que o webhook faz:

- **O assunto do e-mail vem de `ASSUNTO_ACESSO_PLATAFORMA`** (`lib/email-templates.ts`)
  e a validade do link de `getTokenTtlHours()`. A página manda a pessoa procurar esse
  assunto na caixa de entrada: texto à mão divergiria na primeira edição do e-mail.
- **O título não espera a animação.** É texto do servidor com entrada em CSS; a cena
  (`components/compra/CelebracaoCompra.tsx`) é decorativa e `aria-hidden`. Check
  primeiro, mascote depois: a confirmação é o que a pessoa precisa ler.
- **`noindex`** — só faz sentido para quem acabou de pagar.
- O webhook tem teste de rota (`app/api/abacatepay/webhook/route.test.ts`) cobrindo
  autenticação, deduplicação, rollback quando o e-mail falha e o `event_id` do Purchase
  casando com o `checkout_ref` da página.

### Pixel da Meta — um só, para o site inteiro

Desde **novembro/2026** existe **um único Pixel** (o mesmo do quiz) e **um único
`fbq('init')`**, em `public/js/rastreio-meta.js`. É JS puro em `/public` porque precisa
servir a dois mundos sem bundle comum: a LP estática `/trilha` (`<script src>`) e as rotas
Next do quiz e de `/compra/sucesso` (`components/MetaPixel.tsx`, via `next/script`). Antes
cada rota Next montava o snippet com o id vindo de `NEXT_PUBLIC_META_PIXEL_QUIZ_ID`; a
variável deixou de ser lida. Trocar de Pixel = editar o id nesse arquivo **e**
`PIXEL_META_ID` em `lib/tracking/meta.ts` (CAPI); o teste acusa se só um mudar.

**O Gerenciador mostra todo evento como `https://www.mindtrail.com.br/`, mas o Pixel manda
a URL inteira.** Verificado em 08/11/2026 com navegador headless: na `/trilha` o `dl` sai
`/trilha?utm_…`, na página de sucesso sai `/compra/sucesso?checkout_ref=…`. O corte é do
lado da Meta; não é a LP reescrevendo a URL (o `<base href>` só afeta links relativos).

- O carregador expõe `trackMeta`, `trackMetaCustom`, `pageViewMeta` e
  `trackMetaAntesDeSair` em `window`, todos checando `fbq` — adblock não quebra a página.
- **PageView é deduplicado por pathname** no próprio carregador; `MetaPixel` o chama a
  cada troca de rota. `/compra/sucesso` monta sem PageView (quer só o Purchase).
- Do lado React, `lib/tracking/meta.ts` **espera o carregador** (até ~2s): o script é
  `afterInteractive` e o `quiz_view`/`Purchase` disparam antes dele.
- O Pixel **não** está na plataforma autenticada nem na `/` — só nas páginas de funil.

**LP `/trilha`:** PageView + `ViewContent` ao carregar; `InitiateCheckout` no submit dos
dois forms "ENTRAR NA TRILHA". O valor dos eventos vem de `TRILHA_PRECO` no `<head>` da
página. **O submit não espera o Pixel** (novembro/2026): o evento sai junto com o POST e o
botão mostra "Abrindo o pagamento...". Antes ele era segurado por `trackMetaAntesDeSair`
(0,35s com o Pixel carregado, 1,5s com ele bloqueado — o stub do `fbq` existe mesmo sem o
`fbevents.js`, então `callMethod` nunca aparece e a espera ia até o teto). O POST leva ~3s
até o `303`, e a página só descarrega aí: é nessa janela que o beacon sai. **Risco aceito:**
se o `fbevents.js` carregar depois do `303`, o `InitiateCheckout` se perde. Confira a razão
`InitiateCheckout` (Meta) ÷ `click_checkout` (GA4) por alguns dias; se cair, voltar à versão
híbrida (submete na hora se `callMethod` existe, senão espera até ~500ms) ou mandar o evento
pela CAPI com o mesmo `eventID`. `trackMetaAntesDeSair` segue em `rastreio-meta.js`, sem uso.
O `gtag('click_checkout')` inline continua no `onclick` do botão.

**UTMs da `/trilha` viajam até a cobrança.** Os forms postavam sem corpo, então a venda pela
LP chegava sem origem. Agora o submit injeta `utm_*`, `fbp` e `fbc` como campos ocultos
(UTMs também guardadas em `sessionStorage` na entrada), e a rota de checkout monta o
`cancelPath` de volta como `/trilha?utm_…#comprar` — no servidor, a partir dos UTMs, nunca
aceitando caminho livre do browser.

### Design da LP `/trilha` (novembro/2026)

HTML estático com CSS inline; as decisões estão comentadas no próprio `<style>`. O que
não dá para inferir lendo um trecho só:

- **Sistema de superfícies em `:root`** — raio, borda, sombra e espaçamento são tokens
  (`--raio-card`, `--sombra-1`, `--espaco-titulo`…), com as regras escritas no comentário
  acima deles. Componente novo referencia token; valor solto reabre a divergência que a
  revisão fechou.
- **Tipografia:** títulos em Satoshi minúsculo (o `text-transform` vem do CSS, o texto-fonte
  segue com caixa normal); texto curto de apoio em Lora minúscula; prosa longa (carta do
  guia, respostas do FAQ) em Lora com caixa normal. "TRILHA" em título é marca: negrito +
  grifo (`.destaque`).
- **Os capítulos do vídeo da plataforma** (`data-de`/`data-ate`/`data-inicio`) foram
  medidos quadro a quadro em `plataforma.mp4`. Trocar o vídeo exige medir de novo.
- **Imagens publicadas são versões comprimidas** (`*-144`, `cerebro-540`, `lucas-ultra`,
  `salvador-900`…). Os originais em alta ficam fora do repositório: a página nunca os usa,
  e versionados iriam para o deploy.

### VSL da VTurb e o botão de compra

O botão de compra da tela final só aparece quando a pessoa **assiste** até
`SEGUNDO_DA_OFERTA_NA_VSL` (4:42 na VSL acelerada, em `lib/quiz/configs/quiz-1.ts`). Os botões de ação da
VTurb ficam desligados de propósito: o botão é nosso, para preservar `cta_click`,
`InitiateCheckout` e a atribuição do checkout.

**O tempo vem dos eventos do `<vturb-smartplayer>`, não de timer.** A biblioteca v4 emite
`video:timeupdate` (`detail.time`, segundos inteiros) e `video:play` só em reprodução real;
o autoplay mudo emite `smartautoplay:timeupdate`, que não é escutado. É o mesmo evento que
o `onTime`/`displayHiddenElements` da própria VTurb usa — verificado lendo a biblioteca em
`scripts.converteai.net/lib/js/smartplayer-wc/v4/smartplayer.js`, porque a central de ajuda
deles só documenta o `displayHiddenElements`.

**Mede-se a fronteira assistida, não a posição** (`lib/quiz/progresso-vsl.ts`). O player
tem botões de avançar; comparar a posição (como faz o `displayHiddenElements`) liberaria o
botão para quem pulasse até a oferta. A fronteira só anda com saltos de até 3s, fica no
`localStorage` por vídeo e acompanha o "continuar assistindo" da VTurb, que grava a posição
no mesmo ritmo. Quem já passou da oferta e volta vê o botão direto.

**O autoplay mudo não conta.** O vídeo mudo atrás do "clique para ouvir" é chamariz, e ao
clicar a VTurb recomeça do zero. É também o padrão da VTurb (`onTime` ignora o autoplay sem
`inSmartAutoPlay`).

**Sem player, sem espera.** `vslTemVideo()` exige `videoId` **e** `contaId`; faltando um, a
tela cai no estado sem vídeo e mostra o botão de imediato. Um teste de integridade da
config falha se só o `videoId` estiver preenchido. Se o script da VTurb der erro, o botão
aparece na hora; se o player não der `player:ready` em `ESPERA_MAXIMA_PLAYER_MS` (15s), o
botão aparece com o aviso "o vídeo não carregou". A trava da oferta é para quem está
assistindo, não para quem ficou sem o vídeo. Se o player chegar depois, o aviso some e o
botão fica.

**A tag do embed é criada por código, uma vez — nunca por `dangerouslySetInnerHTML`.** O
React reaplica o `innerHTML` a cada re-render, e a tela re-renderiza exatamente quando o
botão é liberado: o `<vturb-smartplayer>` era trocado por outro, o vídeo voltava a 0:00
pausado no segundo da oferta e os listeners ficavam no elemento antigo. Achado no teste com
o player real; o player simulado não pegava. O script entra por `next/script` (uma vez por
documento), então remontar a tela não registra o custom element de novo.

**No celular o botão é uma barra fixa na base, por cima do vídeo.** Com o 9:16 em largura
total, o botão no fluxo nascia abaixo da dobra e quem assistia não o via surgir. A barra
respeita a safe area — o que exige `viewport-fit=cover` (hoje global, em `app/layout.tsx`;
o layout do quiz também o declara, e por isso o wrapper dali tem padding lateral de safe area). Com o botão liberado, o
container ganha `pb-40` para nada ficar preso atrás da barra. No desktop o botão volta ao
fluxo, abaixo do player.

**O embed é o da aba Embed, literal.** Bloco 1 (tag com placeholder 9:16) no player; bloco
2 (`_plt`, preloads, dns-prefetch) em `PreloadVsl`, montado na tela do diagnóstico. O
`.m3u8` do preload tem id próprio (`arquivoVideoId`), diferente do player. O `_plt` vai por
`next/script` porque `<script>` inline renderizado pelo React no cliente não executa.

**Teste com o player real sem deploy:** apontar `www.mindtrail.com.br` para o servidor local
(`--host-resolver-rules` no Chrome) — a VTurb só toca em domínio autorizado — e usar o
Google Chrome (o Chromium do Playwright não tem H.264). O Chrome headless libera autoplay
com som em qualquer configuração, então o caminho do autoplay mudo só se valida num celular.

### Pendências

- **Validar num celular real**: autoplay mudo + "clique para ouvir", barra do botão acima do
  indicador de início do iPhone, navegador do Instagram. O headless não reproduz nenhum dos três.
- **Validar a entrada sem abertura num Android real, dentro do Instagram**: a varredura
  de `celular-baixo` foi feita com viewport e user agent emulados, sem as barras reais
  do app nem o teclado do sistema.
- **`META_CAPI_TEST_CODE` deve ser removido** depois de validar no Gerenciador, senão os
  eventos seguem chegando como teste e não contam para a campanha.

---

## Páginas legais (`/termos-uso`, `/cancelamento`)

Criadas em **outubro/2026** como draft padrão de infoproduto — **não passaram por revisão
jurídica**. Dados da empresa em `lib/empresa.ts`; o rodapé de `public/trilha/index.html`
repete o CNPJ à mão, porque é HTML estático. Mudou um, mude o outro.

**Preço e processador estão escritos nos Termos** (`TRILHA_PRECO`,
`TRILHA_PARCELAS_MAX`, `PROCESSADOR_PAGAMENTO` em `lib/empresa.ts`): R$ 297 à vista ou até
12x com juros, pela AbacatePay — as páginas existem para a ativação da conta lá. O preço
também está à mão em `public/trilha/index.html` (texto, `TRILHA_PRECO` dos eventos da
Meta e o valor da parcela na faixa fixa do topo, "12x de R$ 29,34") e o valor cobrado de
fato vem do provider: todos precisam bater, senão a página anuncia um valor e cobra outro.
A parcela da faixa é com juros (R$ 297 ÷ 12 daria R$ 24,75): o adapter repassa a taxa do
cartão ao cliente (`passFeesToCustomer`), então se o preço ou a taxa mudarem, ela muda junto.

**A cobrança é pagamento único, mesmo parcelada.** A política diz explicitamente que
desistir depois dos 7 dias não cancela as parcelas restantes — o parcelamento é dívida
com a administradora do cartão, não mensalidade. Dentro dos 7 dias (art. 49 do CDC) o
estorno é do valor total, mesmo com o conteúdo já consumido: o CDC não admite exceção para
"já assistiu".

Ficam fora do `matcher` do middleware: são públicas e precisam abrir para quem ainda não
comprou.

---

## Back office (`/admin`)

Protegido por `ADMIN_EMAILS` (lista separada por vírgula) no middleware. Toda leitura
passa pelo **cliente admin em Server Components** — o RLS restringe cada tabela ao
próprio usuário, e a service-role key nunca chega ao browser.

**Toda agregação vive em `lib/metricas.ts`.** Componentes só renderizam.

### Decisões que o código não explica

**Funil cumulativo** — cada etapa conta só quem cumpriu as anteriores. Sem isso o
gráfico "sobe" no meio (mais gente fez o Mapa do que marcou aula) e deixa de
significar algo. O bloco **Alcance** mostra o uso fora de ordem, ao lado.

**Features novas saem do funil de turmas antigas** — a flag `desdeTurma2` nas etapas.
Medir adesão ao Momento na Turma 1 mediria data de lançamento, não comportamento.

**Turma 1 não tem risco nem ritmo** — datas estimadas não têm posição no tempo. A tela
diz isso explicitamente em vez de exibir número falso.

**Dedicação não usa tempo de sessão.** Tempo de sessão mede aba aberta, e os módulos
6, 7 e 8 não têm vídeo — vivem no Notion. Quem assiste 1h30 do M7 apareceria com zero.
Medimos retorno e consistência: dias distintos com atividade, maior sequência, mediana
entre aulas, minutos de conteúdo concluído.

**Médias só contam quem começou** — incluir quem nunca abriu zeraria tudo sem dizer
nada sobre dedicação.

**Risco:** 7+ dias sem concluir aula (`DIAS_RISCO`), só Turma 2.

**Hábitos fora do funil, dentro do alcance.** "Criou um hábito" entra no bloco de
alcance e num bloco próprio (`resumoHabitos()`): adotaram, marcaram em 7 dias, hábitos
ativos por pessoa e constância média. No funil mediria a data de lançamento, não o
comportamento. A constância média só conta quem já tem semana fechada.

**Privacidade:** a tela mostra nome, e-mail e progresso, mas **nunca** as observações
do Mapa nem o texto dos objetivos, nem o nome dos hábitos. Dá para agir sem ler o que a pessoa escreveu no
momento mais vulnerável. Agregados de status seguem visíveis, sem nome atrelado.

---

## E-mails

6 templates em `/emails`, renderizados por react-email e enviados por SMTP.
Um cron diário (21h UTC, `vercel.json`) em `/api/cron/emails` decide o que disparar:

| Template | Quando |
|---|---|
| `planejamento-semanal` | domingos (checa BRT = UTC−3) |
| `lembrete-mensal` | marcos do ciclo do mapa: 30, 37, 44, 51, 58 dias |
| `lembrete-objetivo` | conforme `frequencia_lembrete`; para de cobrar prazo vencido |
| `momento-revisao` | ao chegar a `data_revisao` |
| `objetivo-concluido` | na conclusão |
| `acesso-plataforma` | após confirmação do pagamento pelo webhook AbacatePay |

Os e-mails citam o Momento de Vida ativo como fio condutor. Buscas de usuário são em
**batch** — não faça query por pessoa dentro de loop.

---

## Variáveis de ambiente

| Variável | Uso |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` / `_ANON_KEY` | cliente browser |
| `SUPABASE_SERVICE_ROLE_KEY` | cliente admin — **nunca** no browser |
| `ADMIN_EMAILS` | acesso a `/admin`, separados por vírgula |
| `CRON_SECRET` | autenticação do cron da Vercel |
| `SMTP_*` | host, port, secure, user, pass, from |
| `NEXT_PUBLIC_SITE_URL` | links absolutos em e-mails |
| `ABACATEPAY_API_KEY` | chave server-side (`abc_dev_` em testes, `abc_prod_` em produção) |
| `ABACATEPAY_PRODUCT_ID` | produto avulso vendido pelo Checkout |
| `ABACATEPAY_WEBHOOK_SECRET` | autentica o secret enviado na URL do webhook |
| `ABACATEPAY_CARD_ENABLED` | `true` habilita cartão em até 12x; padrão `false` (somente PIX) |
| `ACCESS_LINK_TTL_HOURS` | validade do link de cadastro; padrão 168h |
| `CHECKOUT_PROVIDER` | provider de pagamento ativo; padrão `abacatepay` |
| `NEXT_PUBLIC_QUIZ_ATIVO` | `false` desliga o funil de quiz (404 em todo slug) |
| ~~`NEXT_PUBLIC_META_PIXEL_QUIZ_ID`~~ | não é mais lida — o id do Pixel vive em `public/js/rastreio-meta.js` |
| `NEXT_PUBLIC_GA_ID` | GA4 nas rotas do quiz; o mesmo id da LP |
| `META_CAPI_ACCESS_TOKEN` | Purchase server-side pela Conversions API; sem ele o webhook avisa no log e segue |
| ~~`META_PIXEL_ID`~~ | não é mais lida — o id vive em `PIXEL_META_ID` (`lib/tracking/meta.ts`) |
| `META_CAPI_TEST_CODE` | só durante a validação no Gerenciador — **remover depois** |

Ao adicionar variável nova: **`.env.local` e Vercel**, e a Vercel precisa de redeploy —
variáveis não se aplicam a builds existentes.

---

## Sistema visual — o da LP `/trilha`

Em **novembro/2026** a LP virou o padrão de tipografia, espaçamento e superfícies do
front inteiro. Os valores moram no `:root` de `app/globals.css` (cópia do `:root` da
LP, com o mesmo recuo abaixo de 640px) e viram classes no `tailwind.config.ts`.
Componente novo usa token; número solto reabre a divergência que a normalização fechou.

| Para | Use |
|---|---|
| Título de página / seção | `font-heading text-titulo font-medium text-mt-green-dark` |
| Título de bloco · de card | `text-subtitulo` · `text-titulo-card font-bold` |
| Hero | `text-display` |
| Apoio curto (Lora reta, minúscula) | `.apoio` ou `font-editorial text-apoio` |
| Rótulo em caixa alta | `.rotulo` (único texto em caixa alta do sistema) |
| Card · painel | `.card-mt` + `p-card`/`p-card-lg` · `.painel-mt` + `p-painel` |
| Elemento dentro de card (campo, ícone) | `rounded-elemento`, sem sombra |
| Contorno e divisória | `border-linha border-mt-border` (hairline de 0,5px) |
| Espaço título → conteúdo · entre cards | `mb-titulo` · `gap-pilha` / `gap-grade` |
| Botão | `<Button>` (pílula verde, texto branco); `variant="outline"` para o secundário |
| Campo sobre o verde escuro | `.campo-escuro` |

**h1–h4 são Satoshi minúsculo na base** (`globals.css`). O minúsculo vem do CSS: o
texto-fonte e o leitor de tela seguem com a grafia normal. Título que cita texto
literal da interface — o botão "Criar minha conta" do e-mail, por exemplo — leva
`normal-case`, senão a pessoa procura um texto que não existe. A cor **não** está na
base: título sobre fundo escuro herda o claro do pai, e uma cor padrão o apagaria.

**`cn()` registra os tokens no `tailwind-merge`** (`lib/utils.ts`). Sem isso ele lê
`text-subtitulo` como cor e o descarta ao lado de `text-mt-green-dark` — o título sai
no tamanho herdado, sem erro nenhum. Token novo de tamanho, raio, sombra ou espaço
entra nos dois arquivos.

**Texto de apoio depende do fundo.** `text-mt-apoio` (#5B6F73) no claro;
`text-mt-off-white/70` no verde escuro — `mt-apoio` ali dá ~1,8:1. `text-mt-muted`
como texto reprova no AA em qualquer fundo e saiu da plataforma. Link de texto é
`text-mt-green-dark` com sublinhado `decoration-mt-green`: o verde claro como texto
sobre branco também reprova.

**Itálico do Lora é só citação** (bloco de citação das aulas, depoimento). Apoio é
Lora reta, como na LP.

## Convenções

### Hierarquia de responsabilidade

- **Páginas** (`/app`) — orquestram: buscam dados, passam props, definem layout. Sem
  lógica de negócio.
- **Componentes** (`/components`) — só renderizam. Sem chamadas ao Supabase.
- **Actions e lib** — toda lógica, validação e acesso ao banco.

### Quando criar componente

Só o que aparece em mais de um lugar. Card de mapa e indicador de status, sim. Tela de
preparação (aparece uma vez), não.

### Nomes

`ComponenteNome.tsx` · `useNome.ts` · `nomeFuncao.ts`

### Estado

`useState` para formulários e UI temporária · Supabase para o que persiste · URL para
identificadores e filtros compartilháveis (o período do `/admin` é search param de
propósito) · Server Components para dados estáveis. **Nunca Redux ou Zustand.**

### Estilo

Só Tailwind — sem CSS inline nem `.css` separado. Tokens no `tailwind.config.ts`
(ver [Sistema visual](#sistema-visual--o-da-lp-trilha)). `style={{}}` só para valor
que vem de dado (cor da estação/pilar/status, largura de barra). Interface e
comentários em **português do Brasil**.

### Commits

`feat:` · `fix:` · `style:` · `refactor:`. Mensagem explica **por que**, não só o quê.

---

## Boas práticas

- Perguntar antes de refatorar o que não foi pedido
- Solução simples > solução elegante, quando o resultado é o mesmo
- Não instalar biblioteca sem avisar e justificar
- Commit após cada funcionalidade funcionando
- Nunca `npm run build` com o `dev` ativo
- **Ao mexer em métricas, validar contra o banco real** antes de afirmar que funciona
- Migração de schema: gerar um `.sql` **puro** (SQL Editor não entende Markdown) e
  colocar `ALTER`/`CREATE` antes de qualquer `UPDATE` no mesmo arquivo

---

## Manutenção deste arquivo

Rodar quando uma feature terminar, **antes do commit final**:

1. **Rota nova?** → tabela [Rotas](#rotas) + verificar `matcher` do middleware
2. **Tabela ou coluna nova?** → [Modelo de dados](#modelo-de-dados); se houver
   invariante (flag, unicidade, legado), documentar em *Invariantes*
3. **Arquivo novo em `/lib`?** → tabela [`/lib`](#lib--onde-vive-cada-regra)
4. **Variável de ambiente nova?** → tabela + lembrete da Vercel
5. **Decisão contra-intuitiva?** → seção da feature, explicando o **porquê**. É o
   conteúdo mais valioso daqui: o código mostra o quê, não o porquê da alternativa
   descartada
6. **Feature com data de lançamento relevante para métricas?** → registrar a data;
   adesão baixa em feature nova não é gargalo
7. **Template de e-mail novo?** → tabela [E-mails](#e-mails)

**Não** documentar: estrutura óbvia de código, histórico de bugs corrigidos, o que o
git já conta, ou listas que duplicam constantes do `types/index.ts` — aponte para a
constante.

### Fases

- ✅ **Fase 1** — auth, AHA moment, dashboard, CRUD de mapas
- ✅ **Fase 2** — Momento de Vida, Objetivos + Radar, Calculadora de Rotina, e-mails,
  back office
- 🔜 **Fase 3** — comparativo entre mapas ao longo do tempo; % de vídeo assistido
  (YouTube IFrame API) se as métricas de ritmo não bastarem
- 🔜 **Fase 4** — React Native + Expo, mesmo Supabase, reaproveitando lógica e tipos

Não gerar código de fase futura sem pedido.
