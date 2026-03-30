-- Permissões temporárias de desenvolvimento para permitir a escrita no banco (Bypass de RLS)
create policy "Dev_Insert_Farms" on public.farms for insert with check (true);
create policy "Dev_Select_Farms" on public.farms for select using (true);

create policy "Dev_Insert_Orgs" on public.organizations for insert with check (true);
create policy "Dev_Select_Orgs" on public.organizations for select using (true);
