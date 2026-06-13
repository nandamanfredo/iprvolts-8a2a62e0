import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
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
} from "lucide-react";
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
};
type Profile = { id: string; full_name: string; email: string | null; avatar_url: string | null };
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
  const [e, s, a, m, p, mm, pos, rp, stats] = await Promise.all([
    supabase.from("events").select("*").order("starts_at", { ascending: true }),
    supabase.from("schedules").select("*"),
    supabase.from("schedule_assignments").select("*"),
    supabase.from("ministries").select("id, slug, name, emoji, color").order("name"),
    supabase.from("profiles").select("id, full_name, email, avatar_url"),
    supabase.from("ministry_members").select("id, ministry_id, user_id, position_id, is_fixed"),
    supabase.from("ministry_positions").select("id, ministry_id, name, sort_order").order("sort_order"),
    supabase.from("schedule_required_positions" as never).select("id, schedule_id, position_id, quantity"),
    supabase.from("volunteer_service_stats" as never).select("user_id, served_count, last_served_at"),
  ]);
  for (const r of [e, s, a, m, p, mm, pos, rp, stats]) if (r.error) throw r.error;
  return {
    events: (e.data ?? []) as Event[],
    schedules: (s.data ?? []) as Schedule[],
    assignments: (a.data ?? []) as Assignment[],
    ministries: (m.data ?? []) as Ministry[],
    profiles: (p.data ?? []) as Profile[],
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

const statusMeta: Record<Assignment["status"], { label: string; cls: string }> = {
  convocado: { label: "Convocado", cls: "bg-amber-500/15 text-amber-700 dark:text-amber-300" },
  confirmado: { label: "Confirmado", cls: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" },
  recusado: { label: "Recusou", cls: "bg-red-500/15 text-red-700 dark:text-red-300" },
  substituido: { label: "Substituído", cls: "bg-muted text-muted-foreground" },
};

function EscalasPage() {
  const { user, role } = useAuth();
  const qc = useQueryClient();
  const canManage = role === "admin" || role === "lider";

  const { data, isLoading } = useQuery({ queryKey: ["escalas"], queryFn: fetchAll });

  const [eventDialog, setEventDialog] = useState(false);
  const [scheduleDialog, setScheduleDialog] = useState<{ open: boolean; eventId?: string }>({
    open: false,
  });
  const [manageDialog, setManageDialog] = useState<{ open: boolean; scheduleId?: string }>({
    open: false,
  });
  const [periodDialog, setPeriodDialog] = useState(false);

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
      <section className="space-y-4">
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
          return (
            <div key={ev.id} className="rounded-2xl border border-border bg-card shadow-sm">
              <div className="flex flex-col gap-3 border-b border-border p-5 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="capitalize">
                      {ev.event_type}
                    </Badge>
                    <h3 className="font-display text-xl font-bold">{ev.title}</h3>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" /> {fmtDate(ev.starts_at)}
                    </span>
                    {ev.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" /> {ev.location}
                      </span>
                    )}
                  </div>
                  {ev.description && (
                    <p className="mt-2 text-sm text-muted-foreground">{ev.description}</p>
                  )}
                </div>
                {canManage && (
                  <div className="flex gap-2 flex-wrap">
                    <Link to="/dashboard/aovivo/$eventId" params={{ eventId: ev.id }}>
                      <Button size="sm" variant="outline" className="gap-1 border-red-500/40 text-red-600 hover:bg-red-50 dark:hover:bg-red-950">
                        <span className="h-2 w-2 rounded-full bg-red-500 animate-pulse" /> Ao Vivo
                      </Button>
                    </Link>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setScheduleDialog({ open: true, eventId: ev.id })}
                      className="gap-1"
                    >
                      <Plus className="h-3.5 w-3.5" /> Escala
                    </Button>
                    {role === "admin" && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          if (confirm("Remover este evento e todas as escalas?"))
                            removeEvent.mutate(ev.id);
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                )}
              </div>

              {evSchedules.length === 0 ? (
                <div className="p-5 text-sm text-muted-foreground">
                  Nenhuma escala cadastrada para este evento.
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {evSchedules.map((sch) => {
                    const min = ministriesById.get(sch.ministry_id);
                    const assigns = data.assignments.filter((a) => a.schedule_id === sch.id);
                    return (
                      <div key={sch.id} className="p-5">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div
                              className="flex h-10 w-10 items-center justify-center rounded-xl text-lg"
                              style={{ background: (min?.color ?? "#1976d2") + "22" }}
                            >
                              {min?.emoji ?? "✨"}
                            </div>
                            <div>
                              <div className="font-semibold">{min?.name ?? "Ministério"}</div>
                              <div className="text-xs text-muted-foreground">
                                {assigns.length} voluntário{assigns.length === 1 ? "" : "s"}
                              </div>
                            </div>
                          </div>
                          {canManage && (
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => autoFill.mutate({ scheduleIds: [sch.id] })}
                                disabled={autoFill.isPending}
                                className="gap-1"
                                title="Gerar escala automática"
                              >
                                <Wand2 className="h-3.5 w-3.5" /> Auto
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setManageDialog({ open: true, scheduleId: sch.id })}
                                className="gap-1"
                              >
                                <UserPlus className="h-3.5 w-3.5" /> Convocar
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  if (confirm("Remover esta escala?"))
                                    removeSchedule.mutate(sch.id);
                                }}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          )}
                        </div>

                        {assigns.length > 0 && (
                          <div className="mt-4 flex flex-wrap gap-2">
                            {assigns.map((a) => {
                              const p = profilesById.get(a.user_id);
                              return (
                                <div
                                  key={a.id}
                                  className="flex items-center gap-2 rounded-full border border-border bg-background py-1 pl-1 pr-3 text-sm"
                                >
                                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-brand/10 text-[10px] font-bold text-brand">
                                    {(p?.full_name ?? "?").charAt(0).toUpperCase()}
                                  </div>
                                  <span>{p?.full_name ?? "—"}</span>
                                  {a.role_in_schedule && (
                                    <span className="text-xs text-muted-foreground">
                                      · {a.role_in_schedule}
                                    </span>
                                  )}
                                  <Badge
                                    className={statusMeta[a.status].cls + " ml-1"}
                                    variant="secondary"
                                  >
                                    {statusMeta[a.status].label}
                                  </Badge>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </section>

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

// ---------------- Manage assignments dialog ----------------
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

  // Suggested users: members of this ministry not yet assigned
  const memberIds = data.ministryMembers
    .filter((mm) => mm.ministry_id === schedule?.ministry_id)
    .map((mm) => mm.user_id);
  const assignedIds = new Set(currentAssigns.map((a) => a.user_id));
  const suggested = data.profiles.filter((p) => memberIds.includes(p.id) && !assignedIds.has(p.id));
  const others = data.profiles.filter((p) => !memberIds.includes(p.id) && !assignedIds.has(p.id));

  const ministryPositions = data.positions.filter(
    (p) => p.ministry_id === schedule?.ministry_id,
  );
  const positionName = (id: string | null | undefined) =>
    id ? ministryPositions.find((p) => p.id === id)?.name ?? null : null;

  // Per-row chosen position for each candidate user
  const [rowPos, setRowPos] = useState<Record<string, string>>({});

  const addAssign = async (userId: string, fallbackPositionId?: string | null) => {
    if (!scheduleId) return;
    const finalPos = rowPos[userId] || fallbackPositionId || null;
    const finalLabel = positionName(finalPos);
    const { error } = await supabase.from("schedule_assignments").insert({
      schedule_id: scheduleId,
      user_id: userId,
      status: "convocado",
      position_id: finalPos,
      role_in_schedule: finalLabel,
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Voluntário convocado");
    setRowPos((r) => { const { [userId]: _, ...rest } = r; return rest; });
    onSaved();
  };

  const removeAssign = async (id: string) => {
    const { error } = await supabase.from("schedule_assignments").delete().eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Removido da escala");
    onSaved();
  };

  const updateAssignPosition = async (id: string, newPositionId: string | null) => {
    const { error } = await supabase
      .from("schedule_assignments")
      .update({
        position_id: newPositionId,
        role_in_schedule: positionName(newPositionId),
      })
      .eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    onSaved();
  };

  const PositionPicker = ({
    value,
    onChange,
    placeholder = "Selecionar cargo",
  }: {
    value: string;
    onChange: (v: string) => void;
    placeholder?: string;
  }) => (
    <Select value={value || "none"} onValueChange={(v) => onChange(v === "none" ? "" : v)}>
      <SelectTrigger className="h-8 w-[140px] text-xs">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="none">Sem cargo</SelectItem>
        {ministryPositions.map((p) => (
          <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {ministry?.emoji} Gerenciar — {ministry?.name}
          </DialogTitle>
          <DialogDescription>
            Convoque voluntários e defina o cargo de cada um na escala.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 max-h-[60vh] overflow-y-auto pr-2">
          <RequiredPositionsEditor
            scheduleId={scheduleId!}
            positions={ministryPositions}
            existing={data.requiredPositions.filter((r) => r.schedule_id === scheduleId)}
            onChanged={onSaved}
          />

          <div>
            <h4 className="text-sm font-semibold">
              Convocados ({currentAssigns.length})
            </h4>
            <div className="mt-2 space-y-2">
              {currentAssigns.length === 0 && (
                <div className="text-sm text-muted-foreground">Nenhum convocado ainda.</div>
              )}
              {currentAssigns.map((a) => {
                const p = data.profiles.find((x) => x.id === a.user_id);
                return (
                  <div
                    key={a.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-2 text-sm"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium">{p?.full_name ?? "—"}</div>
                      <div className="text-xs text-muted-foreground">
                        {statusMeta[a.status].label}
                      </div>
                    </div>
                    {ministryPositions.length > 0 && (
                      <PositionPicker
                        value={a.position_id ?? ""}
                        onChange={(v) => updateAssignPosition(a.id, v || null)}
                      />
                    )}
                    <Button size="sm" variant="ghost" onClick={() => removeAssign(a.id)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                );
              })}
            </div>
          </div>

          {suggested.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold">
                <Users className="mr-1 inline h-3.5 w-3.5" />
                Membros do ministério ({suggested.length})
              </h4>
              <p className="text-xs text-muted-foreground">Escolha o cargo e clique em Convocar.</p>
              <div className="mt-2 space-y-2">
                {suggested.map((p) => {
                  const mm = data.ministryMembers.find(
                    (x) => x.user_id === p.id && x.ministry_id === schedule?.ministry_id,
                  );
                  const defaultPos = mm?.position_id ?? "";
                  const currentRowPos = rowPos[p.id] ?? defaultPos;
                  return (
                    <div
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-2 text-sm"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium">{p.full_name}</div>
                        {mm?.position_id && (
                          <div className="text-xs text-muted-foreground">
                            Costuma servir: {positionName(mm.position_id)}
                          </div>
                        )}
                      </div>
                      {ministryPositions.length > 0 && (
                        <PositionPicker
                          value={currentRowPos}
                          onChange={(v) => setRowPos((r) => ({ ...r, [p.id]: v }))}
                        />
                      )}
                      <Button
                        size="sm"
                        onClick={() => addAssign(p.id, mm?.position_id)}
                      >
                        Convocar
                      </Button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {others.length > 0 && (
            <details className="rounded-lg border border-border p-3">
              <summary className="cursor-pointer text-sm font-semibold">
                Outros voluntários ({others.length})
              </summary>
              <div className="mt-2 space-y-2">
                {others.map((p) => {
                  const currentRowPos = rowPos[p.id] ?? "";
                  return (
                    <div
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border p-2 text-sm"
                    >
                      <span className="min-w-0 flex-1 truncate">{p.full_name}</span>
                      {ministryPositions.length > 0 && (
                        <PositionPicker
                          value={currentRowPos}
                          onChange={(v) => setRowPos((r) => ({ ...r, [p.id]: v }))}
                        />
                      )}
                      <Button size="sm" variant="outline" onClick={() => addAssign(p.id)}>
                        Convocar
                      </Button>
                    </div>
                  );
                })}
              </div>
            </details>
          )}
        </div>

        <DialogFooter>
          <Button onClick={() => onOpenChange(false)}>Fechar</Button>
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
