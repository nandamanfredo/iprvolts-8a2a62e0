import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Usa Lovable AI (Gemini Pro) para buscar cifra completa de uma música cristã brasileira.
 * Formato inline: [C]Letra da mú[G]sica  — mesmo estilo do Cifra Club.
 */
export const importSongFromAI = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { title: string; artist?: string; youtubeUrl?: string }) => input)
  .handler(async ({ data }) => {
    const key = process.env.LOVABLE_API_KEY;
    if (!key) throw new Error("LOVABLE_API_KEY ausente");

    const query = `${data.title}${data.artist ? " - " + data.artist : ""}`;

    const sys = `Você é um cifrador profissional de músicas cristãs brasileiras (louvor/gospel), especialista em transcrever cifras no formato padrão do Cifra Club.

REGRAS OBRIGATÓRIAS:
1. Use SEMPRE cifras cristãs conhecidas e populares. Se a música existir no Cifra Club, use a versão mais popular (mais votada).
2. Não invente acordes. Se não souber com certeza, retorne "chords" vazio e "lyrics" completa.
3. Cifra em formato INLINE: [Acorde]sílaba, exatamente como no Cifra Club. Exemplo:
   [G]Grande é o [D]Senhor e mui [Em]digno de lou[C]vor
4. Marque seções entre chaves antes de cada bloco: {Intro}, {Verso 1}, {Refrão}, {Ponte}, {Solo}, {Final}
5. Preserve quebras de linha originais da música.
6. Use notação BR: Dó=C, Ré=D, Mi=E, Fá=F, Sol=G, Lá=A, Si=B. Acordes menores com "m" minúsculo (Am, Em).
7. Tom original: use o tom REAL da gravação principal.

Responda APENAS com JSON válido (sem markdown, sem \`\`\`), formato:
{
  "title": "nome da música",
  "artist": "artista",
  "original_key": "G",
  "bpm": 72,
  "lyrics": "letra completa com quebras \\n",
  "chords": "cifra completa inline no formato acima"
}`;

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-pro",
        messages: [
          { role: "system", content: sys },
          { role: "user", content: `Traga a cifra completa desta música cristã brasileira:\n\nMúsica: ${query}${data.youtubeUrl ? "\nReferência YouTube: " + data.youtubeUrl : ""}\n\nBusque a versão mais popular do Cifra Club. Retorne SOMENTE o JSON.` },
        ],
        response_format: { type: "json_object" },
        temperature: 0.2,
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
