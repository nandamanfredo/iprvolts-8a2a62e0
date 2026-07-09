import { motion } from "framer-motion";
import { Calendar, CheckCircle2, Music, Bell, Clock, MapPin, Check, X as XIcon } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

type MyAssignment = {
  id: string;
  status: "convocado" | "confirmado" | "recusado" | "substituido";
  role_in_schedule: string | null;
  schedule: {
    id: string;
    ministry: { name: string; emoji: string | null; color: string | null } | null;
    event: {
      id: string;
      title: string;
      starts_at: string;
      location: string | null;
    } | null;
  } | null;
};

async function fetchMyAssignments(userId: string) {
  const { data, error } = await supabase
    .from("schedule_assignments")
    .select(
      `id, status, role_in_schedule,
       schedule:schedules(id, ministry:ministries(name, emoji, color), event:events(id, title, starts_at, location))`,
    )
    .eq("user_id", userId);
  if (error) throw error;
  return (data ?? []) as unknown as MyAssignment[];
}

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
const fmtTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

export function VolunteerDashboard() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const name = user?.user_metadata?.full_name?.split(" ")[0] || "Voluntário";

  const { data: assignments = [], isLoading } = useQuery({
    queryKey: ["my-assignments", user?.id],
    queryFn: () => fetchMyAssignments(user!.id),
    enabled: !!user,
  });

  const respond = useMutation({
    mutationFn: async (vars: { id: string; status: "confirmado" | "recusado" }) => {
      const { error } = await supabase
        .from("schedule_assignments")
        .update({ status: vars.status, responded_at: new Date().toISOString() })
        .eq("id", vars.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["my-assignments"] });
      toast.success("Resposta registrada");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const now = Date.now();
  const upcoming = assignments
    .filter((a) => a.schedule?.event && new Date(a.schedule.event.starts_at).getTime() >= now - 12 * 3600 * 1000)
    .sort(
      (a, b) =>
        new Date(a.schedule!.event!.starts_at).getTime() -
        new Date(b.schedule!.event!.starts_at).getTime(),
    );

  const nextAssignment = upcoming[0];
  const confirmedCount = upcoming.filter((a) => a.status === "confirmado").length;
  const pendingCount = upcoming.filter((a) => a.status === "convocado").length;

  return (
    <div className="space-y-8">
      <div>
        <div className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">Meu painel</div>
        <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">Olá, {name} 👋</h1>
        <p className="mt-1 text-muted-foreground">Bem-vindo(a) ao seu espaço de servir.</p>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl border border-border p-6 text-primary-foreground shadow-elegant sm:p-8"
        style={{ background: "var(--gradient-hero)" }}
      >
        {nextAssignment && nextAssignment.schedule?.event ? (
          <>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-widest opacity-75">Seu próximo evento</div>
                <div className="mt-2 font-display text-3xl font-bold sm:text-4xl">
                  {nextAssignment.schedule.event.title}
                </div>
                <div className="mt-1 text-sm opacity-80">
                  {nextAssignment.schedule.ministry?.name ?? "Ministério"}
                  {nextAssignment.role_in_schedule ? ` · ${nextAssignment.role_in_schedule}` : ""}
                </div>
                {nextAssignment.schedule.event.location && (
                  <div className="mt-1 inline-flex items-center gap-1 text-xs opacity-80">
                    <MapPin className="h-3 w-3" /> {nextAssignment.schedule.event.location}
                  </div>
                )}
              </div>
              <div className="text-right">
                <div className="font-display text-4xl font-bold">
                  {fmtTime(nextAssignment.schedule.event.starts_at)}
                </div>
                <div className="text-xs opacity-75">{fmtDate(nextAssignment.schedule.event.starts_at)}</div>
              </div>
            </div>

            {nextAssignment.status === "convocado" && (
              <div className="mt-6 flex flex-wrap gap-2">
                <button
                  onClick={() => respond.mutate({ id: nextAssignment.id, status: "recusado" })}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-4 py-2 text-sm font-semibold backdrop-blur transition-colors hover:bg-white/25"
                >
                  <XIcon className="h-4 w-4" /> Não posso
                </button>
                <button
                  onClick={() => respond.mutate({ id: nextAssignment.id, status: "confirmado" })}
                  className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold text-brand-foreground shadow-brand transition-transform hover:scale-105"
                  style={{ background: "var(--gradient-brand)" }}
                >
                  <Check className="h-4 w-4" /> Confirmar presença
                </button>
              </div>
            )}
            {nextAssignment.status === "confirmado" && (
              <div className="mt-6 inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-4 py-2 text-sm font-semibold backdrop-blur">
                <CheckCircle2 className="h-4 w-4" /> Presença confirmada
              </div>
            )}
          </>
        ) : (
          <div>
            <div className="text-xs font-semibold uppercase tracking-widest opacity-75">Seu próximo evento</div>
            <div className="mt-2 font-display text-3xl font-bold sm:text-4xl">
              {isLoading ? "Carregando..." : "Nenhuma escala futura"}
            </div>
            <div className="mt-1 text-sm opacity-80">
              Quando você for escalado, sua próxima escala aparecerá aqui.
            </div>
          </div>
        )}
      </motion.div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "Escalas futuras", value: upcoming.length, icon: Calendar },
          { label: "Confirmadas", value: confirmedCount, icon: CheckCircle2 },
          { label: "Pendentes", value: pendingCount, icon: Music },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl border border-border bg-card p-5 shadow-soft">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary">
              <s.icon className="h-5 w-5 text-brand" />
            </div>
            <div className="mt-3 font-display text-3xl font-bold">{s.value}</div>
            <div className="text-sm text-muted-foreground">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-6 shadow-soft lg:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold">Minhas próximas escalas</h2>
            <Link
              to="/dashboard/escalas"
              className="text-xs font-semibold text-brand hover:underline"
            >
              Ver todas
            </Link>
          </div>

          <div className="mt-4 space-y-3">
            {upcoming.length > 0 ? (
              upcoming.slice(0, 6).map((a) => {
                const ev = a.schedule!.event!;
                const min = a.schedule!.ministry;
                return (
                  <div
                    key={a.id}
                    className="flex items-center gap-4 rounded-xl border border-border p-4"
                  >
                    <div className="flex h-12 w-12 flex-col items-center justify-center rounded-xl bg-secondary text-center">
                      <div className="text-[9px] uppercase tracking-widest text-muted-foreground">
                        {fmtDate(ev.starts_at).split(" ")[1]}
                      </div>
                      <div className="font-display text-base font-bold leading-none">
                        {fmtDate(ev.starts_at).split(" ")[0]}
                      </div>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="truncate font-semibold">{ev.title}</div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                        <span>
                          {min?.emoji ?? "✨"} {min?.name ?? "—"}
                        </span>
                        {a.role_in_schedule && <span>· {a.role_in_schedule}</span>}
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" /> {fmtTime(ev.starts_at)}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-widest shrink-0 ${
                        a.status === "confirmado"
                          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : a.status === "recusado"
                            ? "bg-red-500/15 text-red-700 dark:text-red-300"
                            : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                      }`}
                    >
                      {a.status === "confirmado"
                        ? "Confirmado"
                        : a.status === "recusado"
                          ? "Recusou"
                          : "Pendente"}
                    </span>
                  </div>
                );
              })
            ) : (
              <div className="rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground">
                {isLoading ? "Carregando..." : "Você ainda não possui escalas futuras."}
              </div>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-6 shadow-soft">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-brand" />
            <h2 className="font-display text-base font-bold">Avisos</h2>
          </div>

          <div className="mt-4 space-y-3 text-sm">
            <div className="rounded-lg border border-border p-3 text-muted-foreground">
              Nenhum aviso no momento.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
