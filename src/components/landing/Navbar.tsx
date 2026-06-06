import { Link } from "@tanstack/react-router";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Logo } from "@/components/Logo";

const links = [
  { href: "#ministerios", label: "Ministérios" },
  { href: "#funcionalidades", label: "Funcionalidades" },
  { href: "#depoimentos", label: "Depoimentos" },
];

export function Navbar() {
  return (
    <header className="sticky top-0 z-50 w-full px-4 pt-4">
      <div className="mx-auto flex max-w-6xl items-center justify-between rounded-2xl border border-border/60 glass-card px-4 py-2.5">
        <Link to="/" className="flex items-center gap-2.5">
          <Logo size="sm" />
          <div className="leading-tight">
            <div className="font-display text-sm font-bold">IPR Volunteers</div>
            <div className="text-[10px] uppercase tracking-widest text-muted-foreground">14ª Igreja Presbiteriana</div>
          </div>
        </Link>
        <nav className="hidden items-center gap-7 md:flex">
          {links.map((l) => (
            <a key={l.href} href={l.href} className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
              {l.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link to="/auth"
            className="hidden rounded-full px-4 py-2 text-sm font-semibold text-brand-foreground shadow-soft transition-transform hover:scale-105 sm:inline-block"
            style={{ background: "var(--gradient-brand)" }}>
            Entrar
          </Link>
        </div>
      </div>
    </header>
  );
}
