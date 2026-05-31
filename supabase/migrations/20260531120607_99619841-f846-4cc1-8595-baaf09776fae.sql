create policy "Admins can view all profiles" on public.profiles
  for select to authenticated using (public.has_role(auth.uid(), 'admin'));

create policy "Admins can view all subscriptions" on public.subscriptions
  for select to authenticated using (public.has_role(auth.uid(), 'admin'));

-- Bootstrap: first user may grant themselves admin only while no admin exists
create policy "First user can claim admin" on public.user_roles
  for insert to authenticated
  with check (
    role = 'admin'
    and user_id = auth.uid()
    and not exists (select 1 from public.user_roles where role = 'admin')
  );