import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function getToken() {
  const id = process.env.SPOTIFY_CLIENT_ID;
  const secret = process.env.SPOTIFY_CLIENT_SECRET;
  if (!id || !secret) throw new Error("Credenciais do Spotify não configuradas");
  const basic = Buffer.from(`${id}:${secret}`).toString("base64");
  const r = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });
  if (!r.ok) throw new Error(`Spotify auth ${r.status}`);
  const j = await r.json();
  return j.access_token as string;
}

function extractPlaylistId(input: string): string | null {
  const s = input.trim();
  const m = s.match(/playlist[/:]([a-zA-Z0-9]+)/);
  if (m) return m[1];
  if (/^[a-zA-Z0-9]{20,}$/.test(s)) return s;
  return null;
}

export const importSpotifyPlaylist = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { url: string }) => input)
  .handler(async ({ data }) => {
    const id = extractPlaylistId(data.url);
    if (!id) throw new Error("Link de playlist inválido");
    const token = await getToken();

    const tracks: { id: string; title: string; artist: string; duration_ms: number }[] = [];
    let url:
      | string
      | null = `https://api.spotify.com/v1/playlists/${id}/tracks?fields=next,items(track(id,name,artists(name),duration_ms))&limit=100`;
    while (url) {
      const r = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
      if (r.status === 404) throw new Error("Playlist não encontrada (deve ser pública)");
      if (!r.ok) throw new Error(`Spotify ${r.status}`);
      const j: any = await r.json();
      for (const it of j.items ?? []) {
        const t = it?.track;
        if (!t?.id || !t?.name) continue;
        tracks.push({
          id: t.id,
          title: t.name,
          artist: (t.artists ?? []).map((a: any) => a.name).filter(Boolean).join(", "),
          duration_ms: t.duration_ms ?? 0,
        });
      }
      url = j.next ?? null;
    }
    return { tracks };
  });
