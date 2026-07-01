import { motion } from "framer-motion";
import { Link } from "@tanstack/react-router";
import { Users, Heart, Calendar, TrendingUp, Plus, ArrowUpRight } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

export function AdminDashboard() {
  const { user } = useAuth();
  const name = user?.user_metadata?.full_name?.split(" ")[0] || "Pastor";

  const { data } = useQuery({
    queryKey: ["admin-overview"],
    queryFn: async () => {
      const startMonth = new Date();
      startMonth.setDate(1); startMonth.setHours(0, 0, 0, 0);
      const [profiles, ministries, events, members, upcoming] = await Promise.all([
        supabase.from("profiles").select("id", { count: "exact", head: true }),
        supabase.from("ministries").select("id, name, emoji"),
        supabase.from("events").select("id", { count: "exact", head: true }).gte("starts_at", startMonth.toISOString()),
        supabase.from("ministry_members").select("ministry_id"),
        supabase.from("events").select("id, title, starts_at").gte("starts_at", new Date().toISOString()).order("starts_at").limit(1),
      ]);
      const membersByMin = new Map<string, number>();
      (members.data ?? []).forEach((m) => membersByMin.set(m.ministry_id, (membersByMin.get(m.ministry_id) ?? 0) + 1));
      return {
        totalProfiles: profiles.count ?? 0,
        ministries: (ministries.data ?? []).map((m) => ({ ...m, members: membersByMin.get(m.id) ?? 0 })),
        eventsThisMonth: events.count ?? 0,
        nextEvent: upcoming.data?.[0] ?? null,
      };
    },
  });

  const stats = [
    { label: "Voluntários cadastrados", value: data?.totalProfiles ?? 0, icon: Users },
    { label: "Ministérios", value: data?.ministries.length ?? 0, icon: Heart },
    { label: "Eventos no mês", value: data?.eventsThisMonth ?? 0, icon: Calendar },
    { label: "Igreja", value: "14ª IPR", icon: TrendingUp },
  ];

  return (
    <div className="space-y-8">
      <div className="flex items-end justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">Painel administrativo</div>
          <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">Olá, {name} 👋</h1>
          <p className="mt-1 text-muted-foreground">Visão geral dos ministérios da 14ª IPR.</p>
        </div>
        <Link to="/dashboard/escalas" className="hidden items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-brand-foreground shadow-soft transition-transform hover:scale-105 sm:inline-flex"
          style={{ background: "var(--gradient-brand)" }}>
          <Plus className="h-4 w-4"/> Nova escala
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
            className="rounded-2xl border border-border bg-card p-5 shadow-soft">
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary">
                <s.icon className="h-5 w-5 text-brand"/>
              </div>
            </div>
            <div className="mt-3 font-display text-3xl font-bold">{s.value}</div>
            <div className="text-sm text-muted-foreground">{s.label}</div>
          </motion.div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-6 shadow-soft lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">Ministérios</h2>
            <Link to="/dashboard/ministerios" className="text-xs font-semibold text-brand hover:underline">Ver todos</Link>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {(data?.ministries ?? []).map((m) => (
              <div key={m.id} className="flex items-center gap-4 rounded-xl border border-border p-3 transition-colors hover:bg-muted/50">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary text-xl">{m.emoji}</div>
                <div className="flex-1">
                  <div className="font-semibold">{m.name}</div>
                  <div className="text-xs text-muted-foreground">{m.members} voluntário{m.members === 1 ? "" : "s"}</div>
                </div>
              </div>
            ))}
            {data && data.ministries.length === 0 && (
              <p className="col-span-full text-sm text-muted-foreground">Nenhum ministério ainda. <Link to="/dashboard/ministerios" className="text-brand hover:underline">Criar agora</Link>.</p>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-border p-6 text-primary-foreground shadow-soft" style={{ background: "var(--gradient-hero)" }}>
            <div className="text-xs font-semibold uppercase tracking-widest opacity-75">Próximo evento</div>
            <div className="mt-2 font-display text-2xl font-bold">
              {data?.nextEvent ? new Date(data.nextEvent.starts_at).toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "short" }) : "Nenhum agendado"}
            </div>
            <div className="mt-1 text-sm opacity-80">{data?.nextEvent?.title ?? "Crie um evento em Escalas"}</div>
            <Link to="/dashboard/escalas" className="mt-4 flex items-center justify-between text-sm">
              <span>Abrir escalas</span><ArrowUpRight className="h-4 w-4"/>
            </Link>
          </div>

          <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
            <h3 className="font-display text-sm font-bold">Atalhos</h3>
            <div className="mt-3 space-y-2 text-sm">
              <ShortcutLink to="/dashboard/escalas" label="Criar novo evento"/>
              <ShortcutLink to="/dashboard/escalas" label="Gerar escala automática"/>
              <ShortcutLink to="/dashboard/comunicados" label="Enviar comunicado"/>
              <ShortcutLink to="/dashboard/voluntarios" label="Convidar voluntário"/>
              <ShortcutLink to="/dashboard/mensagens" label="Mensagens da equipe"/>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ShortcutLink({ to, label }: { to: string; label: string }) {
  return (
    <Link to={to} className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left transition-colors hover:bg-muted">
      {label}<ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground"/>
    </Link>
  );
}
