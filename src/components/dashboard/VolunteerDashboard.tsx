import { motion } from "framer-motion";
import { Calendar, CheckCircle2, Music, Bell } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

export function VolunteerDashboard() {
  const { user } = useAuth();
  const name = user?.user_metadata?.full_name?.split(" ")[0] || "Voluntário";

  const schedules = [
    { date: "22 Jun", title: "Culto de Domingo", time: "10:00", ministry: "Louvor", role: "Cantor", status: "pending" },
    { date: "26 Jun", title: "Ensaio de Louvor", time: "20:00", ministry: "Louvor", role: "Cantor", status: "confirmed" },
    { date: "06 Jul", title: "Culto de Domingo", time: "19:00", ministry: "Louvor", role: "Cantor", status: "confirmed" },
  ];

  return (
    <div className="space-y-8">
      <div>
        <div className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">Meu painel</div>
        <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">Olá, {name} 👋</h1>
        <p className="mt-1 text-muted-foreground">Bem-vindo(a) ao seu espaço de servir.</p>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl border border-border p-6 text-primary-foreground shadow-elegant sm:p-8"
        style={{ background: "var(--gradient-hero)" }}
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-widest opacity-75">Seu próximo evento</div>
            <div className="mt-2 font-display text-3xl font-bold sm:text-4xl">Culto de Domingo</div>
            <div className="mt-1 text-sm opacity-80">22 de junho · Ministério de Louvor · Cantor</div>
          </div>
          <div className="text-right">
            <div className="font-display text-4xl font-bold">10:00</div>
            <div className="text-xs opacity-75">Dom · 22 Jun</div>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap gap-2">
          <button className="rounded-xl bg-white/15 px-4 py-2 text-sm font-semibold backdrop-blur transition-colors hover:bg-white/25">
            Preciso trocar
          </button>
          <button className="rounded-xl px-4 py-2 text-sm font-semibold text-brand-foreground shadow-brand transition-transform hover:scale-105"
            style={{ background: "var(--gradient-brand)" }}>
            Confirmar presença
          </button>
        </div>
      </motion.div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "Escalas no mês", value: "4", icon: Calendar },
          { label: "Confirmadas", value: "3", icon: CheckCircle2 },
          { label: "Pontos", value: "120", icon: Music },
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
          <h2 className="font-display text-lg font-bold">Minhas próximas escalas</h2>
          <div className="mt-4 space-y-3">
            {schedules.map((s) => (
              <div key={s.title + s.date} className="flex items-center gap-4 rounded-xl border border-border p-4">
                <div className="flex h-12 w-12 flex-col items-center justify-center rounded-xl bg-secondary text-center">
                  <div className="text-[9px] uppercase tracking-widest text-muted-foreground">{s.date.split(" ")[1]}</div>
                  <div className="font-display text-base font-bold leading-none">{s.date.split(" ")[0]}</div>
                </div>
                <div className="flex-1">
                  <div className="font-semibold">{s.title}</div>
                  <div className="text-xs text-muted-foreground">{s.ministry} · {s.role} · {s.time}</div>
                </div>
                <span className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-widest ${s.status === "confirmed" ? "bg-primary/10 text-primary" : "bg-brand/15 text-brand"}`}>
                  {s.status === "confirmed" ? "Confirmado" : "Pendente"}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-6 shadow-soft">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-brand" />
            <h2 className="font-display text-base font-bold">Avisos</h2>
          </div>
          <div className="mt-4 space-y-3 text-sm">
            <div className="rounded-lg border border-border p-3">
              <div className="font-semibold">Novo repertório disponível</div>
              <div className="text-xs text-muted-foreground">Confira as músicas do próximo culto.</div>
            </div>
            <div className="rounded-lg border border-border p-3">
              <div className="font-semibold">Ensaio remarcado</div>
              <div className="text-xs text-muted-foreground">Quinta às 20h.</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
