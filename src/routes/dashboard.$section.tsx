import { createFileRoute } from "@tanstack/react-router";
import { Construction } from "lucide-react";

export const Route = createFileRoute("/dashboard/$section")({
  component: ComingSoon,
});

const labels: Record<string, string> = {
  ministerios: "Ministérios",
  voluntarios: "Voluntários",
  escalas: "Escalas",
  eventos: "Eventos",
  notificacoes: "Notificações",
  configuracoes: "Configurações",
};

function ComingSoon() {
  const { section } = Route.useParams();
  const title = labels[section] || section;
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl shadow-brand"
        style={{ background: "var(--gradient-brand)" }}>
        <Construction className="h-7 w-7 text-brand-foreground" />
      </div>
      <h1 className="mt-6 font-display text-3xl font-bold">{title}</h1>
      <p className="mt-2 max-w-md text-muted-foreground">
        Este módulo faz parte da Fase 2 da plataforma. Em breve você poderá gerenciar tudo por aqui.
      </p>
    </div>
  );
}
