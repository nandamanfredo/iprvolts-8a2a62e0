import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Uses Lovable AI to fetch lyrics + chord chart + key for a song.
 * Returns markdown-ish chord chart with chord names above lyric lines.
 */
export const importSongFromAI = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { title: string; artist?: string; youtubeUrl?: string }) => input)
  .handler(async ({ data }) => {
    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("LOVABLE_API_KEY ausente");

    const query = `${data.title}${data.artist ? " - " + data.artist : ""}`;
    const sys = `Você é um especialista em música cristã/gospel brasileira. Para a música solicitada, devolva um JSON com:
{
  "title": string,
  "artist": string,
  "original_key": string (ex: "G", "C#m"),
  "bpm": number | null,
  "lyrics": string (letra completa formatada com seções [Verso 1], [Refrão] etc),
  "chords": string (cifra COMPLETA no formato texto: linhas de acordes ACIMA das linhas de letra correspondentes, separando seções com [Verso], [Refrão], [Ponte] etc)
}
Use os acordes mais comuns na prática. Se não souber, responda com o melhor palpite. SOMENTE JSON, sem markdown.`;

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: sys },
          { role: "user", content: `Música: ${query}${data.youtubeUrl ? "\nYouTube: " + data.youtubeUrl : ""}` },
        ],
        response_format: { type: "json_object" },
      }),
    });

    if (res.status === 429) throw new Error("Limite de requisições da IA atingido. Aguarde alguns instantes.");
    if (res.status === 402) throw new Error("Créditos de IA esgotados. Adicione créditos no workspace.");
    if (!res.ok) throw new Error(`IA respondeu ${res.status}`);

    const json = await res.json();
    const content = json?.choices?.[0]?.message?.content ?? "{}";
    try {
      const parsed = JSON.parse(content);
      return {
        title: String(parsed.title ?? data.title),
        artist: String(parsed.artist ?? data.artist ?? ""),
        original_key: parsed.original_key ?? null,
        bpm: typeof parsed.bpm === "number" ? parsed.bpm : null,
        lyrics: String(parsed.lyrics ?? ""),
        chords: String(parsed.chords ?? ""),
      };
    } catch {
      throw new Error("Resposta da IA inválida");
    }
  });
