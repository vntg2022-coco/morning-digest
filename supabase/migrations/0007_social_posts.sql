-- Daily social media drafts (lib/social/drafts.mjs) and where signups came from.

-- One draft per account per day. Only the server (secret key) reads and writes it.
create table public.social_posts (
  id bigint generated always as identity primary key,
  date date not null,
  account text not null,
  story_id bigint references public.stories (id) on delete set null,
  article_id bigint references public.articles (id) on delete set null,
  -- { reason, hook, cta, hashtags, review_ja, pairs: [{ learn, native }], hiddenSentences, source }
  content jsonb not null,
  created_at timestamptz not null default now(),
  unique (date, account)
);
alter table public.social_posts enable row level security;

-- Which post brought a reader in: the ?ref= of our post links, "<account>/<platform>/<date>",
-- e.g. "paperling_japan/x/2026-12-10". Saved by the signup page as user metadata.
alter table public.profiles add column signup_source text;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, signup_source)
  values (new.id, new.email, left(nullif(new.raw_user_meta_data ->> 'signup_source', ''), 200));
  return new;
end;
$$;
