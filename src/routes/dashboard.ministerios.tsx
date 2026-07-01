import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Users, Crown, Pencil, UserPlus, UserMinus, X, Plus, Trash2, Briefcase, Star } from "lucide-react";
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

export const Route = createFileRoute("/dashboard/ministerios")({
  component: MinisteriosPage,
});

type Ministry = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  emoji: string | null;
  color: string | null;
  leader_id: string | null;
  whatsapp_template_name: string | null;
  whatsapp_template_lang: string | null;
};
type Member = {
  id: string;
  user_id: string;
  ministry_id: string;
  role_in_ministry: string | null;
  position_id: string | null;
  is_fixed: boolean;
};
type Profile = { id: string; full_name: string; email: string | null; avatar_url: string | null };
type Position = {
  id: string;
  ministry_id: string;
  name: string;
  description: string | null;
  sort_order: number;
};

async function fetchAll() {
  const [m, mm, p, pos] = await Promise.all([
    supabase.from("ministries").select("*").order("name"),
    supabase.from("ministry_members").select("*"),
    supabase.from("profiles").select("id, full_name, email, avatar_url"),
    supabase.from("ministry_positions").select("*").order("sort_order"),
  ]);
  if (m.error) throw m.error;
  if (mm.error) throw mm.error;
  if (p.error) throw p.error;
  if (pos.error) throw pos.error;
  return {
    ministries: (m.data ?? []) as Ministry[],
    members: (mm.data ?? []) as Member[],
    profiles: (p.data ?? []) as Profile[],
    positions: (pos.data ?? []) as Position[],
  };
}

function MinisteriosPage() {
  const { user, role } = useAuth();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["ministries-all"], queryFn: fetchAll });
  const [selected, setSelected] = useState<Ministry | null>(null);
  const [joining, setJoining] = useState<Ministry | null>(null);
  const [creating, setCreating] = useState(false);

  const isAdmin = role === "admin";

  const membersByMin = useMemo(() => {
    const map = new Map<string, Member[]>();
    data?.members.forEach((m) => {
      const arr = map.get(m.ministry_id) ?? [];
      arr.push(m);
      map.set(m.ministry_id, arr);
    });
    return map;
  }, [data]);

  const positionsByMin = useMemo(() => {
    const map = new Map<string, Position[]>();
    data?.positions.forEach((p) => {
      const arr = map.get(p.ministry_id) ?? [];
      arr.push(p);
      map.set(p.ministry_id, arr);
    });
    return map;
  }, [data]);

  const profilesById = useMemo(() => {
    const map = new Map<string, Profile>();
    data?.profiles.forEach((p) => map.set(p.id, p));
    return map;
  }, [data]);

  const leaveMutation = useMutation({
    mutationFn: async (ministryId: string) => {
      if (!user) throw new Error("Não autenticado");
      const { error } = await supabase
        .from("ministry_members")
        .delete()
        .eq("ministry_id", ministryId)
        .eq("user_id", user.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["ministries-all"] });
      toast.success("Você saiu do ministério");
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

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Ministérios</h1>
          <p className="mt-1 text-muted-foreground">
            {isAdmin
              ? "Gerencie ministérios, cargos, líderes e equipes da 14ª IPR."
              : "Conheça os ministérios e inscreva-se para servir."}
          </p>
        </div>
        {isAdmin && (
          <Button className="gap-2" onClick={() => setCreating(true)}>
            <Plus className="h-4 w-4" /> Novo ministério
          </Button>
        )}
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data.ministries.map((m) => {
          const members = membersByMin.get(m.id) ?? [];
          const positions = positionsByMin.get(m.id) ?? [];
          const leader = m.leader_id ? profilesById.get(m.leader_id) : null;
          const isMember = !!user && members.some((x) => x.user_id === user.id);
          return (
            <div
              key={m.id}
              className="group relative overflow-hidden rounded-2xl border border-border bg-card p-5 transition-all hover:-translate-y-0.5 hover:shadow-soft"
            >
              <div
                className="absolute -right-12 -top-12 h-32 w-32 rounded-full opacity-20"
                style={{ background: m.color || "var(--brand)" }}
              />
              <div className="relative">
                <div className="flex items-start justify-between">
                  <div
                    className="flex h-12 w-12 items-center justify-center rounded-xl text-2xl"
                    style={{ background: `${m.color}1a` || "var(--secondary)" }}
                  >
                    {m.emoji || "✨"}
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <Badge variant="secondary" className="gap-1">
                      <Users className="h-3 w-3" /> {members.length}
                    </Badge>
                    <Badge variant="outline" className="gap-1 text-[10px]">
                      <Briefcase className="h-3 w-3" /> {positions.length} cargos
                    </Badge>
                  </div>
                </div>
                <h3 className="mt-4 font-display text-lg font-bold">{m.name}</h3>
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                  {m.description || "Sem descrição."}
                </p>
                <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
                  <Crown className="h-3.5 w-3.5" />
                  <span className="truncate">{leader ? leader.full_name : "Sem líder definido"}</span>
                </div>

                <div className="mt-5 flex gap-2">
                  <Button variant="outline" size="sm" className="flex-1" onClick={() => setSelected(m)}>
                    Ver detalhes
                  </Button>
                  {isMember ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => leaveMutation.mutate(m.id)}
                      disabled={leaveMutation.isPending}
                      title="Sair"
                    >
                      <UserMinus className="h-4 w-4" />
                    </Button>
                  ) : (
                    <Button size="sm" onClick={() => setJoining(m)}>
                      <UserPlus className="mr-1 h-4 w-4" /> Entrar
                    </Button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <MinistryDialog
        ministry={selected}
        onClose={() => setSelected(null)}
        members={selected ? membersByMin.get(selected.id) ?? [] : []}
        positions={selected ? positionsByMin.get(selected.id) ?? [] : []}
        profiles={data.profiles}
        profilesById={profilesById}
        isAdmin={isAdmin}
        onChanged={() => qc.invalidateQueries({ queryKey: ["ministries-all"] })}
      />

      <JoinDialog
        ministry={joining}
        positions={joining ? positionsByMin.get(joining.id) ?? [] : []}
        userId={user?.id ?? null}
        onClose={() => setJoining(null)}
        onSaved={() => qc.invalidateQueries({ queryKey: ["ministries-all"] })}
      />

      {isAdmin && (
        <CreateMinistryDialog
          open={creating}
          onClose={() => setCreating(false)}
          onSaved={() => qc.invalidateQueries({ queryKey: ["ministries-all"] })}
        />
      )}
    </div>
  );
}

// ---------- Join dialog (pick cargo) ----------
function JoinDialog({
  ministry,
  positions,
  userId,
  onClose,
  onSaved,
}: {
  ministry: Ministry | null;
  positions: Position[];
  userId: string | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [positionId, setPositionId] = useState<string>("");
  const [saving, setSaving] = useState(false);

  if (!ministry) return null;

  const save = async () => {
    if (!userId) return;
    setSaving(true);
    const { error } = await supabase.from("ministry_members").insert({
      ministry_id: ministry.id,
      user_id: userId,
      position_id: positionId || null,
    });
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Você entrou no ministério");
    setPositionId("");
    onSaved();
    onClose();
  };

  return (
    <Dialog open={!!ministry} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {ministry.emoji} Entrar em {ministry.name}
          </DialogTitle>
          <DialogDescription>Selecione o cargo no qual você atua.</DialogDescription>
        </DialogHeader>
        <div>
          <Label>Cargo</Label>
          {positions.length === 0 ? (
            <p className="mt-2 rounded-md border border-dashed p-3 text-sm text-muted-foreground">
              Este ministério ainda não tem cargos cadastrados. Você entrará sem cargo definido.
            </p>
          ) : (
            <Select value={positionId} onValueChange={setPositionId}>
              <SelectTrigger className="mt-1">
                <SelectValue placeholder="Selecione um cargo" />
              </SelectTrigger>
              <SelectContent>
                {positions.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={save} disabled={saving}>
            {saving ? "Entrando..." : "Confirmar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ---------- Create ministry ----------
function CreateMinistryDialog({
  open,
  onClose,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("✨");
  const [color, setColor] = useState("#1976d2");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!name.trim()) return toast.error("Nome obrigatório");
    setSaving(true);
    const slug = name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const { error } = await supabase.from("ministries").insert({
      name: name.trim(),
      slug,
      emoji,
      color,
      description: description || null,
    });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Ministério criado");
    setName("");
    setEmoji("✨");
    setColor("#1976d2");
    setDescription("");
    onSaved();
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Novo ministério</DialogTitle>
          <DialogDescription>Cadastre um novo setor de serviço.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Nome</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Diaconia"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Emoji</Label>
              <Input value={emoji} onChange={(e) => setEmoji(e.target.value)} maxLength={4} />
            </div>
            <div>
              <Label>Cor</Label>
              <Input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
            </div>
          </div>
          <div>
            <Label>Descrição</Label>
            <Textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={save} disabled={saving}>
            {saving ? "Salvando..." : "Criar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ---------- Ministry details + cargos manager ----------
function MinistryDialog({
  ministry,
  onClose,
  members,
  positions,
  profiles,
  profilesById,
  isAdmin,
  onChanged,
}: {
  ministry: Ministry | null;
  onClose: () => void;
  members: Member[];
  positions: Position[];
  profiles: Profile[];
  profilesById: Map<string, Profile>;
  isAdmin: boolean;
  onChanged: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<Partial<Ministry>>({});
  const [saving, setSaving] = useState(false);
  const [newPosName, setNewPosName] = useState("");

  if (!ministry) return null;

  const openEdit = () => {
    setForm({
      description: ministry.description,
      emoji: ministry.emoji,
      color: ministry.color,
      leader_id: ministry.leader_id,
      whatsapp_template_name: ministry.whatsapp_template_name,
      whatsapp_template_lang: ministry.whatsapp_template_lang ?? "pt_BR",
    });
    setEditing(true);
  };

  const save = async () => {
    setSaving(true);
    const { error } = await supabase
      .from("ministries")
      .update({
        description: form.description ?? null,
        emoji: form.emoji ?? null,
        color: form.color ?? null,
        leader_id: form.leader_id || null,
        whatsapp_template_name: form.whatsapp_template_name?.trim() || null,
        whatsapp_template_lang: form.whatsapp_template_lang?.trim() || "pt_BR",
      })
      .eq("id", ministry.id);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Ministério atualizado");
    setEditing(false);
    onChanged();
  };

  const removeMember = async (userId: string) => {
    const { error } = await supabase
      .from("ministry_members")
      .delete()
      .eq("ministry_id", ministry.id)
      .eq("user_id", userId);
    if (error) return toast.error(error.message);
    toast.success("Removido");
    onChanged();
  };

  const toggleFixed = async (memberId: string, current: boolean) => {
    const { error } = await supabase
      .from("ministry_members")
      .update({ is_fixed: !current })
      .eq("id", memberId);
    if (error) return toast.error(error.message);
    toast.success(current ? "Função fixa removida" : "Marcado como função fixa");
    onChanged();
  };

  const addPosition = async () => {
    if (!newPosName.trim()) return;
    const { error } = await supabase.from("ministry_positions").insert({
      ministry_id: ministry.id,
      name: newPosName.trim(),
      sort_order: positions.length + 1,
    });
    if (error) return toast.error(error.message);
    setNewPosName("");
    onChanged();
  };

  const removePosition = async (id: string) => {
    const { error } = await supabase.from("ministry_positions").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Cargo removido");
    onChanged();
  };

  const removeMinistry = async () => {
    if (!confirm("Remover este ministério? Cargos e membros serão apagados.")) return;
    const { error } = await supabase.from("ministries").delete().eq("id", ministry.id);
    if (error) return toast.error(error.message);
    toast.success("Ministério removido");
    onChanged();
    onClose();
  };

  const positionName = (id: string | null) =>
    id ? positions.find((p) => p.id === id)?.name ?? "—" : "Sem cargo";

  return (
    <Dialog open={!!ministry} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3 font-display text-2xl">
            <span
              className="flex h-10 w-10 items-center justify-center rounded-xl text-xl"
              style={{ background: `${ministry.color}1a` }}
            >
              {ministry.emoji}
            </span>
            {ministry.name}
          </DialogTitle>
        </DialogHeader>

        {!editing ? (
          <div className="space-y-6">
            <p className="text-sm text-muted-foreground">
              {ministry.description || "Sem descrição."}
            </p>

            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Líder
              </div>
              <div className="mt-1 flex items-center gap-2 text-sm">
                <Crown className="h-4 w-4 text-brand" />
                {ministry.leader_id
                  ? profilesById.get(ministry.leader_id)?.full_name ?? "—"
                  : "Sem líder definido"}
              </div>
            </div>

            {/* Cargos */}
            <div>
              <div className="mb-2 flex items-center justify-between">
                <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Cargos ({positions.length})
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {positions.length === 0 && (
                  <p className="text-sm text-muted-foreground">Nenhum cargo cadastrado.</p>
                )}
                {positions.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center gap-2 rounded-full border border-border bg-background py-1 pl-3 pr-1 text-sm"
                  >
                    <Briefcase className="h-3.5 w-3.5 text-muted-foreground" />
                    <span>{p.name}</span>
                    {isAdmin && (
                      <button
                        className="rounded-full p-1 hover:bg-muted"
                        onClick={() => removePosition(p.id)}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
              {isAdmin && (
                <div className="mt-3 flex gap-2">
                  <Input
                    value={newPosName}
                    onChange={(e) => setNewPosName(e.target.value)}
                    placeholder="Novo cargo (ex: Violão)"
                    onKeyDown={(e) => e.key === "Enter" && addPosition()}
                  />
                  <Button onClick={addPosition} disabled={!newPosName.trim()}>
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>

            {/* Equipe */}
            <div>
              <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Equipe ({members.length})
              </div>
              {members.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
                  Nenhum voluntário inscrito ainda.
                </p>
              ) : (
                <ul className="divide-y divide-border rounded-lg border border-border">
                  {members.map((mm) => {
                    const p = profilesById.get(mm.user_id);
                    return (
                      <li key={mm.id} className="flex items-center justify-between px-3 py-2">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-xs font-semibold">
                            {(p?.full_name || "?").charAt(0).toUpperCase()}
                          </div>
                          <div className="text-sm">
                            <div className="flex items-center gap-1.5 font-medium">
                              {p?.full_name || "—"}
                              {mm.is_fixed && <Star className="h-3 w-3 fill-amber-500 text-amber-500" />}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {positionName(mm.position_id)}
                            </div>
                          </div>
                        </div>
                        {isAdmin && (
                          <div className="flex gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              title={mm.is_fixed ? "Remover função fixa" : "Marcar como função fixa"}
                              onClick={() => toggleFixed(mm.id, mm.is_fixed)}
                            >
                              <Star className={`h-4 w-4 ${mm.is_fixed ? "fill-amber-500 text-amber-500" : "text-muted-foreground"}`} />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() => removeMember(mm.user_id)}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {isAdmin && (
              <DialogFooter className="gap-2">
                <Button variant="ghost" onClick={removeMinistry} className="text-destructive">
                  <Trash2 className="mr-2 h-4 w-4" /> Excluir
                </Button>
                <Button onClick={openEdit}>
                  <Pencil className="mr-2 h-4 w-4" /> Editar
                </Button>
              </DialogFooter>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Emoji</Label>
                <Input
                  value={form.emoji ?? ""}
                  onChange={(e) => setForm((f) => ({ ...f, emoji: e.target.value }))}
                  maxLength={4}
                />
              </div>
              <div>
                <Label>Cor</Label>
                <Input
                  type="color"
                  value={form.color ?? "#3B82F6"}
                  onChange={(e) => setForm((f) => ({ ...f, color: e.target.value }))}
                />
              </div>
            </div>
            <div>
              <Label>Descrição</Label>
              <Textarea
                rows={3}
                value={form.description ?? ""}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>
            <div>
              <Label>Líder responsável</Label>
              <Select
                value={form.leader_id ?? "none"}
                onValueChange={(v) =>
                  setForm((f) => ({ ...f, leader_id: v === "none" ? null : v }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Sem líder</SelectItem>
                  {profiles.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.full_name} {p.email ? `· ${p.email}` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="rounded-lg border border-border p-3 space-y-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                WhatsApp automático (Meta Cloud API)
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2 sm:col-span-1">
                  <Label>Nome do template aprovado</Label>
                  <Input
                    placeholder="ex: convocacao_ministerio"
                    value={form.whatsapp_template_name ?? ""}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, whatsapp_template_name: e.target.value }))
                    }
                  />
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <Label>Idioma</Label>
                  <Input
                    placeholder="pt_BR"
                    value={form.whatsapp_template_lang ?? "pt_BR"}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, whatsapp_template_lang: e.target.value }))
                    }
                  />
                </div>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Cadastre o template no <b>Meta Business → WhatsApp → Templates</b> e
                cole o <b>nome exato</b> aqui. Variáveis esperadas na ordem:{" "}
                <code>{"{{1}}"}</code> nome, <code>{"{{2}}"}</code> evento,{" "}
                <code>{"{{3}}"}</code> data/hora, <code>{"{{4}}"}</code> cargo,{" "}
                <code>{"{{5}}"}</code> local.
              </p>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditing(false)} disabled={saving}>
                Cancelar
              </Button>
              <Button onClick={save} disabled={saving}>
                {saving ? "Salvando..." : "Salvar"}
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
