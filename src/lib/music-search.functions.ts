import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type SearchedTrack = {
  title: string;
  artist: string;
  cover_url: string | null;
  duration: number | null;
  deezer_url: string | null;
  preview_url: string | null;
};

async function deezerSearch(q: string, limit = 24): Promise<SearchedTrack[]> {
  const url = `https://api.deezer.com/search?q=${encodeURIComponent(q)}&limit=${limit}`;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Deezer ${r.status}`);
  const j: any = await r.json();
  return (j.data ?? []).map((t: any) => ({
    title: String(t.title ?? ""),
    artist: String(t.artist?.name ?? ""),
    cover_url: t.album?.cover_medium ?? t.album?.cover ?? null,
    duration: typeof t.duration === "number" ? t.duration : null,
    deezer_url: t.link ?? null,
    preview_url: t.preview ?? null,
  }));
}

async function spotifyToken(): Promise<string | null> {
  const id = process.env.SPOTIFY_CLIENT_ID;
  const secret = process.env.SPOTIFY_CLIENT_SECRET;
  if (!id || !secret) return null;
  const basic = Buffer.from(`${id}:${secret}`).toString("base64");
  const r = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: { Authorization: `Basic ${basic}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials",
  });
  if (!r.ok) return null;
  const j: any = await r.json();
  return j.access_token ?? null;
}

async function findSpotifyLink(title: string, artist: string): Promise<string | null> {
  const token = await spotifyToken();
  if (!token) return null;
  const q = encodeURIComponent(`track:${title} artist:${artist}`);
  const r = await fetch(`https://api.spotify.com/v1/search?type=track&limit=1&q=${q}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!r.ok) return null;
  const j: any = await r.json();
  return j?.tracks?.items?.[0]?.external_urls?.spotify ?? null;
}

/** Busca faixas por texto (título/artista) — usa Deezer (público, sem chave). */
export const searchTracks = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { query: string }) => input)
  .handler(async ({ data }) => {
    const q = data.query.trim();
    if (!q) return { tracks: [] as SearchedTrack[] };
    return { tracks: await deezerSearch(q, 24) };
  });

/** Sugestões iniciais de louvor / gospel BR. */
export const suggestGospel = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    const queries = ["louvor gospel", "adoração", "hillsong português", "morada", "fhop music"];
    const q = queries[Math.floor(Math.random() * queries.length)];
    return { tracks: await deezerSearch(q, 18) };
  });

/** Dado título + artista, tenta descobrir os links equivalentes em outros serviços. */
export const resolveMusicLinks = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { title: string; artist: string }) => input)
  .handler(async ({ data }) => {
    const q = encodeURIComponent(`${data.title} ${data.artist}`.trim());
    const spotify = await findSpotifyLink(data.title, data.artist);
    return {
      spotify_url: spotify,
      youtube_music_url: `https://music.youtube.com/search?q=${q}`,
      apple_music_url: `https://music.apple.com/br/search?term=${q}`,
      amazon_music_url: `https://music.amazon.com.br/search/${q}`,
      lyrics_url: `https://www.letras.mus.br/?q=${q}`,
      youtube_url: `https://www.youtube.com/results?search_query=${q}`,
    };
  });
