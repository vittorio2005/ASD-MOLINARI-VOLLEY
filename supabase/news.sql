-- FacileRent Molinari Volley | News e comunicati su Supabase
-- Prerequisito: eseguire prima supabase/photogallery.sql, che crea gallery_admins.
-- Tutte le operazioni di scrittura richiedono un editor autorizzato con MFA (aal2).
-- Nessuna chiave service_role deve apparire nel frontend.

create extension if not exists pgcrypto;

create or replace function public.is_content_editor_mfa()
returns boolean language sql stable security definer
set search_path = ''
as $$
  select (auth.jwt() ->> 'aal') = 'aal2'
     and exists (
       select 1 from public.gallery_admins ga
       where ga.user_id = (select auth.uid())
     );
$$;

revoke all on function public.is_content_editor_mfa() from public;
grant execute on function public.is_content_editor_mfa() to anon, authenticated;

create table if not exists public.news_posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{2,130}$'),
  title text not null check (char_length(title) between 5 and 180),
  summary text not null check (char_length(summary) between 10 and 700),
  body text not null check (char_length(body) between 20 and 20000),
  category text not null default 'COMUNICATO' check (char_length(category) between 2 and 70),
  published_at date not null,
  image_path text,
  attachment_path text,
  published boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists news_posts_public_order
on public.news_posts (published, published_at desc, created_at desc);

alter table public.news_posts enable row level security;

revoke all on table public.news_posts from anon, authenticated;
grant select on table public.news_posts to anon, authenticated;
grant insert, update, delete on table public.news_posts to authenticated;

drop policy if exists "news public and editors read" on public.news_posts;
create policy "news public and editors read"
on public.news_posts for select to anon, authenticated
using (published or (select public.is_content_editor_mfa()));

drop policy if exists "news editors add" on public.news_posts;
create policy "news editors add"
on public.news_posts for insert to authenticated
with check ((select public.is_content_editor_mfa()));

drop policy if exists "news editors edit" on public.news_posts;
create policy "news editors edit"
on public.news_posts for update to authenticated
using ((select public.is_content_editor_mfa()))
with check ((select public.is_content_editor_mfa()));

drop policy if exists "news editors delete" on public.news_posts;
create policy "news editors delete"
on public.news_posts for delete to authenticated
using ((select public.is_content_editor_mfa()));

-- Bucket PRIVATO con limite 25 MiB: gli upload in bozza NON hanno URL pubblico.
-- Anche con un URL noto, il file richiede autorizzazione o un link firmato.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'molinari-news', 'molinari-news', false, 26214400,
  array['image/jpeg','image/webp','application/pdf']
)
on conflict (id) do update set
  public = false,
  file_size_limit = 26214400,
  allowed_mime_types = array['image/jpeg','image/webp','application/pdf'];

drop policy if exists "news storage read approved" on storage.objects;
create policy "news storage read approved"
on storage.objects for select to anon, authenticated
using (
  bucket_id = 'molinari-news'
  and (
    (select public.is_content_editor_mfa())
    or exists (
      select 1 from public.news_posts n
      where n.published
      and (n.image_path = name or n.attachment_path = name)
    )
  )
);

drop policy if exists "news storage editors upload" on storage.objects;
create policy "news storage editors upload"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'molinari-news'
  and (select public.is_content_editor_mfa())
);

drop policy if exists "news storage editors delete" on storage.objects;
create policy "news storage editors delete"
on storage.objects for delete to authenticated
using (
  bucket_id = 'molinari-news'
  and (select public.is_content_editor_mfa())
);

-- Test obbligatori: una chiave anon non deve vedere le bozze o scrivere.
-- Attenzione: non pubblicare foto prive delle autorizzazioni necessarie.
