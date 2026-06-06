import { motion } from "framer-motion";
import { Users, Calendar, MessageCircle, CheckCircle2, Plus } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

export function LeaderDashboard() {
  const { user } = useAuth();
  const name = user?.user_metadata?.full_name?.split(" ")[0] || "Líder";

  const upcoming = [
    { date: "22 Jun", title: "Culto de Domingo", time: "10:00", confirmed: 12, total: 14 },
    { date: "26 Jun", title: "Ensaio de Louvor", time: "20:00", confirmed: 8, total: 10 },
    { date: "29 Jun", title: "Culto de Domingo", time: "19:00", confirmed: 9, total: 14 },
  ];

  return (
    <div className="space-y-8">
      <div className="flex items-end justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">Painel do líder</div>
          <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">Olá, {name} 👋</h1>
          <p className="mt-1 text-muted-foreground">Seu ministério em um piscar de olhos.</p>
        </div>
        <button className="hidden items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-brand-foreground shadow-soft transition-transform hover:scale-105 sm:inline-flex"
          style={{ background: "var(--gradient-brand)" }}>
          <Plus className="h-4 w-4" /> Nova escala
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "Voluntários", value: "28", icon: Users },
          { label: "Próximas escalas", value: "5", icon: Calendar },
          { label: "Confirmações pendentes", value: "4", icon: CheckCircle2 },
        ].map((s, i) => (
          <motion.div key={s.label}
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
            className="rounded-2xl border border-border bg-card p-5 shadow-soft">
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
          <h2 className="font-display text-lg font-bold">Próximas escalas</h2>
          <div className="mt-5 space-y-3">
            {upcoming.map((e) => {
              const pct = (e.confirmed / e.total) * 100;
              return (
                <div key={e.title + e.date} className="rounded-xl border border-border p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-widest text-brand">{e.date}</div>
                      <div className="font-display text-base font-bold">{e.title}</div>
                      <div className="text-xs text-muted-foreground">{e.time}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-display text-lg font-bold">{e.confirmed}/{e.total}</div>
                      <div className="text-[10px] text-muted-foreground">confirmados</div>
                    </div>
                  </div>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full" style={{ width: `${pct}%`, background: "var(--gradient-brand)" }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
            <h3 className="font-display text-sm font-bold">Ações rápidas</h3>
            <div className="mt-3 space-y-2 text-sm">
              <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2 transition-colors hover:bg-muted">
                <Plus className="h-4 w-4 text-brand" /> Criar escala
              </button>
              <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2 transition-colors hover:bg-muted">
                <MessageCircle className="h-4 w-4 text-brand" /> Enviar comunicado
              </button>
              <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2 transition-colors hover:bg-muted">
                <Users className="h-4 w-4 text-brand" /> Convidar voluntário
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
