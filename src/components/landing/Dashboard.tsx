import { motion } from "framer-motion";
import { TrendingUp, Users, Calendar, Heart } from "lucide-react";

const stats = [
  { label: "Voluntários ativos", value: "248", trend: "+12%", icon: Users },
  { label: "Escalas no mês", value: "96%", trend: "+4%", icon: Calendar },
  { label: "Engajamento", value: "8.7", trend: "+0.6", icon: Heart },
  { label: "Crescimento", value: "+18", trend: "novos", icon: TrendingUp },
];

const bars = [
  { name: "Louvor", value: 92 },
  { name: "Mídia", value: 78 },
  { name: "Infantil", value: 88 },
  { name: "Recepção", value: 71 },
  { name: "Intercessão", value: 84 },
  { name: "Acolhimento", value: 80 },
];

export function DashboardPreview() {
  return (
    <section className="py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-6">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">Dashboard</div>
            <h2 className="mt-3 font-display text-4xl font-bold sm:text-5xl text-balance">
              Saúde do ministério num só painel
            </h2>
            <p className="mt-4 text-muted-foreground">
              Acompanhe voluntários ativos, participação por ministério, presença e engajamento em tempo real.
              Decisões pastorais baseadas em dados — sem precisar abrir planilha.
            </p>
            <ul className="mt-6 space-y-3 text-sm">
              {[
                "Total de voluntários e novos cadastros",
                "Presença e taxa de confirmação",
                "Participação por ministério",
                "Alertas de voluntários ausentes",
              ].map(item => (
                <li key={item} className="flex items-center gap-3">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full text-brand-foreground"
                    style={{ background: "var(--gradient-brand)" }}>
                    <svg className="h-3 w-3" viewBox="0 0 12 12" fill="none"><path d="M2 6l3 3 5-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="relative"
          >
            <div className="absolute -inset-6 -z-10 rounded-3xl opacity-50 blur-3xl" style={{ background: "var(--gradient-mesh)" }} />
            <div className="rounded-3xl border border-border bg-card p-5 shadow-elegant">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Painel do líder</div>
                  <div className="font-display text-base font-bold">Resumo da semana</div>
                </div>
                <div className="flex gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-destructive/70" />
                  <span className="h-2 w-2 rounded-full bg-brand" />
                  <span className="h-2 w-2 rounded-full bg-primary" />
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2.5">
                {stats.map(s => (
                  <div key={s.label} className="rounded-xl border border-border bg-background p-3">
                    <div className="flex items-center justify-between">
                      <s.icon className="h-3.5 w-3.5 text-brand" />
                      <span className="text-[10px] font-medium text-brand">{s.trend}</span>
                    </div>
                    <div className="mt-2 font-display text-2xl font-bold">{s.value}</div>
                    <div className="text-[10px] text-muted-foreground">{s.label}</div>
                  </div>
                ))}
              </div>

              <div className="mt-4 rounded-xl border border-border bg-background p-4">
                <div className="mb-3 text-xs font-semibold text-muted-foreground">Participação por ministério</div>
                <div className="space-y-2.5">
                  {bars.map((m, i) => (
                    <div key={m.name} className="flex items-center gap-3">
                      <div className="w-24 text-xs">{m.name}</div>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                        <motion.div
                          initial={{ width: 0 }}
                          whileInView={{ width: `${m.value}%` }}
                          viewport={{ once: true }}
                          transition={{ duration: 1, delay: 0.1 * i, ease: "easeOut" }}
                          className="h-full rounded-full"
                          style={{ background: i % 2 ? "var(--primary)" : "var(--gradient-brand)" }}
                        />
                      </div>
                      <div className="w-8 text-right text-xs font-semibold">{m.value}%</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
