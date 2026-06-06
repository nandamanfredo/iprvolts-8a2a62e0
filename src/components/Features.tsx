import { motion } from "framer-motion";
import {
  Calendar, Users, Music2, MessageCircle, HeartHandshake, CalendarDays, BarChart3
} from "lucide-react";

const features = [
  {
    icon: Calendar,
    title: "Smart Scheduling System",
    desc: "Automatic volunteer scheduling, availability management, conflict detection, recurring schedules, and approval workflows — built for every ministry.",
    items: ["Auto-scheduling", "Availability", "Conflict detection", "Recurring shifts"],
  },
  {
    icon: Users,
    title: "Volunteer Portal",
    desc: "Each volunteer updates availability, views schedules, confirms attendance, accesses ministry info, and submits feedback from one personal dashboard.",
    items: ["Personal calendar", "Push notifications", "Attendance confirm", "Feedback"],
  },
  {
    icon: Music2,
    title: "Worship Module",
    desc: "A complete worship workspace: song library, chord sheets, setlists, rehearsal planning, team scheduling, and shared music resources.",
    items: ["Song library", "Chord sheets", "Setlists", "Rehearsals"],
  },
  {
    icon: MessageCircle,
    title: "Communication Center",
    desc: "Push notifications, ministry announcements, event reminders, and internal messaging — keep every team in sync without the chaos.",
    items: ["Announcements", "Reminders", "Direct messages", "Push alerts"],
  },
  {
    icon: HeartHandshake,
    title: "Volunteer Care Dashboard",
    desc: "Track attendance, participation, engagement, ministry growth, and feedback so leaders can shepherd well, not just schedule shifts.",
    items: ["Engagement scores", "Care alerts", "Growth metrics", "Reports"],
  },
  {
    icon: CalendarDays,
    title: "Events Management",
    desc: "Plan Sunday services, prayer meetings, conferences, special events, and church-wide campaigns with team assignments and reminders.",
    items: ["Services", "Conferences", "Campaigns", "Prayer meetings"],
  },
];

export function Features() {
  return (
    <section id="features" className="border-y border-border bg-muted/40 py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-6">
        <div className="mx-auto max-w-2xl text-center">
          <div className="text-sm font-medium uppercase tracking-widest text-gold">Platform</div>
          <h2 className="mt-3 font-display text-4xl font-medium sm:text-5xl">
            Everything ministry needs, nothing it doesn't
          </h2>
        </div>

        <div className="mt-16 grid gap-6 lg:grid-cols-2">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.5, delay: i * 0.05 }}
              className="group rounded-3xl border border-border bg-card p-8 transition-all hover:border-gold/40 hover:shadow-soft"
            >
              <div className="flex items-start gap-5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-soft">
                  <f.icon className="h-5 w-5 text-gold" />
                </div>
                <div className="flex-1">
                  <h3 className="font-display text-xl font-semibold">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.desc}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {f.items.map((it) => (
                      <span
                        key={it}
                        className="rounded-full border border-border bg-background px-3 py-1 text-xs text-muted-foreground"
                      >
                        {it}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function AnalyticsPreview() {
  const stats = [
    { label: "Active Volunteers", value: "248", trend: "+12%" },
    { label: "Schedule Completion", value: "96%", trend: "+4%" },
    { label: "Engagement Score", value: "8.7", trend: "+0.6" },
    { label: "Ministry Participation", value: "92%", trend: "+8%" },
  ];

  const ministries = [
    { name: "Worship", value: 92, color: "var(--gold)" },
    { name: "Media", value: 78, color: "var(--primary)" },
    { name: "Children's", value: 88, color: "var(--emerald)" },
    { name: "Reception", value: 71, color: "var(--gold)" },
    { name: "Intercession", value: 84, color: "var(--primary)" },
    { name: "Welcome", value: 80, color: "var(--emerald)" },
  ];

  return (
    <section className="py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-6">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <div className="text-sm font-medium uppercase tracking-widest text-gold">Analytics</div>
            <h2 className="mt-3 font-display text-4xl font-medium sm:text-5xl">
              See ministry health at a glance
            </h2>
            <p className="mt-4 text-muted-foreground">
              A beautiful dashboard for leaders — track active volunteers, ministry
              participation, schedule completion, and engagement scores in real time.
            </p>
            <ul className="mt-6 space-y-3">
              {["Active volunteer tracking", "Per-ministry engagement", "Schedule completion analytics", "Care alerts for inactive members"].map(item => (
                <li key={item} className="flex items-center gap-3 text-sm">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald/15 text-emerald">
                    <BarChart3 className="h-3 w-3" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="relative"
          >
            <div className="absolute -inset-6 -z-10 rounded-3xl bg-gradient-to-br from-gold/15 to-primary/15 blur-2xl" />
            <div className="rounded-3xl border border-border bg-card p-6 shadow-elegant">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs uppercase tracking-widest text-muted-foreground">Overview</div>
                  <div className="font-display text-lg font-semibold">Volunteer Care Dashboard</div>
                </div>
                <div className="flex gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-destructive/60" />
                  <span className="h-2 w-2 rounded-full bg-gold/70" />
                  <span className="h-2 w-2 rounded-full bg-emerald/70" />
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3">
                {stats.map(s => (
                  <div key={s.label} className="rounded-xl border border-border bg-background p-4">
                    <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{s.label}</div>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="font-display text-2xl font-semibold">{s.value}</span>
                      <span className="text-xs text-emerald">{s.trend}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5 rounded-xl border border-border bg-background p-4">
                <div className="mb-3 text-xs font-medium text-muted-foreground">Ministry participation</div>
                <div className="space-y-2.5">
                  {ministries.map((m, i) => (
                    <div key={m.name} className="flex items-center gap-3">
                      <div className="w-20 text-xs text-muted-foreground">{m.name}</div>
                      <div className="flex-1 h-2 overflow-hidden rounded-full bg-muted">
                        <motion.div
                          initial={{ width: 0 }}
                          whileInView={{ width: `${m.value}%` }}
                          viewport={{ once: true }}
                          transition={{ duration: 1, delay: 0.1 * i, ease: "easeOut" }}
                          className="h-full rounded-full"
                          style={{ background: m.color }}
                        />
                      </div>
                      <div className="w-8 text-right text-xs font-medium">{m.value}%</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
