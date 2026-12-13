-- Wedding Invite Studio schema. Run in the Supabase SQL editor.
-- Each table keeps the full record in `data`; indexed columns are duplicated for lookups.

create table if not exists weddings (
  id text primary key,
  slug text unique not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists guests (
  id text primary key,
  wedding_id text not null references weddings(id) on delete cascade,
  data jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists guests_wedding_idx on guests(wedding_id);

create table if not exists photos (
  id text primary key,
  wedding_id text not null references weddings(id) on delete cascade,
  data jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists photos_wedding_idx on photos(wedding_id);

create table if not exists face_matches (
  wedding_id text not null references weddings(id) on delete cascade,
  photo_id text not null references photos(id) on delete cascade,
  guest_id text not null references guests(id) on delete cascade,
  similarity real not null,
  primary key (photo_id, guest_id)
);
create index if not exists face_matches_guest_idx on face_matches(wedding_id, guest_id);

-- The app talks to Supabase only from the server with the service-role key.
-- RLS on with no policies means the anon key can read nothing.
alter table weddings enable row level security;
alter table guests enable row level security;
alter table photos enable row level security;
alter table face_matches enable row level security;
