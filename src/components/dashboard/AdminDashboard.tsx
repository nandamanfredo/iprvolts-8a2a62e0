import { motion } from "framer-motion";
import { Users, Heart, Calendar, TrendingUp, Plus, ArrowUpRight } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

export function AdminDashboard() {
  const { user } = useAuth();
  const name = user?.user_metadata?.full_name?.split(" ")[0] || "Pastor";

  const stats = [
    { label: "Voluntários ativos", value: "248", trend: "+12%", icon: Users },
    { label: "Ministérios", value: "6", trend: "100% ativos", icon: Heart },
    { label: "Escalas no mês", value: "32", trend: "+4", icon: Calendar },
    { label: "Engajamento", value: "8.7", trend: "+0.6", icon: TrendingUp },
  ];

  const ministries = [
    { name: "Louvor", emoji: "🎵", members: 28, growth: "+3" },
    { name: "Mídia", emoji: "📷", members: 18, growth: "+2" },
    { name: "Infantil", emoji: "👶", members: 35, growth: "+5" },
    { name: "Recepção", emoji: "🤝", members: 24, growth: "+1" },
    { name: "Intercessão", emoji: "🙏", members: 16, growth: "0" },
    { name: "Acolhimento", emoji: "❤️", members: 22, growth: "+2" },
  ];

  return (
    <div className="space-y-8">
      <div className="flex items-end justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">Painel administrativo</div>
          <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">Olá, {name} 👋</h1>
          <p className="mt-1 text-muted-foreground">Visão geral dos ministérios da 14ª IPR.</p>
        </div>
        <button className="hidden items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-brand-foreground shadow-soft transition-transform hover:scale-105 sm:inline-flex"
          style={{ background: "var(--gradient-brand)" }}>
          <Plus className="h-4 w-4" /> Nova escala
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s, i) => (
          <motion.div key={s.label}
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
            className="rounded-2xl border border-border bg-card p-5 shadow-soft">
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary">
                <s.icon className="h-5 w-5 text-brand" />
              </div>
              <span className="text-xs font-semibold text-brand">{s.trend}</span>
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
            <button className="text-xs font-semibold text-brand hover:underline">Ver todos</button>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {ministries.map((m) => (
              <div key={m.name} className="flex items-center gap-4 rounded-xl border border-border p-3 transition-colors hover:bg-muted/50">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary text-xl">{m.emoji}</div>
                <div className="flex-1">
                  <div className="font-semibold">{m.name}</div>
                  <div className="text-xs text-muted-foreground">{m.members} voluntários</div>
                </div>
                <div className="text-xs font-semibold text-brand">{m.growth}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-border p-6 text-primary-foreground shadow-soft"
            style={{ background: "var(--gradient-hero)" }}>
            <div className="text-xs font-semibold uppercase tracking-widest opacity-75">Próximo culto</div>
            <div className="mt-2 font-display text-2xl font-bold">Domingo · 22 Jun</div>
            <div className="mt-1 text-sm opacity-80">19h · Culto da Noite</div>
            <div className="mt-4 flex items-center justify-between text-sm">
              <span>32 voluntários escalados</span>
              <ArrowUpRight className="h-4 w-4" />
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
            <h3 className="font-display text-sm font-bold">Atalhos</h3>
            <div className="mt-3 space-y-2 text-sm">
              {["Criar novo evento", "Gerar escala automática", "Enviar comunicado", "Convidar voluntário"].map(a => (
                <button key={a} className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left transition-colors hover:bg-muted">
                  {a}<ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
