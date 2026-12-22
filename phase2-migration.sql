create table if not exists public.workspaces (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 name text not null check (char_length(name) between 2 and 80),
 description text not null default '',
 repository_url text,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists workspaces_user_updated_idx on public.workspaces(user_id,updated_at desc);
alter table public.workspaces enable row level security;
drop policy if exists "Users manage their own workspaces" on public.workspaces;
create policy "Users manage their own workspaces" on public.workspaces for all to authenticated
 using (auth.uid()=user_id) with check (auth.uid()=user_id);
alter table public.review_history add column if not exists workspace_id uuid references public.workspaces(id) on delete set null;
create index if not exists review_history_user_created_idx on public.review_history(user_id,created_at desc);
create table if not exists public.ai_usage_events (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 review_id uuid references public.review_history(id) on delete set null,
 provider text not null check(provider in ('openai','gemini')),
 model text not null,
 input_tokens integer,
 output_tokens integer,
 usage_source text not null default 'estimated' check(usage_source in ('provider_reported','estimated')),
 input_chars integer not null default 0,
 output_chars integer not null default 0,
 estimated_cost_usd numeric(12,6),
 created_at timestamptz not null default now()
);
create index if not exists ai_usage_user_created_idx on public.ai_usage_events(user_id,created_at desc);
alter table public.ai_usage_events enable row level security;
drop policy if exists "Users read their own usage" on public.ai_usage_events;
create policy "Users read their own usage" on public.ai_usage_events for select to authenticated using(auth.uid()=user_id);
revoke insert,update,delete on public.ai_usage_events from anon,authenticated;
grant select on public.ai_usage_events to authenticated;
grant select,insert,update,delete on public.ai_usage_events to service_role;
grant select,insert,update,delete on public.workspaces to service_role;
