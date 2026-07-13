import { createFileRoute } from "@tanstack/react-router";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function page(title: string, body: string, ok: boolean) {
  const color = ok ? "#059669" : "#dc2626";
  const glyph = ok ? "✓" : "!";
  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} — 14ª IPR</title><style>*{box-sizing:border-box}body{margin:0;font-family:-apple-system,BlinkMacSystemFont,system-ui,'Segoe UI',sans-serif;background:linear-gradient(135deg,#f8fafc 0%,#e0f2fe 100%);color:#0f172a;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px}.card{background:#fff;border-radius:20px;padding:40px 32px;box-shadow:0 10px 40px rgba(0,0,0,.08);max-width:420px;width:100%;text-align:center}.dot{width:72px;height:72px;border-radius:50%;background:${color};margin:0 auto 20px;display:flex;align-items:center;justify-content:center;color:#fff;font-size:36px;font-weight:700}h1{margin:0 0 12px;font-size:22px;font-weight:700}p{margin:0;color:#64748b;line-height:1.5}.foot{margin-top:24px;font-size:12px;color:#94a3b8;text-transform:uppercase;letter-spacing:.15em}</style></head><body><div class="card"><div class="dot">${glyph}</div><h1>${title}</h1><p>${body}</p><div class="foot">14ª Igreja Presbiteriana</div></div></body></html>`;
  return new Response(html, {
    status: 200,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
  });
}

export const Route = createFileRoute("/api/public/c/$token")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        if (!UUID_RE.test(params.token)) {
          return page("Link inválido", "Este link de confirmação não é válido. Fale com seu líder.", false);
        }
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        const { data: existing, error: fetchErr } = await supabaseAdmin
          .from("schedule_assignments")
          .select("id, status")
          .eq("confirm_token", params.token)
          .maybeSingle();

        if (fetchErr || !existing) {
          return page("Não encontrado", "Não conseguimos localizar sua convocação. Fale com seu líder.", false);
        }

        if (existing.status === "confirmado") {
          return page("Presença já confirmada!", "Obrigado — sua presença já estava registrada. Nos vemos no evento! 🙌", true);
        }

        const { error: updErr } = await supabaseAdmin
          .from("schedule_assignments")
          .update({ status: "confirmado" })
          .eq("id", existing.id);

        if (updErr) {
          return page("Erro ao confirmar", "Tente novamente em instantes ou fale com seu líder.", false);
        }

        return page("Presença confirmada! 🎉", "Sua presença foi registrada. Deus abençoe seu serviço!", true);
      },
    },
  },
});
