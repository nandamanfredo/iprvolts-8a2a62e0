import { createFileRoute } from "@tanstack/react-router";
import React, { useEffect, useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Search, Shield, Crown, User as UserIcon, Phone, Mail, Heart, UserPlus, Star, Plus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, type AppRole } from "@/hooks/useAuth";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createVolunteer } from "@/lib/admin-volunteers.functions";
import { formatBrPhone, normalizeBrPhone, toWaNumber } from "@/lib/phone";
import { AvatarPicker } from "@/components/AvatarPicker";

export const Route = createFileRoute("/dashboard/voluntarios")({
  component: VoluntariosPage,
});

type Profile = {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  whatsapp: string | null;
  avatar_url: string | null;
  bio: string | null;
};
type RoleRow = { id: string; user_id: string; role: AppRole };
type Ministry = { id: string; name: string; emoji: string | null; color: string | null };
type Position = { id: string; ministry_id: string; name: string };
type MemberRow = { id: string; user_id: string; ministry_id: string; position_id: string | null; is_fixed: boolean };

async function fetchAll() {
  const [p, r, m, mm, pos] = await Promise.all([
    supabase.from("profiles").select("id, full_name, email, phone, whatsapp, avatar_url, bio").order("full_name"),
    supabase.from("user_roles").select("id, user_id, role"),
    supabase.from("ministries").select("id, name, emoji, color"),
    supabase.from("ministry_members").select("id, user_id, ministry_id, position_id, is_fixed"),
    supabase.from("ministry_positions").select("id, ministry_id, name").order("sort_order"),
  ]);
  if (p.error) throw p.error;
  if (r.error) throw r.error;
  if (m.error) throw m.error;
  if (mm.error) throw mm.error;
  if (pos.error) throw pos.error;
  return {
    profiles: (p.data ?? []) as Profile[],
    roles: (r.data ?? []) as RoleRow[],
    ministries: (m.data ?? []) as Ministry[],
    members: (mm.data ?? []) as MemberRow[],
    positions: (pos.data ?? []) as Position[],
  };
}

const rolePriority: Record<AppRole, number> = { admin: 1, lider: 2, voluntario: 3 };
const roleLabel: Record<AppRole, string> = { admin: "Administrador", lider: "Líder", voluntario: "Voluntário" };
const roleBadgeClass: Record<AppRole, string> = {
  admin: "bg-brand text-brand-foreground",
  lider: "bg-accent text-accent-foreground",
  voluntario: "bg-secondary text-secondary-foreground",
};

function VoluntariosPage() {
  const { role: myRole } = useAuth();
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["volunteers-all"], queryFn: fetchAll });
  const [search, setSearch] = useState("");
  const [filterRole, setFilterRole] = useState<"all" | AppRole>("all");
  const [filterMin, setFilterMin] = useState<string>("all");
  const [selected, setSelected] = useState<Profile | null>(null);
  const [creating, setCreating] = useState(false);

  const isAdmin = myRole === "admin";
  const canManage = myRole === "admin" || myRole === "lider";

  const rolesByUser = useMemo(() => {
    const map = new Map<string, AppRole>();
    data?.roles.forEach((r) => {
      const cur = map.get(r.user_id);
      if (!cur || rolePriority[r.role] < rolePriority[cur]) map.set(r.user_id, r.role);
    });
    return map;
  }, [data]);

  const membersByUser = useMemo(() => {
    const map = new Map<string, MemberRow[]>();
    data?.members.forEach((mm) => {
      const arr = map.get(mm.user_id) ?? [];
      arr.push(mm);
      map.set(mm.user_id, arr);
    });
    return map;
  }, [data]);

  const ministryById = useMemo(() => new Map((data?.ministries ?? []).map((m) => [m.id, m])), [data]);
  const positionById = useMemo(() => new Map((data?.positions ?? []).map((p) => [p.id, p])), [data]);

  const filtered = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.profiles.filter((p) => {
      if (q && !`${p.full_name} ${p.email ?? ""}`.toLowerCase().includes(q)) return false;
      if (filterRole !== "all" && (rolesByUser.get(p.id) ?? "voluntario") !== filterRole) return false;
      if (filterMin !== "all") {
        const list = membersByUser.get(p.id) ?? [];
        if (!list.some((m) => m.ministry_id === filterMin)) return false;
      }
      return true;
    });
  }, [data, search, filterRole, filterMin, rolesByUser, membersByUser]);

  const changeRole = useMutation({
    mutationFn: async ({ userId, newRole }: { userId: string; newRole: AppRole }) => {
      const del = await supabase.from("user_roles").delete().eq("user_id", userId);
      if (del.error) throw del.error;
      const ins = await supabase.from("user_roles").insert({ user_id: userId, role: newRole });
      if (ins.error) throw ins.error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["volunteers-all"] });
      toast.success("Papel atualizado");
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

  const stats = {
    total: data.profiles.length,
    admins: [...rolesByUser.values()].filter((r) => r === "admin").length,
    lideres: [...rolesByUser.values()].filter((r) => r === "lider").length,
    voluntarios: data.profiles.length - [...rolesByUser.values()].filter((r) => r !== "voluntario").length,
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">Voluntários</h1>
          <p className="mt-1 text-muted-foreground">
            {isAdmin
              ? "Gerencie toda a equipe: papéis, ministérios e contato."
              : "Veja a equipe da 14ª IPR organizada por ministério."}
          </p>
        </div>
        {isAdmin && (
          <Button className="gap-2" onClick={() => setCreating(true)}>
            <UserPlus className="h-4 w-4" /> Novo voluntário
          </Button>
        )}
      </header>

      <div className="grid gap-3 sm:grid-cols-4">
        <StatCard label="Total" value={stats.total} icon={UserIcon} />
        <StatCard label="Administradores" value={stats.admins} icon={Shield} />
        <StatCard label="Líderes" value={stats.lideres} icon={Crown} />
        <StatCard label="Voluntários" value={stats.voluntarios} icon={Heart} />
      </div>

      <div className="flex flex-wrap gap-3 rounded-2xl border border-border bg-card p-4">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar por nome ou e-mail..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={filterRole} onValueChange={(v) => setFilterRole(v as typeof filterRole)}>
          <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os papéis</SelectItem>
            <SelectItem value="admin">Administradores</SelectItem>
            <SelectItem value="lider">Líderes</SelectItem>
            <SelectItem value="voluntario">Voluntários</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterMin} onValueChange={setFilterMin}>
          <SelectTrigger className="w-[200px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os ministérios</SelectItem>
            {data.ministries.map((m) => (
              <SelectItem key={m.id} value={m.id}>{m.emoji} {m.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        {filtered.length === 0 ? (
          <p className="p-10 text-center text-sm text-muted-foreground">Nenhum voluntário encontrado.</p>
        ) : (
          <ul className="divide-y divide-border">
            {filtered.map((p) => {
              const r = rolesByUser.get(p.id) ?? "voluntario";
              const mems = membersByUser.get(p.id) ?? [];
              return (
                <li key={p.id} className="flex flex-wrap items-center gap-4 px-4 py-3 transition-colors hover:bg-muted/40 sm:px-5">
                  <div
                    className="flex h-11 w-11 items-center justify-center rounded-full font-display font-bold text-brand-foreground"
                    style={{ background: "var(--gradient-brand)" }}
                  >
                    {(p.full_name || "?").charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold">{p.full_name || "—"}</span>
                      <Badge className={roleBadgeClass[r]}>{roleLabel[r]}</Badge>
                    </div>
                    <div className="mt-0.5 truncate text-xs text-muted-foreground">{p.email}</div>
                  </div>
                  <div className="hidden flex-wrap gap-1 md:flex">
                    {mems.slice(0, 3).map((mm) => {
                      const min = ministryById.get(mm.ministry_id);
                      const pos = mm.position_id ? positionById.get(mm.position_id) : null;
                      if (!min) return null;
                      return (
                        <Badge key={mm.id} variant="outline" className="font-normal">
                          <span className="mr-1">{min.emoji}</span> {min.name}{pos ? ` · ${pos.name}` : ""}
                        </Badge>
                      );
                    })}
                    {mems.length > 3 && <Badge variant="outline">+{mems.length - 3}</Badge>}
                  </div>
                  {isAdmin && (
                    <Button variant="ghost" size="sm" onClick={() => setSelected(p)}>
                      Gerenciar
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <VolunteerDialog
        profile={selected}
        currentRole={selected ? (rolesByUser.get(selected.id) ?? "voluntario") : "voluntario"}
        memberRows={selected ? membersByUser.get(selected.id) ?? [] : []}
        allMinistries={data.ministries}
        allPositions={data.positions}
        isAdmin={isAdmin}
        onClose={() => setSelected(null)}
        onChangeRole={(newRole) =>
          selected && changeRole.mutate({ userId: selected.id, newRole })
        }
      />

      {isAdmin && (
        <NewVolunteerDialog
          open={creating}
          onClose={() => setCreating(false)}
          ministries={data.ministries}
          allPositions={data.positions}
          onCreated={() => qc.invalidateQueries({ queryKey: ["volunteers-all"] })}
        />
      )}
    </div>
  );
}

function NewVolunteerDialog({
  open,
  onClose,
  ministries,
  allPositions,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  ministries: Ministry[];
  allPositions: Position[];
  onCreated: () => void;
}) {
  const create = useServerFn(createVolunteer);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<AppRole>("voluntario");
  const [selectedMin, setSelectedMin] = useState<Set<string>>(new Set());
  const [memberPos, setMemberPos] = useState<Record<string, string>>({});
  const [memberFixed, setMemberFixed] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);

  const toggleMin = (id: string) => {
    setSelectedMin((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  };

  const reset = () => {
    setName(""); setEmail(""); setPhone(""); setPassword(""); setRole("voluntario");
    setSelectedMin(new Set()); setMemberPos({}); setMemberFixed({});
  };

  const save = async () => {
    if (!name.trim() || !email.trim() || password.length < 6) {
      toast.error("Preencha nome, e-mail e senha (mín. 6 caracteres)");
      return;
    }
    setSaving(true);
    try {
      await create({
        data: {
          full_name: name.trim(),
          email: email.trim(),
          password,
          phone: phone.trim() || null,
          role,
          ministries: [...selectedMin].map((mid) => ({
            ministry_id: mid,
            position_id: memberPos[mid] || null,
            is_fixed: !!memberFixed[mid],
          })),
        },
      });
      toast.success("Voluntário cadastrado");
      reset();
      onCreated();
      onClose();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Novo voluntário</DialogTitle>
          <DialogDescription>Cadastre um voluntário com login, ministérios e funções.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div><Label>Nome completo</Label><Input value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>E-mail (login)</Label><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
            <div><Label>Senha</Label><Input type="text" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="mín. 6 caracteres" /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Telefone / WhatsApp</Label><Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="(11) 91234-5678" /></div>
            <div>
              <Label>Papel</Label>
              <Select value={role} onValueChange={(v) => setRole(v as AppRole)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="voluntario">Voluntário</SelectItem>
                  <SelectItem value="lider">Líder</SelectItem>
                  <SelectItem value="admin">Administrador</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label>Ministérios e funções</Label>
            <div className="mt-1 space-y-2 rounded-lg border border-border p-2">
              {ministries.length === 0 && <p className="text-xs text-muted-foreground">Nenhum ministério cadastrado.</p>}
              {ministries.map((m) => {
                const checked = selectedMin.has(m.id);
                const minPositions = allPositions.filter((p) => p.ministry_id === m.id);
                return (
                  <div key={m.id} className="rounded-md border border-border bg-background p-2">
                    <label className="flex cursor-pointer items-center gap-2 text-sm">
                      <input type="checkbox" checked={checked} onChange={() => toggleMin(m.id)} />
                      <span>{m.emoji} {m.name}</span>
                    </label>
                    {checked && (
                      <div className="mt-2 grid grid-cols-[1fr_auto] gap-2 pl-6">
                        <Select
                          value={memberPos[m.id] ?? ""}
                          onValueChange={(v) => setMemberPos((s) => ({ ...s, [m.id]: v }))}
                        >
                          <SelectTrigger><SelectValue placeholder={minPositions.length ? "Função" : "Sem cargos cadastrados"} /></SelectTrigger>
                          <SelectContent>
                            {minPositions.map((p) => (
                              <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <label className="flex items-center gap-1.5 text-xs">
                          <input
                            type="checkbox"
                            checked={!!memberFixed[m.id]}
                            onChange={(e) => setMemberFixed((s) => ({ ...s, [m.id]: e.target.checked }))}
                          />
                          <Star className="h-3 w-3 text-amber-500" /> Fixa
                        </label>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>Cancelar</Button>
          <Button onClick={save} disabled={saving}>{saving ? "Salvando..." : "Cadastrar"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function StatCard({ label, value, icon: Icon }: { label: string; value: number; icon: typeof UserIcon }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <div className="flex items-center justify-between">
        <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</div>
        <Icon className="h-4 w-4 text-brand" />
      </div>
      <div className="mt-2 font-display text-3xl font-bold">{value}</div>
    </div>
  );
}

type Draft = { id?: string; ministry_id: string; position_id: string | null; is_fixed: boolean };

function VolunteerDialog({
  profile,
  currentRole,
  memberRows,
  allMinistries,
  allPositions,
  isAdmin,
  onClose,
  onChangeRole,
}: {
  profile: Profile | null;
  currentRole: AppRole;
  memberRows: MemberRow[];
  allMinistries: Ministry[];
  allPositions: Position[];
  isAdmin: boolean;
  onClose: () => void;
  onChangeRole: (r: AppRole) => void;
}) {
  const qc = useQueryClient();
  // Dados
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [bio, setBio] = useState("");
  const [avatarPath, setAvatarPath] = useState<string | null>(null);
  const [savingData, setSavingData] = useState(false);
  // Ministérios / Funções
  //   ministries: Set of selected ministry ids
  //   functions:  ministry_id -> Set of position_ids (or "__none__" for a general row)
  //   fixed:      "ministry_id:position_id_or_none" -> boolean
  const [selMin, setSelMin] = useState<Set<string>>(new Set());
  const [selFn, setSelFn] = useState<Record<string, Set<string>>>({});
  const [fixedMap, setFixedMap] = useState<Record<string, boolean>>({});
  const [savingMin, setSavingMin] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setName(profile.full_name ?? "");
    setPhone(profile.phone ? formatBrPhone(profile.phone) : "");
    setWhatsapp(profile.whatsapp ? formatBrPhone(profile.whatsapp) : "");
    setBio(profile.bio ?? "");
    setAvatarPath(profile.avatar_url ?? null);

    const min = new Set<string>();
    const fn: Record<string, Set<string>> = {};
    const fx: Record<string, boolean> = {};
    for (const m of memberRows) {
      min.add(m.ministry_id);
      const key = m.position_id ?? "__none__";
      fn[m.ministry_id] = fn[m.ministry_id] ?? new Set<string>();
      fn[m.ministry_id].add(key);
      fx[`${m.ministry_id}:${key}`] = m.is_fixed;
    }
    setSelMin(min);
    setSelFn(fn);
    setFixedMap(fx);
  }, [profile, memberRows]);

  if (!profile) return null;
  const wa = toWaNumber(profile.whatsapp || profile.phone || "");

  const toggleMinistry = (id: string) => {
    setSelMin((s) => {
      const n = new Set(s);
      if (n.has(id)) {
        n.delete(id);
        setSelFn((f) => { const c = { ...f }; delete c[id]; return c; });
      } else {
        n.add(id);
      }
      return n;
    });
  };

  const toggleFunction = (ministryId: string, posKey: string) => {
    setSelFn((f) => {
      const cur = new Set(f[ministryId] ?? []);
      if (cur.has(posKey)) cur.delete(posKey);
      else cur.add(posKey);
      return { ...f, [ministryId]: cur };
    });
  };

  const saveData = async () => {
    if (!name.trim()) return toast.error("Informe o nome");
    let phoneNorm: string | null = null;
    let waNorm: string | null = null;
    if (phone.trim()) {
      phoneNorm = normalizeBrPhone(phone);
      if (!phoneNorm) return toast.error("Telefone inválido (DDD + número)");
    }
    if (whatsapp.trim()) {
      waNorm = normalizeBrPhone(whatsapp);
      if (!waNorm) return toast.error("WhatsApp inválido (DDD + celular com 9)");
    }
    setSavingData(true);
    const { error } = await supabase
      .from("profiles")
      .update({ full_name: name.trim(), phone: phoneNorm, whatsapp: waNorm, bio: bio.trim() || null })
      .eq("id", profile.id);
    setSavingData(false);
    if (error) return toast.error(error.message);
    toast.success("Dados atualizados");
    qc.invalidateQueries({ queryKey: ["volunteers-all"] });
  };

  const saveMinistries = async () => {
    setSavingMin(true);
    try {
      // Desired rows: for each selected ministry, if no function marked, insert a general row.
      type Row = { ministry_id: string; position_id: string | null; is_fixed: boolean };
      const desired: Row[] = [];
      for (const mid of selMin) {
        const fns = selFn[mid];
        const keys = fns && fns.size > 0 ? [...fns] : ["__none__"];
        for (const k of keys) {
          const position_id = k === "__none__" ? null : k;
          desired.push({
            ministry_id: mid,
            position_id,
            is_fixed: !!fixedMap[`${mid}:${k}`],
          });
        }
      }

      // Delete all existing rows for the user, then insert the desired set.
      const del = await supabase.from("ministry_members").delete().eq("user_id", profile.id);
      if (del.error) throw del.error;
      if (desired.length > 0) {
        const ins = await supabase
          .from("ministry_members")
          .insert(desired.map((r) => ({ user_id: profile.id, ...r })));
        if (ins.error) throw ins.error;
      }
      toast.success("Ministérios e funções atualizados");
      qc.invalidateQueries({ queryKey: ["volunteers-all"] });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSavingMin(false);
    }
  };

  return (
    <Dialog open={!!profile} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl max-h-[88vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <div className="font-display text-xl">{profile.full_name}</div>
            <Badge className={roleBadgeClass[currentRole]}>{roleLabel[currentRole]}</Badge>
          </DialogTitle>
          <DialogDescription>Gestão completa do voluntário.</DialogDescription>
        </DialogHeader>

        {/* Foto */}
        <Section title="Foto">
          <AvatarPicker
            userId={profile.id}
            fullName={profile.full_name}
            avatarPath={avatarPath}
            canEdit={isAdmin}
            onChanged={(p) => { setAvatarPath(p); qc.invalidateQueries({ queryKey: ["volunteers-all"] }); }}
            size={88}
          />
        </Section>

        {/* Dados */}
        <Section title="Dados">
          <div className="space-y-3">
            <div>
              <Label className="text-xs">Nome completo</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} disabled={!isAdmin} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-xs">Telefone</Label>
                <Input
                  value={phone}
                  onChange={(e) => setPhone(formatBrPhone(e.target.value.replace(/\D/g, "").slice(0, 11)))}
                  placeholder="(42) 99999-8888"
                  inputMode="tel"
                  disabled={!isAdmin}
                />
              </div>
              <div>
                <Label className="text-xs">WhatsApp</Label>
                <Input
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(formatBrPhone(e.target.value.replace(/\D/g, "").slice(0, 11)))}
                  placeholder="(42) 99999-8888"
                  inputMode="tel"
                  disabled={!isAdmin}
                />
              </div>
            </div>
            <div>
              <Label className="text-xs">E-mail</Label>
              <div className="flex items-center gap-2 rounded-md border border-border bg-muted/40 px-3 py-2 text-sm">
                <Mail className="h-4 w-4 text-muted-foreground" />{profile.email || "—"}
              </div>
            </div>
            <div>
              <Label className="text-xs">Sobre</Label>
              <Textarea rows={2} value={bio} onChange={(e) => setBio(e.target.value)} disabled={!isAdmin} maxLength={500} />
            </div>
            {isAdmin && (
              <Button size="sm" onClick={saveData} disabled={savingData} className="w-full">
                {savingData ? "Salvando..." : "Salvar dados"}
              </Button>
            )}
          </div>
        </Section>

        {/* Ministérios & Funções */}
        <Section title="Ministérios e funções">
          <div className="space-y-2">
            {allMinistries.length === 0 && (
              <p className="text-xs text-muted-foreground">Nenhum ministério cadastrado.</p>
            )}
            {allMinistries.map((m) => {
              const checked = selMin.has(m.id);
              const minPositions = allPositions.filter((p) => p.ministry_id === m.id);
              const fns = selFn[m.id] ?? new Set<string>();
              return (
                <div key={m.id} className="rounded-lg border border-border bg-background p-3">
                  <label className={`flex items-center gap-2 text-sm font-medium ${isAdmin ? "cursor-pointer" : "cursor-default"}`}>
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={!isAdmin}
                      onChange={() => toggleMinistry(m.id)}
                    />
                    <span>{m.emoji} {m.name}</span>
                  </label>
                  {checked && (
                    <div className="mt-2 space-y-1.5 pl-6">
                      <div className="text-[11px] uppercase tracking-wider text-muted-foreground">Funções</div>
                      {minPositions.length === 0 && (
                        <p className="text-xs text-muted-foreground">Sem cargos cadastrados neste ministério.</p>
                      )}
                      <label className="flex items-center gap-2 text-xs">
                        <input
                          type="checkbox"
                          checked={fns.has("__none__")}
                          disabled={!isAdmin}
                          onChange={() => toggleFunction(m.id, "__none__")}
                        />
                        <span className="italic text-muted-foreground">Sem função específica</span>
                        {fns.has("__none__") && (
                          <FixedToggle
                            checked={!!fixedMap[`${m.id}:__none__`]}
                            disabled={!isAdmin}
                            onChange={(v) => setFixedMap((f) => ({ ...f, [`${m.id}:__none__`]: v }))}
                          />
                        )}
                      </label>
                      {minPositions.map((p) => (
                        <label key={p.id} className="flex items-center gap-2 text-xs">
                          <input
                            type="checkbox"
                            checked={fns.has(p.id)}
                            disabled={!isAdmin}
                            onChange={() => toggleFunction(m.id, p.id)}
                          />
                          <span>{p.name}</span>
                          {fns.has(p.id) && (
                            <FixedToggle
                              checked={!!fixedMap[`${m.id}:${p.id}`]}
                              disabled={!isAdmin}
                              onChange={(v) => setFixedMap((f) => ({ ...f, [`${m.id}:${p.id}`]: v }))}
                            />
                          )}
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            {isAdmin && (
              <Button size="sm" onClick={saveMinistries} disabled={savingMin} className="w-full">
                {savingMin ? "Salvando..." : "Salvar ministérios e funções"}
              </Button>
            )}
          </div>
        </Section>

        {isAdmin && (
          <Section title="Papel">
            <Select value={currentRole} onValueChange={(v) => onChangeRole(v as AppRole)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="voluntario">Voluntário</SelectItem>
                <SelectItem value="lider">Líder</SelectItem>
                <SelectItem value="admin">Administrador</SelectItem>
              </SelectContent>
            </Select>
          </Section>
        )}

        <DialogFooter>
          {wa && (
            <Button asChild variant="outline">
              <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer">WhatsApp</a>
            </Button>
          )}
          <Button onClick={onClose}>Fechar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border p-4">
      <div className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</div>
      {children}
    </div>
  );
}

function FixedToggle({ checked, disabled, onChange }: { checked: boolean; disabled?: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="ml-auto flex items-center gap-1 text-[10px] uppercase tracking-wider text-muted-foreground">
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <Star className="h-3 w-3 text-amber-500" /> Fixa
    </label>
  );
}
