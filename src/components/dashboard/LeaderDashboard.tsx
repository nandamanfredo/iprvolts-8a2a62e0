import { motion } from "framer-motion";
import { Users, Calendar, MessageCircle, CheckCircle2, Plus, Clock, MapPin } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

async function fetchLeaderData() {
  const [ev, sc, as, mm] = await Promise.all([
    supabase.from("events").select("id, title, starts_at, location").order("starts_at", { ascending: true }),
    supabase.from("schedules").select("id, event_id, ministry_id"),
    supabase.from("schedule_assignments").select("id, schedule_id, status"),
    supabase.from("ministry_members").select("user_id"),
  ]);
  for (const r of [ev, sc, as, mm]) if (r.error) throw r.error;
  return {
    events: ev.data ?? [],
    schedules: sc.data ?? [],
    assignments: as.data ?? [],
    volunteersCount: new Set((mm.data ?? []).map((m) => m.user_id)).size,
  };
}

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
const fmtTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

export function LeaderDashboard() {
  const { user } = useAuth();
  const name = user?.user_metadata?.full_name?.split(" ")[0] || "Líder";

  const { data, isLoading } = useQuery({ queryKey: ["leader-dashboard"], queryFn: fetchLeaderData });

  const now = Date.now();
  const cutoff = now - 12 * 3600 * 1000;
  const upcomingEvents = (data?.events ?? [])
    .filter((e) => new Date(e.starts_at).getTime() >= cutoff)
    .slice(0, 5);

  const upcomingScheduleIds = new Set(
    (data?.schedules ?? [])
      .filter((s) => upcomingEvents.some((e) => e.id === s.event_id))
      .map((s) => s.id),
  );
  const upcomingAssigns = (data?.assignments ?? []).filter((a) => upcomingScheduleIds.has(a.schedule_id));
  const pendingCount = upcomingAssigns.filter((a) => a.status === "convocado").length;

  const stats = [
    { label: "Voluntários", value: data?.volunteersCount ?? 0, icon: Users },
    { label: "Próximas escalas", value: upcomingEvents.length, icon: Calendar },
    { label: "Confirmações pendentes", value: pendingCount, icon: CheckCircle2 },
  ];

  return (
    <div className="space-y-8">
      <div className="flex items-end justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">Painel do líder</div>
          <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">Olá, {name} 👋</h1>
          <p className="mt-1 text-muted-foreground">Seu ministério em um piscar de olhos.</p>
        </div>
        <Link
          to="/dashboard/escalas"
          className="hidden items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-brand-foreground shadow-soft transition-transform hover:scale-105 sm:inline-flex"
          style={{ background: "var(--gradient-brand)" }}
        >
          <Plus className="h-4 w-4" /> Nova escala
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="rounded-2xl border border-border bg-card p-5 shadow-soft"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary">
              <s.icon className="h-5 w-5 text-brand" />
            </div>
            <div className="mt-3 font-display text-3xl font-bold">{s.value}</div>
            <div className="text-sm text-muted-foreground">{s.label}</div>
          </motion.div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-6 shadow-soft lg:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold">Próximas escalas</h2>
            <Link to="/dashboard/escalas" className="text-xs font-semibold text-brand hover:underline">
              Ver todas
            </Link>
          </div>
          <div className="mt-5 space-y-3">
            {isLoading && (
              <div className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                Carregando...
              </div>
            )}
            {!isLoading && upcomingEvents.length === 0 && (
              <div className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                Nenhum evento futuro. Cadastre um novo na aba Escalas.
              </div>
            )}
            {upcomingEvents.map((e) => {
              const evScheduleIds = (data?.schedules ?? [])
                .filter((s) => s.event_id === e.id)
                .map((s) => s.id);
              const evAssigns = (data?.assignments ?? []).filter((a) =>
                evScheduleIds.includes(a.schedule_id),
              );
              const total = evAssigns.length;
              const confirmed = evAssigns.filter((a) => a.status === "confirmado").length;
              const pct = total ? (confirmed / total) * 100 : 0;
              return (
                <div key={e.id} className="rounded-xl border border-border p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold uppercase tracking-widest text-brand">
                        {fmtDate(e.starts_at)}
                      </div>
                      <div className="truncate font-display text-base font-bold">{e.title}</div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" /> {fmtTime(e.starts_at)}
                        </span>
                        {e.location && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3" /> {e.location}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-display text-lg font-bold">
                        {confirmed}/{total || "—"}
                      </div>
                      <div className="text-[10px] text-muted-foreground">confirmados</div>
                    </div>
                  </div>
                  {total > 0 && (
                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${pct}%`, background: "var(--gradient-brand)" }}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
            <h3 className="font-display text-sm font-bold">Ações rápidas</h3>
            <div className="mt-3 space-y-2 text-sm">
              <Link
                to="/dashboard/escalas"
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 transition-colors hover:bg-muted"
              >
                <Plus className="h-4 w-4 text-brand" /> Criar escala
              </Link>
              <Link
                to="/dashboard/comunicados"
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 transition-colors hover:bg-muted"
              >
                <MessageCircle className="h-4 w-4 text-brand" /> Enviar comunicado
              </Link>
              <Link
                to="/dashboard/voluntarios"
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2 transition-colors hover:bg-muted"
              >
                <Users className="h-4 w-4 text-brand" /> Convidar voluntário
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
