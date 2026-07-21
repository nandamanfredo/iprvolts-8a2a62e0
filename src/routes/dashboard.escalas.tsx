import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { sendWhatsAppTemplate } from "@/lib/whatsapp.functions";
import {
  Calendar,
  Plus,
  MapPin,
  Clock,
  Users,
  Check,
  X as XIcon,
  Trash2,
  UserPlus,
  CalendarPlus,
  Wand2,
  Sparkles,
  Star,
  MessageCircle,
  ChevronDown,
  MoreVertical,
  Phone,
  CircleDot,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { pickVolunteers, type AutoCtx, type StatRow } from "@/lib/scheduling";

export const Route = createFileRoute("/dashboard/escalas")({
  component: EscalasPage,
});

type Event = {
  id: string;
  title: string;
  description: string | null;
  event_type: string;
  starts_at: string;
  ends_at: string | null;
  location: string | null;
};
type Ministry = {
  id: string;
  slug: string;
  name: string;
  emoji: string | null;
  color: string | null;
  whatsapp_template_name: string | null;
  whatsapp_template_lang: string | null;
};
type Schedule = {
  id: string;
  event_id: string;
  ministry_id: string;
  notes: string | null;
};
type Assignment = {
  id: string;
  schedule_id: string;
  user_id: string;
  role_in_schedule: string | null;
  position_id: string | null;
  status: "convocado" | "confirmado" | "recusado" | "substituido";
  notes: string | null;
  confirm_token: string | null;
};
type Profile = { id: string; full_name: string; email: string | null; avatar_url: string | null; phone: string | null; whatsapp: string | null };

type MinistryMember = {
  id: string;
  ministry_id: string;
  user_id: string;
  position_id: string | null;
  is_fixed: boolean;
};

type Position = { id: string; ministry_id: string; name: string; sort_order: number };
type RequiredPosition = { id: string; schedule_id: string; position_id: string; quantity: number };

async function fetchAll() {
  const [e, s, a, m, pb, pf, mm, pos, rp, stats] = await Promise.all([
    supabase.from("events").select("*").order("starts_at", { ascending: true }),
    supabase.from("schedules").select("*"),
    supabase.from("schedule_assignments").select("*"),
    supabase.from("ministries").select("id, slug, name, emoji, color, whatsapp_template_name, whatsapp_template_lang").order("name"),
    supabase.from("profiles_basic" as never).select("id, full_name, avatar_url"),
    supabase.from("profiles").select("id, email, phone, whatsapp"),
    supabase.from("ministry_members").select("id, ministry_id, user_id, position_id, is_fixed"),
    supabase.from("ministry_positions").select("id, ministry_id, name, sort_order").order("sort_order"),
    supabase.from("schedule_required_positions" as never).select("id, schedule_id, position_id, quantity"),
    supabase.from("volunteer_service_stats" as never).select("user_id, served_count, last_served_at"),
  ]);
  for (const r of [e, s, a, m, pb, pf, mm, pos, rp, stats]) if (r.error) throw r.error;
  const fullMap = new Map(((pf.data ?? []) as Array<{ id: string; email: string | null; phone: string | null; whatsapp: string | null }>).map((r) => [r.id, r]));
  const profiles: Profile[] = ((pb.data ?? []) as Array<{ id: string; full_name: string; avatar_url: string | null }>).map((b) => ({
    id: b.id,
    full_name: b.full_name,
    avatar_url: b.avatar_url,
    email: fullMap.get(b.id)?.email ?? null,
    phone: fullMap.get(b.id)?.phone ?? null,
    whatsapp: fullMap.get(b.id)?.whatsapp ?? null,
  }));
  return {
    events: (e.data ?? []) as Event[],
    schedules: (s.data ?? []) as Schedule[],
    assignments: (a.data ?? []) as Assignment[],
    ministries: (m.data ?? []) as Ministry[],
    profiles,
    ministryMembers: (mm.data ?? []) as MinistryMember[],
    positions: (pos.data ?? []) as Position[],
    requiredPositions: (rp.data ?? []) as RequiredPosition[],
    stats: (stats.data ?? []) as { user_id: string; served_count: number; last_served_at: string | null }[],
  };
}


const fmtDate = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

const statusMeta: Record<Assignment["status"], { label: string; cls: string; dot: string; icon: string }> = {
  convocado:   { label: "Convocado",   cls: "bg-amber-500/15 text-amber-700 dark:text-amber-300",     dot: "bg-amber-500",   icon: "🟠" },
  confirmado:  { label: "Confirmado",  cls: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300", dot: "bg-emerald-500", icon: "🟢" },
  recusado:    { label: "Recusou",     cls: "bg-red-500/15 text-red-700 dark:text-red-300",           dot: "bg-red-500",     icon: "🔴" },
  substituido: { label: "Substituído", cls: "bg-muted text-muted-foreground",                          dot: "bg-muted-foreground/50", icon: "⚪" },
};

function shortName(full: string | null | undefined) {
  if (!full) return "—";
  const parts = full.trim().split(/\s+/);
  if (parts.length <= 1) return parts[0] ?? "—";
  return `${parts[0]} ${parts[parts.length - 1]}`;
}

function normalizePhone(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const digits = raw.replace(/\D/g, "");
  if (!digits) return null;
  return digits.startsWith("55") ? digits : `55${digits}`;
}

function buildWaMessage(opts: {
  personName: string;
  eventTitle: string;
  eventDate: string;
  ministryName: string;
  positionName?: string | null;
  location?: string | null;
  confirmToken?: string | null;
  template?: string | null;
}) {
  const firstName = opts.personName.split(" ")[0];
  const link = opts.confirmToken && typeof window !== "undefined"
    ? `${window.location.origin}/api/public/c/${opts.confirmToken}`
    : "";
  if (opts.template && opts.template.trim()) {
    return opts.template
      .replace(/\{nome\}/g, firstName)
      .replace(/\{evento\}/g, opts.eventTitle)
      .replace(/\{data\}/g, opts.eventDate)
      .replace(/\{ministerio\}/g, opts.ministryName)
      .replace(/\{cargo\}/g, opts.positionName ?? "")
      .replace(/\{local\}/g, opts.location ?? "")
      .replace(/\{link\}/g, link);
  }
  const lines = [
    `Olá, ${firstName}! 🙏`,
    ``,
    `Você foi convocado(a) para servir na 14ª IPR:`,
    `📅 *${opts.eventTitle}*`,
    `🕐 ${opts.eventDate}`,
    `⛪ Ministério: ${opts.ministryName}${opts.positionName ? ` — ${opts.positionName}` : ""}`,
  ];
  if (opts.location) lines.push(`📍 ${opts.location}`);
  if (link) lines.push(``, `✅ Confirmar presença (sem login):`, link);
  lines.push(``, `Deus abençoe! ✨`);
  return lines.join("\n");
}


function openWhatsApp(phone: string | null | undefined, message: string): boolean {
  const p = normalizePhone(phone);
  if (!p) {
    toast.error("Voluntário sem número de WhatsApp cadastrado.");
    return false;
  }
  window.open(`https://wa.me/${p}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
  return true;
}

function EscalasPage() {
  const { user, role } = useAuth();
  const qc = useQueryClient();
  const canManage = role === "admin" || role === "lider";
  const sendWa = useServerFn(sendWhatsAppTemplate);


  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["escalas"], queryFn: fetchAll, retry: 1 });

  const [eventDialog, setEventDialog] = useState(false);
  const [scheduleDialog, setScheduleDialog] = useState<{ open: boolean; eventId?: string }>({
    open: false,
  });
  const [manageDialog, setManageDialog] = useState<{ open: boolean; scheduleId?: string }>({
    open: false,
  });
  const [periodDialog, setPeriodDialog] = useState(false);
  const [expandedEvents, setExpandedEvents] = useState<Set<string>>(new Set());
  const [expandedSchedules, setExpandedSchedules] = useState<Set<string>>(new Set());
  const [volunteerSheet, setVolunteerSheet] = useState<{ open: boolean; assignmentId?: string }>({ open: false });

  const toggleEvent = (id: string) => setExpandedEvents((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const toggleSchedule = (id: string) => setExpandedSchedules((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });

  // Mutations
  const respond = useMutation({
    mutationFn: async (vars: { id: string; status: Assignment["status"] }) => {
      const { error } = await supabase
        .from("schedule_assignments")
        .update({ status: vars.status, responded_at: new Date().toISOString() })
        .eq("id", vars.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["escalas"] });
      toast.success("Resposta registrada");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const removeSchedule = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("schedules").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["escalas"] });
      toast.success("Escala removida");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const removeEvent = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("events").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["escalas"] });
      toast.success("Evento removido");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const profilesById = useMemo(() => {
    const m = new Map<string, Profile>();
    data?.profiles.forEach((p) => m.set(p.id, p));
    return m;
  }, [data]);

  const ministriesById = useMemo(() => {
    const m = new Map<string, Ministry>();
    data?.ministries.forEach((x) => m.set(x.id, x));
    return m;
  }, [data]);

  // Build auto-fill context from current data
  const buildCtx = (): AutoCtx => {
    const stats = new Map<string, StatRow>();
    data?.stats.forEach((s) =>
      stats.set(s.user_id, {
        user_id: s.user_id,
        count: s.served_count ?? 0,
        lastAt: s.last_served_at ? new Date(s.last_served_at).getTime() : null,
      }),
    );
    const busyByEvent = new Map<string, Set<string>>();
    data?.assignments
      .filter((a) => a.status !== "recusado" && a.status !== "substituido")
      .forEach((a) => {
        const sch = data.schedules.find((s) => s.id === a.schedule_id);
        if (!sch) return;
        const set = busyByEvent.get(sch.event_id) ?? new Set<string>();
        set.add(a.user_id);
        busyByEvent.set(sch.event_id, set);
      });
    return {
      members: (data?.ministryMembers ?? []).map((m) => ({
        user_id: m.user_id,
        ministry_id: m.ministry_id,
        position_id: m.position_id,
        is_fixed: m.is_fixed,
      })),
      stats,
      busyByEvent,
    };
  };

  const autoFill = useMutation({
    mutationFn: async (vars: { scheduleIds: string[]; ctx?: AutoCtx }) => {
      if (!data) return { inserted: 0, missing: 0 };
      const ctx = vars.ctx ?? buildCtx();
      let inserted = 0;
      let missing = 0;
      const rows: { schedule_id: string; user_id: string; position_id: string; role_in_schedule: string | null; status: "convocado" }[] = [];
      for (const scheduleId of vars.scheduleIds) {
        const sch = data.schedules.find((s) => s.id === scheduleId);
        if (!sch) continue;
        const reqs = data.requiredPositions.filter((r) => r.schedule_id === scheduleId);
        if (reqs.length === 0) {
          missing++;
          continue;
        }
        for (const req of reqs) {
          // discount already-assigned for this position in this schedule
          const already = data.assignments.filter(
            (a) => a.schedule_id === scheduleId && a.position_id === req.position_id && a.status !== "recusado" && a.status !== "substituido",
          ).length;
          const need = Math.max(0, req.quantity - already);
          if (need === 0) continue;
          const picks = pickVolunteers(ctx, {
            eventId: sch.event_id,
            ministryId: sch.ministry_id,
            positionId: req.position_id,
            quantity: need,
          });
          const posName = data.positions.find((p) => p.id === req.position_id)?.name ?? null;
          picks.forEach((uid) => {
            rows.push({
              schedule_id: scheduleId,
              user_id: uid,
              position_id: req.position_id,
              role_in_schedule: posName,
              status: "convocado",
            });
            inserted++;
          });
        }
      }
      if (rows.length > 0) {
        const { error } = await supabase.from("schedule_assignments").insert(rows);
        if (error) throw error;
      }
      return { inserted, missing };
    },
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: ["escalas"] });
      if (r.inserted > 0) toast.success(`${r.inserted} convocações criadas`);
      else if (r.missing > 0) toast.warning("Nenhuma vaga definida. Configure 'Vagas necessárias' em cada escala.");
      else toast.info("Nenhuma vaga aberta para preencher.");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (error) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-red-500/30 bg-red-500/5 p-6 text-center">
        <h2 className="font-display text-lg font-bold text-red-700 dark:text-red-300">Não foi possível carregar as escalas</h2>
        <p className="mt-2 break-words text-sm text-muted-foreground">{(error as Error).message}</p>
        <Button onClick={() => refetch()} className="mt-4">Tentar novamente</Button>
      </div>
    );
  }

  if (isLoading || !data) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand border-t-transparent" />
      </div>
    );
  }

  // Volunteers see only their assignments
  const myAssignments = data.assignments.filter((a) => a.user_id === user?.id);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold">Escalas</h1>
          <p className="mt-1 text-muted-foreground">
            Organize quem serve em cada evento e ministério.
          </p>
        </div>
        {canManage && (
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setPeriodDialog(true)} className="gap-2">
              <Sparkles className="h-4 w-4" /> Gerar escalas do período
            </Button>
            <Button onClick={() => setEventDialog(true)} className="gap-2">
              <CalendarPlus className="h-4 w-4" /> Novo evento
            </Button>
          </div>
        )}
      </div>

      {/* My upcoming assignments */}
      {myAssignments.length > 0 && (
        <section className="rounded-2xl border border-border bg-card p-6 shadow-sm">
          <h2 className="font-display text-lg font-bold">Minhas convocações</h2>
          <div className="mt-4 space-y-3">
            {myAssignments.map((a) => {
              const sch = data.schedules.find((s) => s.id === a.schedule_id);
              const ev = sch && data.events.find((e) => e.id === sch.event_id);
              const min = sch && ministriesById.get(sch.ministry_id);
              if (!sch || !ev || !min) return null;
              return (
                <div
                  key={a.id}
                  className="flex flex-col gap-3 rounded-xl border border-border bg-background p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-lg"
                      style={{ background: (min.color ?? "#1976d2") + "22" }}
                    >
                      {min.emoji ?? "✨"}
                    </div>
                    <div>
                      <div className="font-semibold">{ev.title}</div>
                      <div className="text-xs text-muted-foreground">
                        {min.name} • {fmtDate(ev.starts_at)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className={statusMeta[a.status].cls} variant="secondary">
                      {statusMeta[a.status].label}
                    </Badge>
                    {a.status === "convocado" && (
                      <>
                        <Button
                          size="sm"
                          onClick={() => respond.mutate({ id: a.id, status: "confirmado" })}
                          className="gap-1"
                        >
                          <Check className="h-3.5 w-3.5" /> Confirmar
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => respond.mutate({ id: a.id, status: "recusado" })}
                          className="gap-1"
                        >
                          <XIcon className="h-3.5 w-3.5" /> Recusar
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Events with schedules */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold">Próximos eventos</h2>
        {data.events.length === 0 && (
          <div className="rounded-2xl border border-dashed border-border bg-card/50 p-12 text-center">
            <Calendar className="mx-auto h-10 w-10 text-muted-foreground" />
            <p className="mt-3 text-sm text-muted-foreground">
              Nenhum evento cadastrado{canManage ? ". Crie o primeiro!" : "."}
            </p>
          </div>
        )}

        {data.events.map((ev) => {
          const evSchedules = data.schedules.filter((s) => s.event_id === ev.id);
          const evAssigns = data.assignments.filter(
            (a) => evSchedules.some((s) => s.id === a.schedule_id) && a.status !== "substituido",
          );
          const total = evAssigns.length;
          const confirmed = evAssigns.filter((a) => a.status === "confirmado").length;
          const called = evAssigns.filter((a) => a.status === "convocado").length;
          const isOpen = expandedEvents.has(ev.id);
          return (
            <div key={ev.id} className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
              <button
                type="button"
                onClick={() => toggleEvent(ev.id)}
                className="flex w-full items-center gap-3 p-4 text-left transition hover:bg-muted/40 sm:p-5"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Calendar className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-base font-bold sm:text-lg truncate">{ev.title}</h3>
                    <Badge variant="outline" className="capitalize text-[10px]">{ev.event_type}</Badge>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" />{fmtDate(ev.starts_at)}</span>
                    {ev.location && <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{ev.location}</span>}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 font-medium"><Users className="h-3 w-3" />{total} voluntário{total === 1 ? "" : "s"}</span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 font-medium text-emerald-700 dark:text-emerald-300"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />{confirmed} confirmado{confirmed === 1 ? "" : "s"}</span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 font-medium text-amber-700 dark:text-amber-300"><span className="h-1.5 w-1.5 rounded-full bg-amber-500" />{called} convocado{called === 1 ? "" : "s"}</span>
                  </div>
                </div>
                <ChevronDown className={`h-5 w-5 shrink-0 text-muted-foreground transition-transform ${isOpen ? "rotate-180" : ""}`} />
              </button>

              {isOpen && (
                <div className="border-t border-border bg-muted/20 px-3 py-3 sm:px-4">
                  {canManage && (
                    <div className="mb-3 flex flex-wrap gap-2">
                      <Link to="/dashboard/aovivo/$eventId" params={{ eventId: ev.id }}>
                        <Button size="sm" variant="outline" className="gap-1 border-red-500/40 text-red-600 hover:bg-red-50 dark:hover:bg-red-950">
                          <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" /> Ao Vivo
                        </Button>
                      </Link>
                      <Button size="sm" variant="outline" onClick={() => setScheduleDialog({ open: true, eventId: ev.id })} className="gap-1">
                        <Plus className="h-3.5 w-3.5" /> Ministério
                      </Button>
                      {role === "admin" && (
                        <Button size="sm" variant="ghost" onClick={() => { if (confirm("Remover este evento e todas as escalas?")) removeEvent.mutate(ev.id); }}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  )}
                  {ev.description && <p className="mb-3 text-xs text-muted-foreground">{ev.description}</p>}

                  {evSchedules.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-border bg-background/50 p-6 text-center text-sm text-muted-foreground">
                      Nenhum ministério nesta escala.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {evSchedules.map((sch) => {
                        const min = ministriesById.get(sch.ministry_id);
                        const assigns = data.assignments.filter((a) => a.schedule_id === sch.id && a.status !== "substituido");
                        const mConfirmed = assigns.filter((a) => a.status === "confirmado").length;
                        const mCalled = assigns.filter((a) => a.status === "convocado").length;
                        const pct = assigns.length ? Math.round((mConfirmed / assigns.length) * 100) : 0;
                        const openM = expandedSchedules.has(sch.id);
                        return (
                          <div key={sch.id} className="overflow-hidden rounded-xl border border-border bg-background">
                            <div className="flex items-center gap-2 p-3">
                              <button
                                type="button"
                                onClick={() => toggleSchedule(sch.id)}
                                className="flex min-w-0 flex-1 items-center gap-3 text-left"
                              >
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-base" style={{ background: (min?.color ?? "#1976d2") + "22" }}>
                                  {min?.emoji ?? "✨"}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-2">
                                    <span className="truncate text-sm font-semibold">{min?.name ?? "Ministério"}</span>
                                    <span className="text-xs text-muted-foreground">({assigns.length})</span>
                                  </div>
                                  <div className="mt-1 flex items-center gap-2">
                                    <Progress value={pct} className="h-1.5 flex-1" />
                                    <span className="text-[10px] font-medium text-muted-foreground tabular-nums">{pct}%</span>
                                  </div>
                                  <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] text-muted-foreground">
                                    <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />{mConfirmed} confirmado{mConfirmed === 1 ? "" : "s"}</span>
                                    <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-amber-500" />{mCalled} convocado{mCalled === 1 ? "" : "s"}</span>
                                  </div>
                                </div>
                                <ChevronDown className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${openM ? "rotate-180" : ""}`} />
                              </button>
                              {canManage && (
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button size="sm" variant="ghost" className="h-8 w-8 p-0">
                                      <MoreVertical className="h-4 w-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end" className="w-52">
                                    <DropdownMenuItem onClick={() => autoFill.mutate({ scheduleIds: [sch.id] })} disabled={autoFill.isPending}>
                                      <Wand2 className="mr-2 h-4 w-4" /> Gerar automaticamente
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => setManageDialog({ open: true, scheduleId: sch.id })}>
                                      <UserPlus className="mr-2 h-4 w-4" /> Convocar
                                    </DropdownMenuItem>
                                    {assigns.length > 0 && (
                                      <DropdownMenuItem onClick={() => {
                                        const dateStr = fmtDate(ev.starts_at);
                                        let sent = 0, missing = 0;
                                        assigns.forEach((a, idx) => {
                                          const p = profilesById.get(a.user_id);
                                          if (!p) return;
                                          const msg = buildWaMessage({
                                            personName: p.full_name,
                                            eventTitle: ev.title,
                                            eventDate: dateStr,
                                            ministryName: min?.name ?? "Ministério",
                                            positionName: a.role_in_schedule,
                                            location: ev.location,
                                            confirmToken: a.confirm_token,
                                            template: (min as any)?.wa_message_template,
                                          });

                                          const phone = normalizePhone(p.whatsapp || p.phone);
                                          if (!phone) { missing++; return; }
                                          setTimeout(() => {
                                            window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
                                          }, idx * 350);
                                          sent++;
                                        });
                                        if (sent > 0) toast.success(`Abrindo WhatsApp para ${sent} pessoa(s)…`);
                                        if (missing > 0) toast.warning(`${missing} sem número cadastrado.`);
                                      }}>
                                        <MessageCircle className="mr-2 h-4 w-4" /> Avisar todos
                                      </DropdownMenuItem>
                                    )}
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                      onClick={() => { if (confirm("Remover esta escala?")) removeSchedule.mutate(sch.id); }}
                                      className="text-red-600 focus:text-red-600"
                                    >
                                      <Trash2 className="mr-2 h-4 w-4" /> Excluir
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              )}
                            </div>

                            {openM && (
                              <div className="border-t border-border bg-muted/20 p-3">
                                {assigns.length === 0 ? (
                                  <div className="py-3 text-center text-xs text-muted-foreground">Nenhum voluntário convocado.</div>
                                ) : (
                                  (["confirmado", "convocado", "recusado"] as const).map((status) => {
                                    const group = assigns.filter((a) => a.status === status);
                                    if (group.length === 0) return null;
                                    const meta = statusMeta[status];
                                    return (
                                      <div key={status} className="mb-3 last:mb-0">
                                        <div className="mb-1.5 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                                          <span className={`h-2 w-2 rounded-full ${meta.dot}`} />
                                          {meta.label}s ({group.length})
                                        </div>
                                        <div className="space-y-1">
                                          {group.map((a) => {
                                            const p = profilesById.get(a.user_id);
                                            const hasPhone = !!normalizePhone(p?.whatsapp || p?.phone);
                                            return (
                                              <button
                                                key={a.id}
                                                type="button"
                                                onClick={() => setVolunteerSheet({ open: true, assignmentId: a.id })}
                                                className="flex w-full items-center gap-2 rounded-lg bg-background px-2 py-1.5 text-left text-sm transition hover:bg-accent"
                                              >
                                                <span className={`h-2 w-2 shrink-0 rounded-full ${meta.dot}`} />
                                                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand/10 text-[10px] font-bold text-brand">
                                                  {(p?.full_name ?? "?").charAt(0).toUpperCase()}
                                                </div>
                                                <span className="min-w-0 flex-1 truncate">{shortName(p?.full_name)}</span>
                                                {a.role_in_schedule && (
                                                  <span className="hidden shrink-0 text-xs text-muted-foreground sm:inline">{a.role_in_schedule}</span>
                                                )}
                                                {canManage && hasPhone && (
                                                  <span
                                                    role="button"
                                                    onClick={(e) => {
                                                      e.stopPropagation();
                                                      if (!p) return;
                                                      openWhatsApp(p.whatsapp || p.phone, buildWaMessage({
                                                        personName: p.full_name,
                                                        eventTitle: ev.title,
                                                        eventDate: fmtDate(ev.starts_at),
                                                        ministryName: min?.name ?? "Ministério",
                                                        positionName: a.role_in_schedule,
                                                        location: ev.location,
                                                        confirmToken: a.confirm_token,
                                                        template: (min as any)?.wa_message_template,
                                                      }));

                                                    }}
                                                    title="Enviar WhatsApp"
                                                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300"
                                                  >
                                                    <MessageCircle className="h-3 w-3" />
                                                  </span>
                                                )}
                                              </button>
                                            );
                                          })}
                                        </div>
                                      </div>
                                    );
                                  })
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </section>

      {/* Volunteer detail sheet */}
      <VolunteerSheet
        open={volunteerSheet.open}
        onOpenChange={(o) => setVolunteerSheet({ open: o, assignmentId: volunteerSheet.assignmentId })}
        assignmentId={volunteerSheet.assignmentId}
        data={data}
      />



      {/* Dialogs */}
      {canManage && (
        <>
          <EventDialog
            open={eventDialog}
            onOpenChange={setEventDialog}
            onSaved={() => qc.invalidateQueries({ queryKey: ["escalas"] })}
            userId={user?.id ?? null}
          />
          <ScheduleDialog
            open={scheduleDialog.open}
            eventId={scheduleDialog.eventId}
            ministries={data.ministries}
            existing={data.schedules.filter((s) => s.event_id === scheduleDialog.eventId)}
            onOpenChange={(o) => setScheduleDialog({ open: o, eventId: scheduleDialog.eventId })}
            onSaved={() => qc.invalidateQueries({ queryKey: ["escalas"] })}
            userId={user?.id ?? null}
          />
          <ManageAssignmentsDialog
            open={manageDialog.open}
            scheduleId={manageDialog.scheduleId}
            data={data}
            onOpenChange={(o) => setManageDialog({ open: o, scheduleId: manageDialog.scheduleId })}
            onSaved={() => qc.invalidateQueries({ queryKey: ["escalas"] })}
          />
          <PeriodDialog
            open={periodDialog}
            onOpenChange={setPeriodDialog}
            data={data}
            running={autoFill.isPending}
            onRun={(eventIds) => {
              const scheduleIds = data.schedules.filter((s) => eventIds.includes(s.event_id)).map((s) => s.id);
              if (scheduleIds.length === 0) {
                toast.error("Esses eventos não têm escalas cadastradas.");
                return;
              }
              autoFill.mutate({ scheduleIds }, { onSuccess: () => setPeriodDialog(false) });
            }}
          />
        </>
      )}
    </div>
  );
}

// ---------------- Event dialog ----------------
function EventDialog({
  open,
  onOpenChange,
  onSaved,
  userId,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onSaved: () => void;
  userId: string | null;
}) {
  const [title, setTitle] = useState("");
  const [type, setType] = useState("culto");
  const [startsAt, setStartsAt] = useState("");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setTitle("");
    setType("culto");
    setStartsAt("");
    setLocation("");
    setDescription("");
  };

  const save = async () => {
    if (!title || !startsAt) {
      toast.error("Preencha título e data");
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("events").insert({
      title,
      event_type: type,
      starts_at: new Date(startsAt).toISOString(),
      location: location || null,
      description: description || null,
      created_by: userId,
    });
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Evento criado");
    reset();
    onSaved();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Novo evento</DialogTitle>
          <DialogDescription>Cadastre um culto, reunião ou atividade.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Título</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Culto de domingo"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Tipo</Label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="culto">Culto</SelectItem>
                  <SelectItem value="reuniao">Reunião</SelectItem>
                  <SelectItem value="ensaio">Ensaio</SelectItem>
                  <SelectItem value="evento">Evento especial</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Data e hora</Label>
              <Input
                type="datetime-local"
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
              />
            </div>
          </div>
          <div>
            <Label>Local</Label>
            <Input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Templo principal"
            />
          </div>
          <div>
            <Label>Descrição</Label>
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={save} disabled={saving}>
            {saving ? "Salvando..." : "Criar evento"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ---------------- Schedule dialog ----------------
function ScheduleDialog({
  open,
  eventId,
  ministries,
  existing,
  onOpenChange,
  onSaved,
  userId,
}: {
  open: boolean;
  eventId: string | undefined;
  ministries: Ministry[];
  existing: Schedule[];
  onOpenChange: (o: boolean) => void;
  onSaved: () => void;
  userId: string | null;
}) {
  const [ministryId, setMinistryId] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const available = ministries.filter((m) => !existing.some((s) => s.ministry_id === m.id));

  const save = async () => {
    if (!eventId || !ministryId) {
      toast.error("Escolha um ministério");
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("schedules").insert({
      event_id: eventId,
      ministry_id: ministryId,
      notes: notes || null,
      created_by: userId,
    });
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Escala criada");
    setMinistryId("");
    setNotes("");
    onSaved();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nova escala</DialogTitle>
          <DialogDescription>Adicione um ministério a este evento.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Ministério</Label>
            <Select value={ministryId} onValueChange={setMinistryId}>
              <SelectTrigger>
                <SelectValue placeholder="Selecione" />
              </SelectTrigger>
              <SelectContent>
                {available.length === 0 && (
                  <div className="px-2 py-3 text-sm text-muted-foreground">
                    Todos os ministérios já foram adicionados.
                  </div>
                )}
                {available.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.emoji} {m.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Observações</Label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={save} disabled={saving || !ministryId}>
            {saving ? "Salvando..." : "Criar escala"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ---------------- Manage assignments dialog (simplified) ----------------
function ManageAssignmentsDialog({
  open,
  scheduleId,
  data,
  onOpenChange,
  onSaved,
}: {
  open: boolean;
  scheduleId: string | undefined;
  data: Awaited<ReturnType<typeof fetchAll>>;
  onOpenChange: (o: boolean) => void;
  onSaved: () => void;
}) {
  const schedule = data.schedules.find((s) => s.id === scheduleId);
  const ministry = schedule && data.ministries.find((m) => m.id === schedule.ministry_id);
  const currentAssigns = data.assignments.filter((a) => a.schedule_id === scheduleId);
  const ministryPositions = data.positions.filter((p) => p.ministry_id === schedule?.ministry_id);
  const positionName = (id: string | null | undefined) =>
    id ? ministryPositions.find((p) => p.id === id)?.name ?? null : null;

  type Slot = { key: string; positionId: string | null; userId: string | null };
  const [slots, setSlots] = useState<Slot[]>([]);
  const [pickerFor, setPickerFor] = useState<string | null>(null);
  const [pickerSearch, setPickerSearch] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) { setSlots([]); setPickerFor(null); setPickerSearch(""); }
  }, [open, scheduleId]);

  const memberIds = new Set(
    data.ministryMembers.filter((mm) => mm.ministry_id === schedule?.ministry_id).map((mm) => mm.user_id),
  );
  const usedIds = new Set<string>([
    ...currentAssigns.map((a) => a.user_id),
    ...(slots.map((s) => s.userId).filter(Boolean) as string[]),
  ]);

  const priorityMemberIds = (positionId: string | null) =>
    new Set(
      data.ministryMembers
        .filter((mm) => mm.ministry_id === schedule?.ministry_id && (positionId ? mm.position_id === positionId : true))
        .map((mm) => mm.user_id),
    );

  const addSlot = (positionId: string | null) => {
    const key = crypto.randomUUID();
    setSlots((s) => [...s, { key, positionId, userId: null }]);
    setPickerFor(key);
    setPickerSearch("");
  };
  const setSlotUser = (key: string, userId: string) => {
    setSlots((s) => s.map((sl) => (sl.key === key ? { ...sl, userId } : sl)));
    setPickerFor(null);
    setPickerSearch("");
  };
  const removeSlot = (key: string) => setSlots((s) => s.filter((sl) => sl.key !== key));

  const removeAssign = async (id: string) => {
    const { error } = await supabase.from("schedule_assignments").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Removido");
    onSaved();
  };

  const saveAll = async () => {
    const ready = slots.filter((s) => s.userId);
    if (ready.length === 0) {
      toast.info("Adicione ao menos uma pessoa antes de salvar.");
      return;
    }
    // Detecta pessoas já escaladas em outros ministérios do mesmo evento (apenas avisa)
    const eventId = schedule?.event_id;
    if (eventId) {
      const scheduleIdsInEvent = new Set(
        data.schedules.filter((s) => s.event_id === eventId).map((s) => s.id),
      );
      const alreadyInEvent = new Map<string, string>(); // user_id -> ministry name
      data.assignments.forEach((a) => {
        if (a.schedule_id === scheduleId) return;
        if (!scheduleIdsInEvent.has(a.schedule_id)) return;
        const sch = data.schedules.find((s) => s.id === a.schedule_id);
        const m = sch && data.ministries.find((mm) => mm.id === sch.ministry_id);
        alreadyInEvent.set(a.user_id, m?.name ?? "outro ministério");
      });
      const dupes = ready
        .map((s) => ({ userId: s.userId!, ministry: alreadyInEvent.get(s.userId!) }))
        .filter((d) => d.ministry);
      if (dupes.length > 0) {
        const names = dupes
          .map((d) => data.profiles.find((p) => p.id === d.userId)?.full_name ?? "Voluntário")
          .join(", ");
        toast.warning(`${names} já está escalad${dupes.length > 1 ? "os" : "o"} em outro ministério deste evento.`);
      }
    }
    setSaving(true);
    const rows = ready.map((s) => ({
      schedule_id: scheduleId!,
      user_id: s.userId!,
      status: "convocado" as const,
      position_id: s.positionId,
      role_in_schedule: positionName(s.positionId),
    }));
    const { error } = await supabase.from("schedule_assignments").insert(rows);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success(`${ready.length} convocação(ões) salva(s)`);
    setSlots([]);
    onSaved();
  };


  const activeSlot = slots.find((s) => s.key === pickerFor);
  const priorityIds = priorityMemberIds(activeSlot?.positionId ?? null);
  const q = pickerSearch.trim().toLowerCase();
  const pickerList = data.profiles
    .filter((p) => !usedIds.has(p.id) || activeSlot?.userId === p.id)
    .filter((p) => (q ? p.full_name.toLowerCase().includes(q) : true))
    .sort((a, b) => {
      const ap = priorityIds.has(a.id) ? 0 : memberIds.has(a.id) ? 1 : 2;
      const bp = priorityIds.has(b.id) ? 0 : memberIds.has(b.id) ? 1 : 2;
      if (ap !== bp) return ap - bp;
      return a.full_name.localeCompare(b.full_name);
    })
    .slice(0, 40);

  const readyCount = slots.filter((s) => s.userId).length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{ministry?.emoji} {ministry?.name}</DialogTitle>
          <DialogDescription>
            Toque em um cargo para adicionar. Depois escolha a pessoa.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 max-h-[65vh] overflow-y-auto pr-1">
          {ministryPositions.length > 0 ? (
            <div>
              <div className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Adicionar cargo
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ministryPositions.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => addSlot(p.id)}
                    className="inline-flex items-center gap-1 rounded-full border border-brand/30 bg-brand/5 px-3 py-1.5 text-sm font-medium text-brand hover:bg-brand/10 transition active:scale-95"
                  >
                    <Plus className="h-3.5 w-3.5" /> {p.name}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => addSlot(null)}
                  className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-3 py-1.5 text-sm text-muted-foreground hover:bg-muted"
                >
                  <Plus className="h-3.5 w-3.5" /> Sem cargo
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => addSlot(null)}
              className="w-full rounded-lg border border-dashed border-border p-3 text-sm text-muted-foreground hover:bg-muted"
            >
              <Plus className="mr-1 inline h-3.5 w-3.5" /> Adicionar voluntário
            </button>
          )}

          {currentAssigns.length > 0 && (
            <div>
              <div className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Já convocados ({currentAssigns.length})
              </div>
              <div className="space-y-1.5">
                {currentAssigns.map((a) => {
                  const p = data.profiles.find((x) => x.id === a.user_id);
                  return (
                    <div key={a.id} className="flex items-center gap-2 rounded-lg border border-border bg-background p-2 text-sm">
                      <Badge variant="outline" className="shrink-0 font-normal">
                        {a.role_in_schedule || "—"}
                      </Badge>
                      <span className="min-w-0 flex-1 truncate font-medium">{p?.full_name ?? "—"}</span>
                      <Badge className={statusMeta[a.status].cls + " shrink-0"} variant="secondary">
                        {statusMeta[a.status].label}
                      </Badge>
                      <Button size="sm" variant="ghost" onClick={() => removeAssign(a.id)}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {slots.length > 0 && (
            <div>
              <div className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Novos ({slots.length})
              </div>
              <div className="space-y-1.5">
                {slots.map((sl) => {
                  const person = sl.userId ? data.profiles.find((p) => p.id === sl.userId) : null;
                  const label = positionName(sl.positionId) || "Sem cargo";
                  const isPicking = pickerFor === sl.key;
                  return (
                    <div key={sl.key} className="rounded-lg border border-brand/30 bg-brand/5 p-2 text-sm">
                      <div className="flex items-center gap-2">
                        <Badge className="shrink-0 bg-brand text-brand-foreground">{label}</Badge>
                        <button
                          type="button"
                          onClick={() => { setPickerFor(isPicking ? null : sl.key); setPickerSearch(""); }}
                          className="min-w-0 flex-1 truncate rounded-md border border-border bg-background px-2 py-1.5 text-left font-medium hover:bg-muted"
                        >
                          {person ? person.full_name : <span className="text-muted-foreground">Toque para escolher a pessoa…</span>}
                        </button>
                        <Button size="sm" variant="ghost" onClick={() => removeSlot(sl.key)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                      {isPicking && (
                        <div className="mt-2 space-y-1.5">
                          <Input
                            autoFocus
                            placeholder="Buscar pessoa..."
                            value={pickerSearch}
                            onChange={(e) => setPickerSearch(e.target.value)}
                            className="h-9"
                          />
                          <div className="max-h-48 overflow-y-auto rounded-md border border-border bg-background">
                            {pickerList.length === 0 && (
                              <div className="p-3 text-center text-xs text-muted-foreground">
                                Nenhuma pessoa disponível.
                              </div>
                            )}
                            {pickerList.map((p) => {
                              const isPriority = priorityIds.has(p.id);
                              const isMember = memberIds.has(p.id);
                              return (
                                <button
                                  key={p.id}
                                  type="button"
                                  onClick={() => setSlotUser(sl.key, p.id)}
                                  className="flex w-full items-center gap-2 border-b border-border px-3 py-2 text-left text-sm last:border-0 hover:bg-muted"
                                >
                                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand/10 text-[10px] font-bold text-brand">
                                    {p.full_name.charAt(0).toUpperCase()}
                                  </div>
                                  <span className="min-w-0 flex-1 truncate">{p.full_name}</span>
                                  {isPriority && (
                                    <Badge className="shrink-0 bg-emerald-500/15 text-[10px] text-emerald-700 dark:text-emerald-300" variant="secondary">
                                      Cargo
                                    </Badge>
                                  )}
                                  {!isPriority && isMember && (
                                    <Badge variant="outline" className="shrink-0 text-[10px]">Do ministério</Badge>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {currentAssigns.length === 0 && slots.length === 0 && (
            <div className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
              Comece adicionando um cargo acima.
            </div>
          )}
        </div>

        <DialogFooter className="flex-col-reverse gap-2 sm:flex-row">
          <Button variant="outline" onClick={() => onOpenChange(false)} className="w-full sm:w-auto">
            Fechar
          </Button>
          <Button
            onClick={saveAll}
            disabled={saving || readyCount === 0}
            className="w-full sm:w-auto"
          >
            {saving ? "Salvando..." : readyCount > 0 ? `Salvar ${readyCount} convocação(ões)` : "Salvar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ---------------- Required positions editor ----------------
function RequiredPositionsEditor({
  scheduleId,
  positions,
  existing,
  onChanged,
}: {
  scheduleId: string;
  positions: Position[];
  existing: RequiredPosition[];
  onChanged: () => void;
}) {
  const [posId, setPosId] = useState("");
  const [qty, setQty] = useState(1);

  const add = async () => {
    if (!posId) return;
    const { error } = await supabase
      .from("schedule_required_positions" as never)
      .insert({ schedule_id: scheduleId, position_id: posId, quantity: qty } as never);
    if (error) return toast.error(error.message);
    setPosId(""); setQty(1);
    toast.success("Vaga adicionada");
    onChanged();
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from("schedule_required_positions" as never).delete().eq("id", id);
    if (error) return toast.error(error.message);
    onChanged();
  };

  const available = positions.filter((p) => !existing.some((e) => e.position_id === p.id));

  return (
    <div className="rounded-lg border border-border p-3">
      <div className="mb-2 flex items-center gap-2">
        <Star className="h-3.5 w-3.5 text-amber-500" />
        <h4 className="text-sm font-semibold">Vagas necessárias</h4>
        <span className="text-xs text-muted-foreground">(usadas pelo "Auto")</span>
      </div>
      {existing.length === 0 && (
        <p className="text-xs text-muted-foreground">
          Nenhuma vaga definida. Adicione quantos voluntários precisa em cada função.
        </p>
      )}
      <div className="space-y-1.5">
        {existing.map((r) => {
          const name = positions.find((p) => p.id === r.position_id)?.name ?? "—";
          return (
            <div key={r.id} className="flex items-center justify-between rounded border border-border bg-background px-2 py-1 text-sm">
              <span>{name}</span>
              <div className="flex items-center gap-2">
                <Badge variant="outline">{r.quantity}× vaga{r.quantity > 1 ? "s" : ""}</Badge>
                <Button size="sm" variant="ghost" onClick={() => remove(r.id)}>
                  <XIcon className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          );
        })}
      </div>
      {available.length > 0 && (
        <div className="mt-2 flex gap-2">
          <Select value={posId} onValueChange={setPosId}>
            <SelectTrigger className="flex-1"><SelectValue placeholder="Função" /></SelectTrigger>
            <SelectContent>
              {available.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Input
            type="number"
            min={1}
            max={20}
            value={qty}
            onChange={(e) => setQty(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
            className="w-20"
          />
          <Button size="sm" onClick={add} disabled={!posId}>
            <Plus className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}
    </div>
  );
}

// ---------------- Period generator dialog ----------------
function PeriodDialog({
  open,
  onOpenChange,
  data,
  running,
  onRun,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  data: Awaited<ReturnType<typeof fetchAll>>;
  running: boolean;
  onRun: (eventIds: string[]) => void;
}) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const future = data.events.filter((e) => new Date(e.starts_at).getTime() >= Date.now() - 86400000);

  const toggle = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id); else n.add(id);
      return n;
    });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Gerar escalas do período</DialogTitle>
          <DialogDescription>
            Selecione os eventos. O sistema preenche as vagas respeitando funções fixas, rodízio e indisponibilidades.
          </DialogDescription>
        </DialogHeader>
        <div className="max-h-[50vh] space-y-1 overflow-y-auto">
          {future.length === 0 && (
            <p className="text-sm text-muted-foreground">Nenhum evento futuro.</p>
          )}
          {future.map((e) => {
            const checked = selected.has(e.id);
            const schedCount = data.schedules.filter((s) => s.event_id === e.id).length;
            return (
              <label key={e.id} className="flex cursor-pointer items-center gap-3 rounded-md border border-border p-2 text-sm">
                <input type="checkbox" checked={checked} onChange={() => toggle(e.id)} />
                <div className="flex-1">
                  <div className="font-medium">{e.title}</div>
                  <div className="text-xs text-muted-foreground">
                    {fmtDate(e.starts_at)} · {schedCount} escala{schedCount === 1 ? "" : "s"}
                  </div>
                </div>
              </label>
            );
          })}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={running}>Cancelar</Button>
          <Button onClick={() => onRun([...selected])} disabled={running || selected.size === 0} className="gap-2">
            <Sparkles className="h-4 w-4" /> {running ? "Gerando..." : `Gerar (${selected.size})`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ---------------- Volunteer detail sheet ----------------
function VolunteerSheet({
  open,
  onOpenChange,
  assignmentId,
  data,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  assignmentId: string | undefined;
  data: {
    events: Event[];
    schedules: Schedule[];
    assignments: Assignment[];
    ministries: Ministry[];
    profiles: Profile[];
  };
}) {
  const a = data.assignments.find((x) => x.id === assignmentId);
  const sch = a && data.schedules.find((s) => s.id === a.schedule_id);
  const ev = sch && data.events.find((e) => e.id === sch.event_id);
  const min = sch && data.ministries.find((m) => m.id === sch.ministry_id);
  const p = a && data.profiles.find((x) => x.id === a.user_id);

  const history = useMemo(() => {
    if (!p) return [];
    const mine = data.assignments.filter((x) => x.user_id === p.id);
    return mine
      .map((x) => {
        const s = data.schedules.find((sc) => sc.id === x.schedule_id);
        const e = s && data.events.find((ee) => ee.id === s.event_id);
        const m = s && data.ministries.find((mm) => mm.id === s.ministry_id);
        return e ? { id: x.id, title: e.title, date: e.starts_at, ministry: m?.name ?? "", status: x.status } : null;
      })
      .filter(Boolean)
      .sort((x, y) => new Date(y!.date).getTime() - new Date(x!.date).getTime()) as { id: string; title: string; date: string; ministry: string; status: Assignment["status"] }[];
  }, [p, data]);

  const phone = normalizePhone(p?.whatsapp || p?.phone);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{p?.full_name ?? "Voluntário"}</SheetTitle>
          <SheetDescription>Detalhes da convocação e histórico</SheetDescription>
        </SheetHeader>
        {a && p && (
          <div className="mt-6 space-y-5">
            <div className="rounded-xl border border-border bg-muted/30 p-4">
              <div className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Convocação atual</div>
              <div className="mt-1 font-semibold">{ev?.title}</div>
              <div className="text-xs text-muted-foreground">{ev && fmtDate(ev.starts_at)}</div>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                <Badge variant="outline">{min?.name}</Badge>
                {a.role_in_schedule && <Badge variant="secondary">{a.role_in_schedule}</Badge>}
                <Badge className={statusMeta[a.status].cls} variant="secondary">
                  <span className={`mr-1 inline-block h-1.5 w-1.5 rounded-full ${statusMeta[a.status].dot}`} />
                  {statusMeta[a.status].label}
                </Badge>
              </div>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium">{p.whatsapp || p.phone || "Sem telefone"}</span>
                {phone && (
                  <a
                    href={`https://wa.me/${phone}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ml-auto inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300"
                  >
                    <MessageCircle className="h-3 w-3" /> WhatsApp
                  </a>
                )}
              </div>
              {p.email && <div className="text-xs text-muted-foreground">{p.email}</div>}
            </div>

            <div>
              <div className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">Histórico de escalas</div>
              {history.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted-foreground">Sem histórico.</div>
              ) : (
                <div className="space-y-1">
                  {history.slice(0, 12).map((h) => (
                    <div key={h.id} className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-xs">
                      <CircleDot className={`h-3 w-3 ${statusMeta[h.status].dot.replace("bg-", "text-")}`} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium">{h.title}</div>
                        <div className="text-muted-foreground">{h.ministry} • {fmtDate(h.date)}</div>
                      </div>
                      <Badge className={statusMeta[h.status].cls} variant="secondary">{statusMeta[h.status].label}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

