-- CESWE Mastery — initial schema
-- Developer-Curator: Leandro C. Lucero

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------- profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  full_name text,
  avatar_url text,
  role text not null default 'user' check (role in ('user', 'admin')),
  -- Admin-controlled time allocation
  exam_time_multiplier numeric(4, 2) not null default 1.00 check (exam_time_multiplier between 0.25 and 4.00),
  weekly_time_budget_minutes integer not null default 0 check (weekly_time_budget_minutes >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  );
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url',
    case when lower(new.email) = 'leandroclucero@gmail.com' then 'admin' else 'user' end
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(excluded.full_name, public.profiles.full_name),
        avatar_url = coalesce(excluded.avatar_url, public.profiles.avatar_url);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------- domains
create table if not exists public.domains (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- questions
create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  domain_id uuid not null references public.domains (id) on delete restrict,
  stem text not null,
  difficulty text not null default 'moderate' check (difficulty in ('easy', 'moderate', 'hard')),
  legal_citations text[] not null default '{}',
  tags text[] not null default '{}',
  correct_rationale text not null,
  reference_module text,
  is_active boolean not null default true,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists questions_domain_idx on public.questions (domain_id) where is_active;

create table if not exists public.question_options (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions (id) on delete cascade,
  label text not null,
  content text not null,
  is_correct boolean not null default false,
  rationale text not null,
  unique (question_id, label)
);
create index if not exists question_options_question_idx on public.question_options (question_id);

-- ---------------------------------------------------------------- exam configuration
create table if not exists public.exam_configs (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  mode text not null default 'practice' check (mode in ('practice', 'mock')),
  domain_ids uuid[] not null default '{}',
  question_count integer not null check (question_count > 0),
  duration_seconds integer not null check (duration_seconds > 0),
  passing_threshold numeric(5, 2) not null default 80.00 check (passing_threshold between 1 and 100),
  is_active boolean not null default true,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- attempts
create table if not exists public.attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  config_id uuid references public.exam_configs (id) on delete set null,
  mode text not null default 'practice' check (mode in ('practice', 'mock')),
  duration_seconds integer not null,
  passing_threshold numeric(5, 2) not null default 80.00,
  status text not null default 'in_progress' check (status in ('in_progress', 'submitted', 'expired')),
  score_percentage numeric(5, 2),
  passed boolean,
  report jsonb,
  started_at timestamptz not null default now(),
  submitted_at timestamptz
);
create index if not exists attempts_user_idx on public.attempts (user_id, started_at desc);

create table if not exists public.attempt_questions (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.attempts (id) on delete cascade,
  question_id uuid not null references public.questions (id) on delete restrict,
  position integer not null,
  selected_option_id uuid references public.question_options (id) on delete set null,
  is_correct boolean,
  time_spent_ms integer not null default 0,
  answered_at timestamptz,
  unique (attempt_id, position)
);
create index if not exists attempt_questions_attempt_idx on public.attempt_questions (attempt_id);

-- ---------------------------------------------------------------- essays
create table if not exists public.essay_prompts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  prompt text not null,
  kind text not null default 'essay' check (kind in ('essay', 'case')),
  min_words integer not null default 300,
  max_words integer not null default 1000,
  is_active boolean not null default true,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.essay_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  prompt_id uuid not null references public.essay_prompts (id) on delete cascade,
  content_html text not null,
  content_text text not null,
  word_count integer not null,
  status text not null default 'submitted' check (status in ('submitted', 'graded', 'failed')),
  model text,
  rubric_snapshot jsonb,
  scores jsonb,
  overall_score numeric(5, 2),
  feedback text,
  error text,
  submitted_at timestamptz not null default now(),
  graded_at timestamptz
);
create index if not exists essay_submissions_user_idx on public.essay_submissions (user_id, submitted_at desc);

-- ---------------------------------------------------------------- AI rubric configuration
create table if not exists public.rubric_config (
  id boolean primary key default true check (id),
  model text not null default 'gpt-4o-mini',
  strictness integer not null default 3 check (strictness between 1 and 5),
  temperature numeric(3, 2) not null default 0.20 check (temperature between 0 and 1),
  system_prompt text not null,
  criteria jsonb not null,
  updated_by uuid references public.profiles (id) on delete set null,
  updated_at timestamptz not null default now()
);

insert into public.rubric_config (id, system_prompt, criteria)
values (
  true,
  'You are a Career Executive Service Written Examination (CESWE) rater for the Philippine Career Executive Service Board. Evaluate the candidate response strictly against the supplied rubric. Base every judgement only on the text submitted; never invent facts about the candidate.',
  '[
    {"key": "problem_analysis", "label": "Problem Analysis", "weight": 20, "descriptor": "Accurate identification of the core administrative problem, its root causes and stakeholders."},
    {"key": "strategic_options", "label": "Strategic Options", "weight": 20, "descriptor": "Range, feasibility and trade-off analysis of the alternative courses of action presented."},
    {"key": "recommendation", "label": "Recommendation", "weight": 20, "descriptor": "Clarity, defensibility and evidence base of the chosen course of action."},
    {"key": "ethics", "label": "Ethics", "weight": 20, "descriptor": "Alignment with public accountability, transparency and the norms of conduct expected of career executives."},
    {"key": "implementation", "label": "Implementation", "weight": 20, "descriptor": "Concreteness of the implementation plan: sequencing, resources, timelines, risks and success measures."}
  ]'::jsonb
)
on conflict (id) do nothing;

-- ---------------------------------------------------------------- system logs
create table if not exists public.system_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  entity text,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists system_logs_created_idx on public.system_logs (created_at desc);

-- ---------------------------------------------------------------- RLS
alter table public.profiles enable row level security;
alter table public.domains enable row level security;
alter table public.questions enable row level security;
alter table public.question_options enable row level security;
alter table public.exam_configs enable row level security;
alter table public.attempts enable row level security;
alter table public.attempt_questions enable row level security;
alter table public.essay_prompts enable row level security;
alter table public.essay_submissions enable row level security;
alter table public.rubric_config enable row level security;
alter table public.system_logs enable row level security;

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select
  using (id = auth.uid() or public.is_admin());

drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid() and role = (select role from public.profiles p where p.id = auth.uid()));

drop policy if exists profiles_admin_update on public.profiles;
create policy profiles_admin_update on public.profiles for update
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists domains_read on public.domains;
create policy domains_read on public.domains for select using (auth.uid() is not null);
drop policy if exists domains_admin on public.domains;
create policy domains_admin on public.domains for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists questions_read on public.questions;
create policy questions_read on public.questions for select using (auth.uid() is not null);
drop policy if exists questions_admin on public.questions;
create policy questions_admin on public.questions for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists options_read on public.question_options;
create policy options_read on public.question_options for select using (auth.uid() is not null);
drop policy if exists options_admin on public.question_options;
create policy options_admin on public.question_options for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists configs_read on public.exam_configs;
create policy configs_read on public.exam_configs for select using (auth.uid() is not null);
drop policy if exists configs_admin on public.exam_configs;
create policy configs_admin on public.exam_configs for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists attempts_owner on public.attempts;
create policy attempts_owner on public.attempts for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists attempts_insert on public.attempts;
create policy attempts_insert on public.attempts for insert with check (user_id = auth.uid());
drop policy if exists attempts_update on public.attempts;
create policy attempts_update on public.attempts for update using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists attempt_questions_owner on public.attempt_questions;
create policy attempt_questions_owner on public.attempt_questions for select
  using (exists (select 1 from public.attempts a where a.id = attempt_id and (a.user_id = auth.uid() or public.is_admin())));
drop policy if exists attempt_questions_write on public.attempt_questions;
create policy attempt_questions_write on public.attempt_questions for all
  using (exists (select 1 from public.attempts a where a.id = attempt_id and a.user_id = auth.uid()))
  with check (exists (select 1 from public.attempts a where a.id = attempt_id and a.user_id = auth.uid()));

drop policy if exists essay_prompts_read on public.essay_prompts;
create policy essay_prompts_read on public.essay_prompts for select using (auth.uid() is not null);
drop policy if exists essay_prompts_admin on public.essay_prompts;
create policy essay_prompts_admin on public.essay_prompts for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists essays_owner on public.essay_submissions;
create policy essays_owner on public.essay_submissions for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists essays_insert on public.essay_submissions;
create policy essays_insert on public.essay_submissions for insert with check (user_id = auth.uid());

drop policy if exists rubric_read on public.rubric_config;
create policy rubric_read on public.rubric_config for select using (auth.uid() is not null);
drop policy if exists rubric_admin on public.rubric_config;
create policy rubric_admin on public.rubric_config for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists logs_admin on public.system_logs;
create policy logs_admin on public.system_logs for select using (public.is_admin());
drop policy if exists logs_admin_insert on public.system_logs;
create policy logs_admin_insert on public.system_logs for insert with check (public.is_admin());
