import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Award, Clock, TrendingDown, TrendingUp, Users } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export const Route = createFileRoute("/dashboard/relatorios")({
  component: RelatoriosPage,
});

type StatRow = {
  user_id: string;
  full_name: string;
  served_count: number;
  last_served_at: string | null;
};

async function fetchStats() {
  const { data, error } = await supabase
    .from("volunteer_service_stats" as never)
    .select("user_id, full_name, served_count, last_served_at");
  if (error) throw error;
  return (data ?? []) as StatRow[];
}

const daysSince = (iso: string | null) => {
  if (!iso) return null;
  return Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
};

function RelatoriosPage() {
  const { role } = useAuth();
  const { data, isLoading } = useQuery({ queryKey: ["volunteer-stats"], queryFn: fetchStats });

  const sorted = useMemo(() => [...(data ?? [])].sort((a, b) => b.served_count - a.served_count), [data]);
  const top = sorted.slice(0, 8);
  const least = [...sorted].reverse().slice(0, 8);
  const inactive = useMemo(
    () =>
      [...(data ?? [])]
        .filter((s) => s.served_count === 0 || (daysSince(s.last_served_at) ?? 0) > 60)
        .sort((a, b) => (daysSince(b.last_served_at) ?? 99999) - (daysSince(a.last_served_at) ?? 99999))
        .slice(0, 10),
    [data],
  );

  if (role !== "admin" && role !== "lider") {
    return <div className="text-sm text-muted-foreground">Acesso restrito.</div>;
  }

  if (isLoading || !data) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand border-t-transparent" />
      </div>
    );
  }

  const totalServed = sorted.reduce((sum, s) => sum + s.served_count, 0);
  const activeCount = sorted.filter((s) => s.served_count > 0).length;

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-bold">Relatórios</h1>
        <p className="mt-1 text-muted-foreground">
          Frequência de participação e rodízio dos voluntários.
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <Card label="Voluntários ativos" value={activeCount} icon={Users} />
        <Card label="Total de escalas" value={totalServed} icon={Award} />
        <Card label="Sem servir há +60d" value={inactive.length} icon={Clock} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Mais escalados" icon={TrendingUp} accent="emerald">
          <List rows={top} />
        </Section>
        <Section title="Menos escalados" icon={TrendingDown} accent="amber">
          <List rows={least} />
        </Section>
      </div>

      <Section title="Há mais tempo sem servir" icon={Clock} accent="rose">
        {inactive.length === 0 ? (
          <p className="p-4 text-sm text-muted-foreground">Todos têm participado recentemente. 🎉</p>
        ) : (
          <ul className="divide-y divide-border">
            {inactive.map((s) => {
              const d = daysSince(s.last_served_at);
              return (
                <li key={s.user_id} className="flex items-center justify-between px-4 py-3 text-sm">
                  <span className="font-medium">{s.full_name}</span>
                  <span className="text-xs text-muted-foreground">
                    {d === null ? "Nunca serviu" : `${d} dias atrás`}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </Section>
    </div>
  );
}

function Card({ label, value, icon: Icon }: { label: string; value: number; icon: typeof Users }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <div className="flex items-center justify-between">
        <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</div>
        <Icon className="h-4 w-4 text-brand" />
      </div>
      <div className="mt-2 font-display text-3xl font-bold">{value}</div>
    </div>
  );
}

function Section({
  title,
  icon: Icon,
  accent,
  children,
}: {
  title: string;
  icon: typeof Users;
  accent: "emerald" | "amber" | "rose";
  children: React.ReactNode;
}) {
  const cls =
    accent === "emerald"
      ? "text-emerald-600 dark:text-emerald-400"
      : accent === "amber"
        ? "text-amber-600 dark:text-amber-400"
        : "text-rose-600 dark:text-rose-400";
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card">
      <div className="flex items-center gap-2 border-b border-border px-4 py-3">
        <Icon className={`h-4 w-4 ${cls}`} />
        <h2 className="font-display text-sm font-bold">{title}</h2>
      </div>
      {children}
    </div>
  );
}

function List({ rows }: { rows: StatRow[] }) {
  if (rows.length === 0)
    return <p className="p-4 text-sm text-muted-foreground">Sem dados ainda.</p>;
  const max = Math.max(...rows.map((r) => r.served_count), 1);
  return (
    <ul className="divide-y divide-border">
      {rows.map((s) => (
        <li key={s.user_id} className="px-4 py-3">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">{s.full_name}</span>
            <span className="text-xs text-muted-foreground">
              {s.served_count}× · {s.last_served_at ? new Date(s.last_served_at).toLocaleDateString("pt-BR") : "—"}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-brand"
              style={{ width: `${(s.served_count / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
