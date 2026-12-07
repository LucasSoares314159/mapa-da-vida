-- Preferências de e-mail: a pessoa liga/desliga cada tipo de e-mail da plataforma.
--
-- Sem linha = tudo ligado (comportamento de hoje). A linha só nasce quando a
-- pessoa salva a tela /configuracoes/emails. Só CREATE: não há dado a migrar.
-- O e-mail de acesso à plataforma é transacional e não entra aqui.

create table if not exists public.preferencias_email (
  user_id               uuid primary key references auth.users (id) on delete cascade,
  planejamento_semanal  boolean not null default true,
  lembrete_mensal       boolean not null default true,
  lembrete_objetivo     boolean not null default true,
  -- null = cada objetivo mantém a frequência que a pessoa escolheu nele.
  frequencia_objetivo   text check (frequencia_objetivo in ('semanal', 'quinzenal', 'mensal')),
  momento_revisao       boolean not null default true,
  objetivo_concluido    boolean not null default true,
  atualizado_em         timestamptz not null default now()
);

alter table public.preferencias_email enable row level security;

create policy "Usuário lê suas preferências de e-mail"
  on public.preferencias_email for select using (auth.uid() = user_id);
create policy "Usuário cria suas preferências de e-mail"
  on public.preferencias_email for insert with check (auth.uid() = user_id);
create policy "Usuário edita suas preferências de e-mail"
  on public.preferencias_email for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
