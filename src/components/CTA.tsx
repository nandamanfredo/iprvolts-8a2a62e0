import { ArrowRight } from "lucide-react";

export function CTA() {
  return (
    <section className="py-24 sm:py-32">
      <div className="mx-auto max-w-5xl px-6">
        <div className="relative overflow-hidden rounded-[2rem] border border-border bg-primary px-8 py-16 text-center text-primary-foreground shadow-elegant sm:px-16 sm:py-24">
          <div className="absolute inset-0 -z-0 opacity-30" style={{ background: "radial-gradient(ellipse at top, var(--gold), transparent 60%)" }} />
          <div className="relative">
            <h2 className="mx-auto max-w-3xl font-display text-4xl font-medium leading-tight sm:text-6xl">
              Strengthen Ministry Through{" "}
              <span className="text-gradient-gold italic">Better Organization</span>
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-base text-primary-foreground/70">
              Join the 14ª IPR community and start caring for your volunteers the way they deserve.
            </p>
            <button className="group mt-10 inline-flex items-center gap-2 rounded-full px-7 py-3.5 text-sm font-semibold text-gold-foreground shadow-gold transition-transform hover:scale-105"
              style={{ background: "var(--gradient-gold)" }}>
              Start Serving Smarter
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </button>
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
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary">
            <span className="font-display text-[10px] font-bold text-gold">14</span>
          </div>
          <span>14ª IPR Volunteers · Para a glória de Deus</span>
        </div>
        <div className="text-xs">© {new Date().getFullYear()} 14ª Igreja Presbiteriana Renovada</div>
      </div>
    </footer>
  );
}
