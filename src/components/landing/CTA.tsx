import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Logo } from "@/components/Logo";

export function CTA() {
  return (
    <section className="py-24 sm:py-32">
      <div className="mx-auto max-w-5xl px-6">
        <div className="relative overflow-hidden rounded-[2.5rem] border border-border bg-primary px-8 py-16 text-center text-primary-foreground shadow-elegant sm:px-16 sm:py-24">
          <div className="absolute inset-0 -z-0 opacity-60" style={{ background: "var(--gradient-mesh)" }} />
          <div className="relative">
            <h2 className="mx-auto max-w-3xl font-display text-4xl font-bold leading-tight sm:text-6xl text-balance">
              Fortaleça o ministério com{" "}
              <span style={{ color: "var(--brand)" }}>melhor organização</span>
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-base text-primary-foreground/75">
              Junte-se à 14ª IPR e comece a cuidar dos seus voluntários do jeito que eles merecem.
            </p>
            <Link to="/auth"
              className="group mt-10 inline-flex items-center gap-2 rounded-full px-8 py-4 text-sm font-bold text-brand-foreground shadow-brand transition-transform hover:scale-105"
              style={{ background: "var(--gradient-brand)" }}>
              Comece a servir melhor
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-border py-10">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 text-sm text-muted-foreground sm:flex-row">
        <div className="flex items-center gap-3">
          <Logo size="sm" />
          <span>14ª IPR Volunteers · Para a glória de Deus</span>
        </div>
        <div className="text-xs">© {new Date().getFullYear()} 14ª Igreja Presbiteriana Renovada</div>
      </div>
    </footer>
  );
}
