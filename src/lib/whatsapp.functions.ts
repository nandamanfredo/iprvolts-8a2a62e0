import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

const RecipientSchema = z.object({
  to: z.string().min(10), // E.164 sem "+"
  variables: z.array(z.string()).min(1).max(10),
});

const InputSchema = z.object({
  templateName: z.string().min(1),
  languageCode: z.string().default("pt_BR"),
  recipients: z
    .array(
      RecipientSchema.extend({
        assignmentId: z.string().uuid().nullable().optional(),
        userId: z.string().uuid().nullable().optional(),
      }),
    )
    .min(1)
    .max(200),
});

type SendResult = {
  to: string;
  ok: boolean;
  messageId?: string;
  error?: string;
};

export const sendWhatsAppTemplate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => InputSchema.parse(data))
  .handler(async ({ data, context }) => {
    const token = process.env.WHATSAPP_ACCESS_TOKEN;
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;

    if (!token || !phoneNumberId) {
      throw new Error(
        "WhatsApp não configurado. Adicione WHATSAPP_ACCESS_TOKEN e WHATSAPP_PHONE_NUMBER_ID.",
      );
    }

    // Permissão: admin ou líder (has_role foi movido para schema privado)
    const { data: roles } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId);
    const roleSet = new Set((roles ?? []).map((r) => r.role));
    if (!roleSet.has("admin") && !roleSet.has("lider")) {
      throw new Error("Sem permissão para enviar mensagens.");
    }


    const url = `https://graph.facebook.com/v20.0/${phoneNumberId}/messages`;
    const results: SendResult[] = [];

    for (const r of data.recipients) {
      const body = {
        messaging_product: "whatsapp",
        to: r.to,
        type: "template",
        template: {
          name: data.templateName,
          language: { code: data.languageCode },
          components: [
            {
              type: "body",
              parameters: r.variables.map((v) => ({ type: "text", text: v })),
            },
          ],
        },
      };

      try {
        const resp = await fetch(url, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(body),
        });
        const json: any = await resp.json();
        if (!resp.ok) {
          const errMsg =
            json?.error?.message || json?.error?.error_user_msg || `HTTP ${resp.status}`;
          results.push({ to: r.to, ok: false, error: errMsg });
          await context.supabase.from("whatsapp_messages").insert({
            to_phone: r.to,
            body: JSON.stringify(body.template),
            status: "failed",
            error: errMsg,
            user_id: r.userId ?? null,
            related_assignment_id: r.assignmentId ?? null,
          });
        } else {
          const mid = json?.messages?.[0]?.id as string | undefined;
          results.push({ to: r.to, ok: true, messageId: mid });
          await context.supabase.from("whatsapp_messages").insert({
            to_phone: r.to,
            body: JSON.stringify(body.template),
            status: "sent",
            provider_message_id: mid ?? null,
            user_id: r.userId ?? null,
            related_assignment_id: r.assignmentId ?? null,
          });
        }
      } catch (e: any) {
        results.push({ to: r.to, ok: false, error: e?.message ?? "network error" });
      }
    }

    const sent = results.filter((r) => r.ok).length;
    const failed = results.length - sent;
    return { sent, failed, results };
  });
