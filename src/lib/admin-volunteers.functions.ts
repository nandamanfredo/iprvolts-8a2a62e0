import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const schema = z.object({
  full_name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(255),
  password: z.string().min(6).max(72),
  phone: z.string().trim().max(40).optional().nullable(),
  role: z.enum(["admin", "lider", "voluntario"]).default("voluntario"),
  ministries: z
    .array(
      z.object({
        ministry_id: z.string().uuid(),
        position_id: z.string().uuid().nullable().optional(),
        is_fixed: z.boolean().optional(),
      }),
    )
    .default([]),
});

export const createVolunteer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => schema.parse(d))
  .handler(async ({ data, context }) => {
    // Only admins
    const { data: roles, error: rolesErr } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId);
    if (rolesErr) throw new Error(rolesErr.message);
    if (!roles?.some((r) => r.role === "admin")) {
      throw new Error("Apenas administradores podem cadastrar voluntários.");
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: created, error: createErr } = await supabaseAdmin.auth.admin.createUser({
      email: data.email,
      password: data.password,
      email_confirm: true,
      user_metadata: { full_name: data.full_name },
    });
    if (createErr) throw new Error(createErr.message);
    const uid = created.user!.id;

    // handle_new_user trigger created profile + role(voluntario). Update fields.
    const phone = data.phone?.trim() || null;
    const { error: pErr } = await supabaseAdmin
      .from("profiles")
      .update({ full_name: data.full_name, phone, whatsapp: phone })
      .eq("id", uid);
    if (pErr) throw new Error(pErr.message);

    if (data.role !== "voluntario") {
      await supabaseAdmin.from("user_roles").delete().eq("user_id", uid);
      const { error: rErr } = await supabaseAdmin
        .from("user_roles")
        .insert({ user_id: uid, role: data.role });
      if (rErr) throw new Error(rErr.message);
    }

    if (data.ministries.length > 0) {
      const { error: mErr } = await supabaseAdmin.from("ministry_members").insert(
        data.ministries.map((m) => ({
          user_id: uid,
          ministry_id: m.ministry_id,
          position_id: m.position_id ?? null,
          is_fixed: m.is_fixed ?? false,
        })),
      );
      if (mErr) throw new Error(mErr.message);
    }

    return { id: uid };
  });
