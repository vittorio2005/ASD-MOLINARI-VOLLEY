-- Molinari Volley | attivazione gestionale News (non elimina news_articles)
-- Esecuzione idempotente. Uso della lista gallery_admins con MFA (aal2).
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
create index if not exists news_posts_public_order on public.news_posts (published, published_at desc, created_at desc);
alter table public.news_posts enable row level security;
revoke all on table public.news_posts from anon, authenticated;
grant select on table public.news_posts to anon, authenticated;
grant insert, update, delete on table public.news_posts to authenticated;

drop policy if exists "news_posts_read" on public.news_posts;
create policy "news_posts_read" on public.news_posts for select
to anon, authenticated
using (published or (select public.is_gallery_admin_mfa()));

drop policy if exists "news_posts_insert_mfa" on public.news_posts;
create policy "news_posts_insert_mfa" on public.news_posts for insert
to authenticated with check ((select public.is_gallery_admin_mfa()));

drop policy if exists "news_posts_update_mfa" on public.news_posts;
create policy "news_posts_update_mfa" on public.news_posts for update
to authenticated
using ((select public.is_gallery_admin_mfa()))
with check ((select public.is_gallery_admin_mfa()));

drop policy if exists "news_posts_delete_mfa" on public.news_posts;
create policy "news_posts_delete_mfa" on public.news_posts for delete
to authenticated using ((select public.is_gallery_admin_mfa()));

-- Queste policy precedenti consentivano a qualunque utente autenticato
-- di scrivere su qualunque bucket DIVERSO da molinari-gallery.
-- La galleria mantiene le sue policy specifiche "gallery storage admins *".
drop policy if exists "gallery mfa storage insert" on storage.objects;
drop policy if exists "gallery mfa storage update" on storage.objects;
drop policy if exists "gallery mfa storage delete" on storage.objects;

-- Solo gli allegati di un articolo pubblicato sono visibili al pubblico.
-- I redattori MFA continuano ad accedere a tutte le proprie bozze.
drop policy if exists "news storage read published media" on storage.objects;
create policy "news storage read published media"
on storage.objects for select to anon, authenticated
using (
  bucket_id = 'molinari-news'
  and (
    (select public.is_gallery_admin_mfa())
    or exists (
      select 1 from public.news_posts n
      where n.published and (n.image_path = name or n.attachment_path = name)
    )
  )
);

-- Bucket privato: la singola foto in bozza non e' raggiungibile con URL pubblico.
update storage.buckets
set public = false,
    file_size_limit = 26214400,
    allowed_mime_types = array['image/jpeg','image/webp','image/png','application/pdf']
where id = 'molinari-news';
