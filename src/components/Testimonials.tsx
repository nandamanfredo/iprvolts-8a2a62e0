import { motion } from "framer-motion";
import { Quote } from "lucide-react";

const items = [
  {
    quote: "We finally stopped chasing volunteers on WhatsApp. Our worship team rehearsals are organized, and people feel seen.",
    name: "Pr. Daniel Rocha",
    role: "Worship Pastor",
  },
  {
    quote: "The care dashboard told us which volunteers had been absent for weeks. We were able to reach out before they drifted away.",
    name: "Camila Souza",
    role: "Welcome Team Leader",
  },
  {
    quote: "Setlists, schedules, and reminders in one place. Our Sunday mornings feel calm again — and our musicians feel valued.",
    name: "Lucas Andrade",
    role: "Media & Worship",
  },
];

export function Testimonials() {
  return (
    <section id="testimonials" className="border-y border-border bg-muted/40 py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-6">
        <div className="mx-auto max-w-2xl text-center">
          <div className="text-sm font-medium uppercase tracking-widest text-gold">Testimonials</div>
          <h2 className="mt-3 font-display text-4xl font-medium sm:text-5xl">
            Loved by ministry leaders
          </h2>
        </div>
        <div className="mt-16 grid gap-6 md:grid-cols-3">
          {items.map((t, i) => (
            <motion.figure
              key={t.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="rounded-3xl border border-border bg-card p-7 shadow-soft"
            >
              <Quote className="h-6 w-6 text-gold" />
              <blockquote className="mt-4 font-display text-lg leading-snug">
                "{t.quote}"
              </blockquote>
              <figcaption className="mt-6 flex items-center gap-3 border-t border-border pt-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary font-display text-sm font-semibold text-gold">
                  {t.name.split(" ").map(n => n[0]).slice(0, 2).join("")}
                </div>
                <div>
                  <div className="text-sm font-medium">{t.name}</div>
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
