import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Users, Crown, Pencil, UserPlus, UserMinus, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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
};
type Member = { id: string; user_id: string; ministry_id: string; role_in_ministry: string | null };
type Profile = { id: string; full_name: string; email: string | null; avatar_url: string | null };

async function fetchAll() {
  const [m, mm, p] = await Promise.all([
    supabase.from("ministries").select("*").order("name"),
    supabase.from("ministry_members").select("*"),
    supabase.from("profiles").select("id, full_name, email, avatar_url"),
  ]);
  if (m.error) throw m.error;
  if (mm.error) throw mm.error;
  if (p.error) throw p.error;
  return {
    ministries: (m.data ?? []) as Ministry[],
    members: (mm.data ?? []) as Member[],
    profiles: (p.data ?? []) as Profile[],
  };
}

function MinisteriosPage() {
  const { user, role } = useAuth();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["ministries-all"], queryFn: fetchAll });
  const [selected, setSelected] = useState<Ministry | null>(null);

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

  const profilesById = useMemo(() => {
    const map = new Map<string, Profile>();
    data?.profiles.forEach((p) => map.set(p.id, p));
    return map;
  }, [data]);

  const joinMutation = useMutation({
    mutationFn: async (ministryId: string) => {
      if (!user) throw new Error("Não autenticado");
      const { error } = await supabase
        .from("ministry_members")
        .insert({ ministry_id: ministryId, user_id: user.id });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["ministries-all"] });
      toast.success("Você entrou no ministério");
    },
    onError: (e: Error) => toast.error(e.message),
  });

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
              ? "Gerencie ministérios, líderes e equipes da 14ª IPR."
              : "Conheça os ministérios e inscreva-se para servir."}
          </p>
        </div>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data.ministries.map((m) => {
          const members = membersByMin.get(m.id) ?? [];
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
                  <Badge variant="secondary" className="gap-1">
                    <Users className="h-3 w-3" /> {members.length}
                  </Badge>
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
                  {role === "voluntario" &&
                    (isMember ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => leaveMutation.mutate(m.id)}
                        disabled={leaveMutation.isPending}
                      >
                        <UserMinus className="h-4 w-4" />
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        onClick={() => joinMutation.mutate(m.id)}
                        disabled={joinMutation.isPending}
                      >
                        <UserPlus className="mr-1 h-4 w-4" /> Entrar
                      </Button>
                    ))}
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
        profiles={data.profiles}
        profilesById={profilesById}
        isAdmin={isAdmin}
        currentUserId={user?.id ?? null}
        onChanged={() => qc.invalidateQueries({ queryKey: ["ministries-all"] })}
      />
    </div>
  );
}

function MinistryDialog({
  ministry,
  onClose,
  members,
  profiles,
  profilesById,
  isAdmin,
  currentUserId,
  onChanged,
}: {
  ministry: Ministry | null;
  onClose: () => void;
  members: Member[];
  profiles: Profile[];
  profilesById: Map<string, Profile>;
  isAdmin: boolean;
  currentUserId: string | null;
  onChanged: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<Partial<Ministry>>({});
  const [saving, setSaving] = useState(false);

  if (!ministry) return null;

  const open = () => {
    setForm({
      description: ministry.description,
      emoji: ministry.emoji,
      color: ministry.color,
      leader_id: ministry.leader_id,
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
      })
      .eq("id", ministry.id);
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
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
    toast.success("Removido do ministério");
    onChanged();
  };

  return (
    <Dialog open={!!ministry} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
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
          <div className="space-y-5">
            <p className="text-sm text-muted-foreground">{ministry.description || "Sem descrição."}</p>

            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Líder</div>
              <div className="mt-1 flex items-center gap-2 text-sm">
                <Crown className="h-4 w-4 text-brand" />
                {ministry.leader_id
                  ? profilesById.get(ministry.leader_id)?.full_name ?? "—"
                  : "Sem líder definido"}
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Equipe ({members.length})
                </div>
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
                            <div className="font-medium">{p?.full_name || "—"}</div>
                            <div className="text-xs text-muted-foreground">{p?.email}</div>
                          </div>
                        </div>
                        {isAdmin && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => removeMember(mm.user_id)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {isAdmin && (
              <DialogFooter>
                <Button onClick={open}>
                  <Pencil className="mr-2 h-4 w-4" /> Editar ministério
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
                onValueChange={(v) => setForm((f) => ({ ...f, leader_id: v === "none" ? null : v }))}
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
