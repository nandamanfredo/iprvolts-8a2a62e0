import { motion } from "framer-motion";
import { Quote } from "lucide-react";

const items = [
  { quote: "Paramos de correr atrás de voluntário no WhatsApp. Os ensaios estão organizados e o pessoal se sente cuidado.", name: "Pr. Daniel Rocha", role: "Pastor de Louvor" },
  { quote: "O painel de cuidado mostrou quem estava ausente há semanas. Conseguimos buscar antes de a pessoa se afastar.", name: "Camila Souza", role: "Líder de Acolhimento" },
  { quote: "Escalas, repertórios e lembretes em um lugar só. Nossos domingos voltaram a ser leves.", name: "Lucas Andrade", role: "Mídia e Louvor" },
];

export function Testimonials() {
  return (
    <section id="depoimentos" className="border-y border-border bg-muted/50 py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-6">
        <div className="mx-auto max-w-2xl text-center">
          <div className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">Depoimentos</div>
          <h2 className="mt-3 font-display text-4xl font-bold sm:text-5xl text-balance">Líderes que servem com leveza</h2>
        </div>
        <div className="mt-14 grid gap-5 md:grid-cols-3">
          {items.map((t, i) => (
            <motion.figure
              key={t.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="rounded-2xl border border-border bg-card p-6 shadow-soft"
            >
              <Quote className="h-6 w-6 text-brand" />
              <blockquote className="mt-4 font-display text-base leading-snug">"{t.quote}"</blockquote>
              <figcaption className="mt-5 flex items-center gap-3 border-t border-border pt-4">
                <div className="flex h-9 w-9 items-center justify-center rounded-full font-display text-xs font-bold text-brand-foreground"
                  style={{ background: "var(--gradient-brand)" }}>
                  {t.name.split(" ").slice(-2).map(n => n[0]).join("")}
                </div>
                <div>
                  <div className="text-sm font-semibold">{t.name}</div>
                  <div className="text-xs text-muted-foreground">{t.role}</div>
                </div>
              </figcaption>
            </motion.figure>
          ))}
        </div>
      </div>
    </section>
  );
}
