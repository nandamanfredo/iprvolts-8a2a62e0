import { motion } from "framer-motion";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Play, Sparkles, Calendar, Bell, MessageCircle } from "lucide-react";
import heroImage from "@/assets/hero-worship.jpg";

export function Hero() {
  return (
    <section className="relative overflow-hidden pt-12 pb-20 sm:pt-20 sm:pb-28">
      <div className="pointer-events-none absolute inset-0 -z-10 opacity-60" style={{ background: "var(--gradient-mesh)" }} />

      <div className="mx-auto max-w-6xl px-6">
        <div className="grid items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/10 px-3 py-1 text-xs font-medium text-brand">
              <Sparkles className="h-3 w-3" />
              Feito para a 14ª IPR
            </div>
            <h1 className="mt-5 font-display text-5xl font-bold leading-[1.02] tracking-tight text-balance sm:text-6xl lg:text-7xl">
              Mais do que escalar voluntários,{" "}
              <span className="relative inline-block">
                <span className="relative z-10" style={{ color: "var(--brand)" }}>cuidamos de pessoas</span>
                <span className="absolute inset-x-0 bottom-1 h-3 -z-0 rounded" style={{ background: "color-mix(in oklab, var(--brand) 25%, transparent)" }} />
              </span>
              .
            </h1>
            <p className="mt-6 max-w-xl text-lg text-muted-foreground">
              O app simples e flexível da 14ª Igreja Presbiteriana Renovada para organizar ministérios,
              escalas, comunicação e cuidado com cada voluntário.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/auth"
                className="group inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-brand-foreground shadow-brand transition-transform hover:scale-[1.03]"
                style={{ background: "var(--gradient-brand)" }}>
                Comece grátis
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <button className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-6 py-3 text-sm font-semibold text-foreground transition-colors hover:border-brand/60">
                <Play className="h-4 w-4 text-brand" />
                Ver demonstração
              </button>
            </div>
            <div className="mt-8 flex items-center gap-5 text-xs text-muted-foreground">
              <div className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5" /> Escalas automáticas</div>
              <div className="flex items-center gap-1.5"><MessageCircle className="h-3.5 w-3.5" /> WhatsApp integrado</div>
              <div className="flex items-center gap-1.5"><Bell className="h-3.5 w-3.5" /> Notificações</div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.15 }}
            className="relative"
          >
            <div className="absolute -inset-8 -z-10 rounded-[3rem] blur-3xl" style={{ background: "var(--gradient-mesh)" }} />
            <div className="relative overflow-hidden rounded-[2rem] border border-border bg-primary shadow-elegant">
              <img src={heroImage} alt="Voluntários servindo em culto" width={1200} height={1000}
                className="aspect-[4/5] w-full object-cover opacity-90" />
              <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, transparent 40%, color-mix(in oklab, var(--primary) 85%, transparent))" }} />
              <PhoneCard />
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

function PhoneCard() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.6, duration: 0.6 }}
      className="absolute bottom-5 left-5 right-5 rounded-2xl border border-white/15 bg-white/95 p-4 text-foreground shadow-2xl backdrop-blur dark:bg-card"
    >
      <div className="flex items-center justify-between">
        <div>
          <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Próximo culto</div>
          <div className="font-display text-base font-bold">Culto de Domingo</div>
          <div className="text-xs text-muted-foreground">Ministério de Louvor · Cantor</div>
        </div>
        <div className="text-right">
          <div className="font-display text-2xl font-bold">10:00</div>
          <div className="text-[10px] text-muted-foreground">Dom · 22 Jun</div>
        </div>
      </div>
      <div className="mt-3 flex gap-2">
        <button className="flex-1 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-semibold">Preciso trocar</button>
        <button className="flex-1 rounded-lg px-3 py-1.5 text-xs font-semibold text-brand-foreground"
          style={{ background: "var(--gradient-brand)" }}>
          Confirmar
        </button>
      </div>
    </motion.div>
  );
}
