import { motion } from "framer-motion";
import { Calendar, Users, MessageCircle, HeartHandshake, BarChart3, QrCode, Award, Bell } from "lucide-react";

const features = [
  { icon: Calendar, title: "Escala automática inteligente", desc: "Geramos escalas considerando disponibilidade, preferências e evitando sobrecarga. Detecção de conflitos e edição manual pelo líder." },
  { icon: MessageCircle, title: "WhatsApp integrado", desc: "Envio automático de escalas, lembretes antes dos cultos, comunicados do ministério e convites para eventos." },
  { icon: Users, title: "Portal do voluntário", desc: "Atualizar disponibilidade, confirmar presença, solicitar substituição e acessar materiais — tudo num só lugar." },
  { icon: Bell, title: "Central de notificações", desc: "Avisos quando voluntário é escalado, lembretes de cultos, alterações de escala e comunicados internos." },
  { icon: HeartHandshake, title: "Cuidado com voluntários", desc: "Acompanhe presença, engajamento e participação para que líderes pastoreiem — não só preencham escalas." },
  { icon: QrCode, title: "Check-in por QR Code", desc: "Registro rápido de presença nos cultos e eventos, com histórico completo de participação." },
  { icon: Award, title: "Gamificação", desc: "Sistema de pontos, medalhas, certificados e destaques do mês para reconhecer e engajar voluntários." },
  { icon: BarChart3, title: "Relatórios em tempo real", desc: "Presença, engajamento, crescimento por ministério e novos cadastros — clareza para decidir bem." },
];

export function Features() {
  return (
    <section id="funcionalidades" className="border-y border-border bg-muted/50 py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-6">
        <div className="mx-auto max-w-2xl text-center">
          <div className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">Plataforma</div>
          <h2 className="mt-3 font-display text-4xl font-bold sm:text-5xl text-balance">
            Tudo que o ministério precisa, nada que ele não precisa
          </h2>
        </div>

        <div className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.5, delay: i * 0.04 }}
              className="rounded-2xl border border-border bg-card p-6 transition-all hover:border-brand/40 hover:shadow-soft"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl shadow-soft"
                style={{ background: "var(--gradient-brand)" }}>
                <f.icon className="h-5 w-5 text-brand-foreground" />
              </div>
              <h3 className="mt-4 font-display text-base font-bold">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
