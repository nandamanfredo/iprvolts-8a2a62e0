
ALTER TABLE public.songs
  ADD COLUMN IF NOT EXISTS duration_seconds integer,
  ADD COLUMN IF NOT EXISTS notes text,
  ADD COLUMN IF NOT EXISTS cover_url text,
  ADD COLUMN IF NOT EXISTS deezer_url text,
  ADD COLUMN IF NOT EXISTS spotify_url text,
  ADD COLUMN IF NOT EXISTS lyrics_url text,
  ADD COLUMN IF NOT EXISTS youtube_music_url text,
  ADD COLUMN IF NOT EXISTS apple_music_url text,
  ADD COLUMN IF NOT EXISTS amazon_music_url text;
