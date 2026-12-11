-- Add private individual-song tracking to Collection.
-- Run this once in the Supabase SQL Editor for the Collection project.

create table if not exists public.music_tracks (
    id bigint generated always as identity primary key,
    user_id uuid references auth.users(id) on delete cascade not null,
    title text not null check (length(trim(title)) > 0),
    artist text not null check (length(trim(artist)) > 0),
    album text,
    release_year integer check (release_year is null or release_year between 1800 and 3000),
    artwork_url text,
    duration_seconds integer check (duration_seconds is null or duration_seconds > 0),
    listen_status text not null default 'to_listen'
        check (listen_status in ('listened', 'to_listen', 'in_progress')),
    source_id text,
    created_at timestamptz not null default now()
);

create index if not exists music_tracks_user_artist_title_idx
    on public.music_tracks (user_id, artist, title);

create unique index if not exists music_tracks_user_source_id_unique
    on public.music_tracks (user_id, source_id)
    where source_id is not null;

alter table public.music_tracks enable row level security;

drop policy if exists "Users can manage their own music tracks" on public.music_tracks;
create policy "Users can manage their own music tracks"
    on public.music_tracks
    for all
    to authenticated
    using (auth.uid() = user_id)
    with check (auth.uid() = user_id);
