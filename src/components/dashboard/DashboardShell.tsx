import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { LayoutDashboard, Users, Calendar, BarChart3, Settings, LogOut, Heart, Menu, X, Megaphone, Music, MessageSquare, Church } from "lucide-react";
import { NotificationBell } from "@/components/dashboard/NotificationBell";
import { useState, type ReactNode } from "react";
import { useAuth } from "@/hooks/useAuth";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Logo } from "@/components/Logo";

const navByRole = {
  admin: [
    { to: "/dashboard", label: "Painel", icon: LayoutDashboard },
    { to: "/dashboard/ministerios", label: "Ministérios", icon: Heart },
    { to: "/dashboard/voluntarios", label: "Voluntários", icon: Users },
    { to: "/dashboard/escalas", label: "Escalas", icon: Calendar },
    { to: "/dashboard/repertorio", label: "Repertório", icon: Music },
    { to: "/dashboard/cultos", label: "Cultos", icon: Church },
    { to: "/dashboard/mensagens", label: "Mensagens", icon: MessageSquare },
    { to: "/dashboard/comunicados", label: "Comunicados", icon: Megaphone },
    { to: "/dashboard/relatorios", label: "Relatórios", icon: BarChart3 },
    { to: "/dashboard/configuracoes", label: "Configurações", icon: Settings },
  ],
  lider: [
    { to: "/dashboard", label: "Painel", icon: LayoutDashboard },
    { to: "/dashboard/voluntarios", label: "Meus voluntários", icon: Users },
    { to: "/dashboard/escalas", label: "Escalas", icon: Calendar },
    { to: "/dashboard/repertorio", label: "Repertório", icon: Music },
    { to: "/dashboard/cultos", label: "Cultos", icon: Church },
    { to: "/dashboard/mensagens", label: "Mensagens", icon: MessageSquare },
    { to: "/dashboard/comunicados", label: "Comunicados", icon: Megaphone },
    { to: "/dashboard/relatorios", label: "Relatórios", icon: BarChart3 },
    { to: "/dashboard/configuracoes", label: "Configurações", icon: Settings },
  ],
  voluntario: [
    { to: "/dashboard", label: "Meu painel", icon: LayoutDashboard },
    { to: "/dashboard/escalas", label: "Minhas escalas", icon: Calendar },
    { to: "/dashboard/repertorio", label: "Repertório", icon: Music },
    { to: "/dashboard/cultos", label: "Cultos", icon: Church },
    { to: "/dashboard/mensagens", label: "Mensagens", icon: MessageSquare },
    { to: "/dashboard/ministerios", label: "Ministérios", icon: Heart },
    { to: "/dashboard/comunicados", label: "Comunicados", icon: Megaphone },
    { to: "/dashboard/configuracoes", label: "Meu perfil", icon: Settings },
  ],
} as const;

const roleLabel = { admin: "Administrador", lider: "Líder", voluntario: "Voluntário" };

export function DashboardShell({ children }: { children: ReactNode }) {
  const { user, role, signOut } = useAuth();
  const navigate = useNavigate();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);
  const items = navByRole[role ?? "voluntario"];

  const handleSignOut = async () => {
    await signOut();
    navigate({ to: "/auth" });
  };

  const initial = (user?.user_metadata?.full_name || user?.email || "U").charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-muted/30">
      {/* Mobile topbar */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-border bg-background/80 px-4 py-3 backdrop-blur lg:hidden">
        <div className="flex items-center gap-2">
          <Logo size="sm" />
          <span className="font-display text-sm font-bold">14ª IPR</span>
        </div>
        <div className="flex items-center gap-1">
          <NotificationBell />
          <button onClick={() => setOpen(!open)} className="rounded-lg p-2 hover:bg-muted">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>


      <div className="flex">
        {/* Sidebar */}
        <aside className={`fixed inset-y-0 left-0 z-50 w-72 flex-col border-r border-sidebar-border bg-sidebar transition-transform lg:sticky lg:top-0 lg:flex lg:h-screen lg:translate-x-0 ${open ? "flex translate-x-0" : "hidden -translate-x-full lg:flex"}`}>
          <div className="flex items-center gap-3 px-6 py-5">
            <Logo size="md" />
            <div>
              <div className="font-display text-sm font-bold">IPR Volunteers</div>
              <div className="text-[10px] uppercase tracking-widest text-muted-foreground">14ª Igreja Presbiteriana</div>
            </div>
          </div>

          <nav className="flex-1 space-y-1 px-3">
            {items.map((item) => {
              const active = path === item.to || (item.to !== "/dashboard" && path.startsWith(item.to));
              return (
                <Link key={item.to} to={item.to} onClick={() => setOpen(false)}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${active
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-muted-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"}`}>
                  <item.icon className={`h-4 w-4 ${active ? "text-brand" : ""}`} />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="border-t border-sidebar-border p-3">
            <div className="flex items-center gap-3 rounded-xl p-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-full font-display text-sm font-bold text-brand-foreground"
                style={{ background: "var(--gradient-brand)" }}>{initial}</div>
              <div className="flex-1 overflow-hidden">
                <div className="truncate text-sm font-semibold">{user?.user_metadata?.full_name || user?.email}</div>
                <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{roleLabel[role ?? "voluntario"]}</div>
              </div>
              <div className="hidden lg:block"><NotificationBell /></div>
              <ThemeToggle className="h-8 w-8" />
            </div>
            <button onClick={handleSignOut}
              className="mt-2 flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-sidebar-accent/50 hover:text-foreground">
              <LogOut className="h-4 w-4" /> Sair
            </button>
          </div>
        </aside>

        {open && <div className="fixed inset-0 z-40 bg-foreground/40 lg:hidden" onClick={() => setOpen(false)} />}

        <main className="min-w-0 flex-1">
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-8 sm:py-10">{children}</div>
        </main>
      </div>
    </div>
  );
}
