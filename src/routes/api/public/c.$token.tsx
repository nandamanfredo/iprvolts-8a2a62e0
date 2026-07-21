import { createFileRoute } from "@tanstack/react-router";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function shell(title: string, inner: string) {
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${title} — 14ª IPR</title><style>*{box-sizing:border-box}body{margin:0;font-family:-apple-system,BlinkMacSystemFont,system-ui,'Segoe UI',sans-serif;background:linear-gradient(135deg,#f8fafc 0%,#e0f2fe 100%);color:#0f172a;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px}.card{background:#fff;border-radius:20px;padding:40px 32px;box-shadow:0 10px 40px rgba(0,0,0,.08);max-width:440px;width:100%;text-align:center}.dot{width:72px;height:72px;border-radius:50%;margin:0 auto 20px;display:flex;align-items:center;justify-content:center;color:#fff;font-size:36px;font-weight:700}.ok{background:#059669}.warn{background:#f59e0b}.err{background:#dc2626}.info{background:#0ea5e9}h1{margin:0 0 12px;font-size:22px;font-weight:700}p{margin:0 0 8px;color:#475569;line-height:1.5}.evt{margin:16px 0 24px;padding:14px;background:#f1f5f9;border-radius:12px;font-size:14px;color:#0f172a;text-align:left}.evt b{display:block;font-size:16px;margin-bottom:4px}.row{display:flex;gap:10px;margin-top:8px}button{flex:1;padding:14px;border:0;border-radius:12px;font-size:15px;font-weight:600;cursor:pointer;font-family:inherit}.btn-yes{background:#059669;color:#fff}.btn-no{background:#f1f5f9;color:#dc2626}.foot{margin-top:24px;font-size:12px;color:#94a3b8;text-transform:uppercase;letter-spacing:.15em}</style></head><body><div class="card">${inner}<div class="foot">14ª Igreja Presbiteriana</div></div></body></html>`;
}

function result(title: string, body: string, kind: "ok" | "err" | "warn") {
  const glyph = kind === "ok" ? "✓" : kind === "warn" ? "–" : "!";
  const html = shell(title, `<div class="dot ${kind}">${glyph}</div><h1>${title}</h1><p>${body}</p>`);
  return new Response(html, {
    status: 200,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
  });
}

export const Route = createFileRoute("/api/public/c/$token")({
  server: {
    handlers: {
      // GET: mostra tela com botões (não confirma automaticamente)
      GET: async ({ params, request }) => {
        if (!UUID_RE.test(params.token)) {
          return result("Link inválido", "Este link não é válido. Fale com seu líder.", "err");
        }
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        const { data: row } = await supabaseAdmin
          .from("schedule_assignments")
          .select(
            "id, status, ministry_positions(name), schedules(ministries(name), events(title, starts_at, location))",
          )
          .eq("confirm_token", params.token)
          .maybeSingle();

        if (!row) {
          return result("Não encontrado", "Não conseguimos localizar sua convocação.", "err");
        }

        const sched: any = (row as any).schedules ?? {};
        const ev = sched.events ?? {};
        const min = sched.ministries ?? {};
        const pos = (row as any).ministry_positions?.name as string | undefined;
        const dateStr = ev.starts_at
          ? new Date(ev.starts_at).toLocaleString("pt-BR", {
              weekday: "long",
              day: "2-digit",
              month: "long",
              hour: "2-digit",
              minute: "2-digit",
              timeZone: "America/Sao_Paulo",
            })
          : "";

        const evtBlock = `<div class="evt"><b>${escapeHtml(ev.title ?? "Evento")}</b>${dateStr ? `📅 ${escapeHtml(dateStr)}<br>` : ""}${ev.location ? `📍 ${escapeHtml(ev.location)}<br>` : ""}⛪ ${escapeHtml(min.name ?? "-")}${pos ? ` · ${escapeHtml(pos)}` : ""}</div>`;

        if (row.status === "confirmado") {
          return new Response(
            shell(
              "Já confirmado",
              `<div class="dot ok">✓</div><h1>Presença já confirmada</h1><p>Obrigado! Sua presença está registrada.</p>${evtBlock}<form method="POST"><input type="hidden" name="action" value="decline"><button class="btn-no" type="submit">Não vou poder ir</button></form>`,
            ),
            { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } },
          );
        }
        if (row.status === "recusado") {
          return new Response(
            shell(
              "Recusa registrada",
              `<div class="dot warn">–</div><h1>Você marcou que não pode ir</h1><p>Se mudou de ideia, confirme abaixo.</p>${evtBlock}<form method="POST"><input type="hidden" name="action" value="confirm"><button class="btn-yes" type="submit">Confirmar presença</button></form>`,
            ),
            { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } },
          );
        }

        const html = shell(
          "Confirmar presença",
          `<div class="dot info">?</div><h1>Confirmar presença?</h1><p>Você foi convocado(a) para:</p>${evtBlock}<form method="POST"><div class="row"><button class="btn-yes" name="action" value="confirm" type="submit">✓ Confirmar</button><button class="btn-no" name="action" value="decline" type="submit">✗ Não posso</button></div></form>`,
        );
        return new Response(html, {
          headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
        });
      },

      // POST: aplica a ação (confirmar/recusar) somente após clique
      POST: async ({ params, request }) => {
        if (!UUID_RE.test(params.token)) {
          return result("Link inválido", "Este link não é válido.", "err");
        }
        const form = await request.formData();
        const action = String(form.get("action") ?? "");
        const newStatus =
          action === "confirm" ? "confirmado" : action === "decline" ? "recusado" : null;
        if (!newStatus) {
          return result("Ação inválida", "Tente novamente.", "err");
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: row } = await supabaseAdmin
          .from("schedule_assignments")
          .select("id")
          .eq("confirm_token", params.token)
          .maybeSingle();
        if (!row) return result("Não encontrado", "Convocação não localizada.", "err");

        const { error: updErr } = await supabaseAdmin
          .from("schedule_assignments")
          .update({ status: newStatus })
          .eq("id", row.id);
        if (updErr) return result("Erro ao salvar", "Tente novamente em instantes.", "err");

        if (newStatus === "confirmado") {
          return result("Presença confirmada! 🎉", "Sua presença foi registrada. Deus abençoe seu serviço!", "ok");
        }
        return result("Recusa registrada", "Avisamos o líder. Obrigado por responder!", "warn");
      },
    },
  },
});

function escapeHtml(s: string) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
