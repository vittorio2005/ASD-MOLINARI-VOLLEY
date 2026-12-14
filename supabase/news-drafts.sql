-- Molinari Volley | bozze editoriali incomplete, pubblicazione con controlli rigorosi.
-- Migrazione reversibile su schema: nessun comunicato viene cancellato.
alter table public.news_posts
  alter column published_at drop not null;

alter table public.news_posts drop constraint if exists news_posts_title_check;
alter table public.news_posts drop constraint if exists news_posts_summary_check;
alter table public.news_posts drop constraint if exists news_posts_body_check;

alter table public.news_posts
  add constraint news_posts_title_check
    check (char_length(title) <= 180),
  add constraint news_posts_summary_check
    check (char_length(summary) <= 700),
  add constraint news_posts_body_check
    check (char_length(body) <= 20000),
  add constraint news_posts_published_complete_check
    check (
      not published
      or (
        char_length(btrim(title)) between 5 and 180
        and char_length(btrim(summary)) between 10 and 700
        and char_length(btrim(body)) between 20 and 20000
        and published_at is not null
      )
    );
