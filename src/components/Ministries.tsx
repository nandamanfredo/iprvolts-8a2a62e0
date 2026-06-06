import { motion } from "framer-motion";
import { Music, Camera, Baby, Handshake, HandHeart, Heart } from "lucide-react";

const ministries = [
  { icon: Music, emoji: "🎵", title: "Worship Team", pt: "Louvor", desc: "Manage musicians, singers, rehearsals, setlists, and worship schedules." },
  { icon: Camera, emoji: "📷", title: "Media Team", pt: "Mídia", desc: "Manage photographers, livestream operators, projection, and social media." },
  { icon: Baby, emoji: "👶", title: "Children's Ministry", pt: "Infantil", desc: "Manage teachers, assistants, classrooms, and children's activities." },
  { icon: Handshake, emoji: "🤝", title: "Reception Team", pt: "Recepção", desc: "Organize church entrance volunteers and visitor reception." },
  { icon: HandHeart, emoji: "🙏", title: "Intercession Team", pt: "Intercessão", desc: "Coordinate prayer schedules, requests, and ministry participation." },
  { icon: Heart, emoji: "❤️", title: "Welcome Team", pt: "Acolhimento", desc: "Manage guest follow-up, first-time visitors, and church hospitality." },
];

export function Ministries() {
  return (
    <section id="ministries" className="py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-6">
        <div className="mx-auto max-w-2xl text-center">
          <div className="text-sm font-medium uppercase tracking-widest text-gold">Ministries</div>
          <h2 className="mt-3 font-display text-4xl font-medium sm:text-5xl">
            Every team, organized with love
          </h2>
          <p className="mt-4 text-muted-foreground">
            Six core ministries, fully equipped with scheduling, communication, and care tools.
          </p>
        </div>

        <div className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {ministries.map((m, i) => (
            <motion.div
              key={m.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.5, delay: i * 0.05 }}
              className="group relative overflow-hidden rounded-2xl border border-border bg-card p-6 transition-all hover:-translate-y-1 hover:border-gold/40 hover:shadow-soft"
            >
              <div className="absolute -right-12 -top-12 h-32 w-32 rounded-full bg-gold/5 transition-all group-hover:bg-gold/10" />
              <div className="relative">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/5 text-2xl">
                  {m.emoji}
                </div>
                <div className="mt-5 flex items-baseline gap-2">
                  <h3 className="font-display text-xl font-semibold">{m.title}</h3>
                  <span className="text-sm italic text-muted-foreground">{m.pt}</span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{m.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
