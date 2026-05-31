-- Roles enum + table
create type public.app_role as enum ('admin', 'user');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  name text,
  created_at timestamptz not null default now()
);

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  subject text not null,
  chapter text not null default '',
  topic text not null default '',
  question text not null,
  options jsonb not null default '{}'::jsonb,
  answer text not null,
  solution text not null default '',
  is_premium boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  selected_answer text not null,
  is_correct boolean not null default false,
  time_taken integer not null default 0,
  created_at timestamptz not null default now()
);
create index idx_attempts_user on public.attempts(user_id);
create index idx_attempts_user_question on public.attempts(user_id, question_id);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan text not null,
  start_date timestamptz not null default now(),
  end_date timestamptz not null,
  status text not null default 'active',
  created_at timestamptz not null default now()
);
create index idx_subscriptions_user on public.subscriptions(user_id);

-- Grants
grant select, insert, update, delete on public.profiles to authenticated;
grant all on public.profiles to service_role;
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
grant select, insert, update, delete on public.questions to authenticated;
grant all on public.questions to service_role;
grant select, insert, update, delete on public.attempts to authenticated;
grant all on public.attempts to service_role;
grant select, insert, update, delete on public.subscriptions to authenticated;
grant all on public.subscriptions to service_role;

-- has_role security definer function
create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = _user_id and role = _role
  )
$$;

-- Enable RLS
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.questions enable row level security;
alter table public.attempts enable row level security;
alter table public.subscriptions enable row level security;

-- profiles policies
create policy "Users can view own profile" on public.profiles
  for select to authenticated using (auth.uid() = id);
create policy "Users can update own profile" on public.profiles
  for update to authenticated using (auth.uid() = id);
create policy "Users can insert own profile" on public.profiles
  for insert to authenticated with check (auth.uid() = id);

-- user_roles policies
create policy "Users can view own roles" on public.user_roles
  for select to authenticated using (auth.uid() = user_id);

-- questions policies
create policy "Authenticated can read questions" on public.questions
  for select to authenticated using (true);
create policy "Admins can insert questions" on public.questions
  for insert to authenticated with check (public.has_role(auth.uid(), 'admin'));
create policy "Admins can update questions" on public.questions
  for update to authenticated using (public.has_role(auth.uid(), 'admin'));
create policy "Admins can delete questions" on public.questions
  for delete to authenticated using (public.has_role(auth.uid(), 'admin'));

-- attempts policies
create policy "Users can view own attempts" on public.attempts
  for select to authenticated using (auth.uid() = user_id);
create policy "Users can insert own attempts" on public.attempts
  for insert to authenticated with check (auth.uid() = user_id);

-- subscriptions policies
create policy "Users can view own subscriptions" on public.subscriptions
  for select to authenticated using (auth.uid() = user_id);
create policy "Users can insert own subscriptions" on public.subscriptions
  for insert to authenticated with check (auth.uid() = user_id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'name', ''));
  insert into public.user_roles (user_id, role)
  values (new.id, 'user')
  on conflict (user_id, role) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();