import { motion } from "framer-motion";

const ministries = [
  { emoji: "🎵", title: "Louvor", desc: "Músicos, vocalistas, ensaios, repertórios e escalas de domingo." },
  { emoji: "📷", title: "Mídia", desc: "Fotografia, transmissão ao vivo, projeção e redes sociais." },
  { emoji: "👶", title: "Infantil", desc: "Professores, auxiliares, salas e atividades das crianças." },
  { emoji: "🤝", title: "Recepção", desc: "Organização da entrada e acolhida dos cultos." },
  { emoji: "🙏", title: "Intercessão", desc: "Escalas de oração, pedidos e equipe de intercessores." },
  { emoji: "❤️", title: "Acolhimento", desc: "Cadastro de visitantes, primeira visita e hospitalidade." },
];

export function Ministries() {
  return (
    <section id="ministerios" className="py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-6">
        <div className="mx-auto max-w-2xl text-center">
          <div className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">Ministérios</div>
          <h2 className="mt-3 font-display text-4xl font-bold sm:text-5xl text-balance">
            Cada equipe organizada com cuidado
          </h2>
          <p className="mt-4 text-muted-foreground">
            Seis ministérios principais, equipados com escala, comunicação e ferramentas de cuidado.
          </p>
        </div>

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {ministries.map((m, i) => (
            <motion.div
              key={m.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.5, delay: i * 0.05 }}
              className="group relative overflow-hidden rounded-2xl border border-border bg-card p-6 transition-all hover:-translate-y-1 hover:border-brand/40 hover:shadow-soft"
            >
              <div className="absolute -right-16 -top-16 h-40 w-40 rounded-full opacity-0 transition-opacity group-hover:opacity-100"
                style={{ background: "color-mix(in oklab, var(--brand) 12%, transparent)" }} />
              <div className="relative">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-secondary text-2xl">{m.emoji}</div>
                <h3 className="mt-5 font-display text-xl font-bold">{m.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{m.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
