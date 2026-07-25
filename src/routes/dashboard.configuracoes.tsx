import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { User, Save, Phone, Mail, Info, Lock, KeyRound } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { formatBrPhone, normalizeBrPhone, onlyDigits } from "@/lib/phone";
import { AvatarPicker } from "@/components/AvatarPicker";

export const Route = createFileRoute("/dashboard/configuracoes")({
  component: ConfigPage,
});

function ConfigPage() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data: profile, isLoading } = useQuery({
    queryKey: ["my-profile", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, email, phone, whatsapp, bio, avatar_url")
        .eq("id", user!.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [bio, setBio] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      setName(profile.full_name ?? "");
      setPhone(profile.phone ? formatBrPhone(profile.phone) : "");
      setWhatsapp(profile.whatsapp ? formatBrPhone(profile.whatsapp) : "");
      setBio(profile.bio ?? "");
    }
  }, [profile]);

  const save = async () => {
    if (!name.trim()) return toast.error("Informe seu nome");
    let phoneNorm: string | null = null;
    let waNorm: string | null = null;
    if (phone.trim()) {
      phoneNorm = normalizeBrPhone(phone);
      if (!phoneNorm) return toast.error("Telefone inválido. Use DDD + número (ex: 42 99999-8888)");
    }
    if (whatsapp.trim()) {
      waNorm = normalizeBrPhone(whatsapp);
      if (!waNorm) return toast.error("WhatsApp inválido. Deve ser celular com DDD (ex: 42 99999-8888)");
    }
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({ full_name: name.trim(), phone: phoneNorm, whatsapp: waNorm, bio: bio.trim() || null })
      .eq("id", user!.id);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Perfil atualizado");
    qc.invalidateQueries({ queryKey: ["my-profile"] });
    qc.invalidateQueries({ queryKey: ["volunteers-all"] });
  };

  if (isLoading) return <div className="flex h-48 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand border-t-transparent"/></div>;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header>
        <h1 className="font-display text-3xl font-bold">Meu perfil</h1>
        <p className="mt-1 text-muted-foreground">Mantenha seus dados atualizados para as escalas e comunicação.</p>
      </header>

      <div className="space-y-4 rounded-2xl border border-border bg-card p-6">
        <div className="flex items-center gap-4 pb-2">
          <AvatarPicker
            userId={user!.id}
            fullName={name || user?.email || ""}
            avatarPath={profile?.avatar_url ?? null}
            canEdit
            onChanged={() => qc.invalidateQueries({ queryKey: ["my-profile"] })}
            size={72}
          />
          <div className="min-w-0">
            <div className="truncate font-semibold">{name || "—"}</div>
            <div className="flex items-center gap-1 text-xs text-muted-foreground"><Mail className="h-3 w-3"/>{user?.email}</div>
          </div>
        </div>

        <div>
          <Label>Nome completo</Label>
          <div className="relative">
            <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"/>
            <Input value={name} onChange={(e) => setName(e.target.value)} className="pl-9"/>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label>Telefone</Label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"/>
              <Input
                value={phone}
                onChange={(e) => setPhone(formatBrPhone(onlyDigits(e.target.value).slice(0, 11)))}
                placeholder="(42) 99999-8888"
                className="pl-9"
                inputMode="tel"
              />
            </div>
          </div>
          <div>
            <Label>WhatsApp</Label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"/>
              <Input
                value={whatsapp}
                onChange={(e) => setWhatsapp(formatBrPhone(onlyDigits(e.target.value).slice(0, 11)))}
                placeholder="(42) 99999-8888"
                className="pl-9"
                inputMode="tel"
              />
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">Usado nos avisos de escala.</p>
          </div>
        </div>

        <div>
          <Label>Sobre você</Label>
          <Textarea value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Conte um pouco sobre você e sua caminhada..." rows={3} maxLength={500}/>
        </div>

        <div className="flex items-start gap-2 rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground">
          <Info className="mt-0.5 h-4 w-4 flex-shrink-0"/>
          <span>Para trocar seu e-mail, entre em contato com um administrador da 14ª IPR.</span>
        </div>

        <div className="flex justify-end">
          <Button onClick={save} disabled={saving} className="gap-2">
            <Save className="h-4 w-4"/>{saving ? "Salvando..." : "Salvar alterações"}
          </Button>
        </div>
      </div>

      <PasswordCard />
    </div>
  );
}

function PasswordCard() {
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [saving, setSaving] = useState(false);

  const change = async () => {
    if (pw.length < 8) return toast.error("A senha precisa ter ao menos 8 caracteres");
    if (pw !== pw2) return toast.error("As senhas não coincidem");
    setSaving(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setSaving(false);
    if (error) return toast.error(error.message);
    setPw(""); setPw2("");
    toast.success("Senha atualizada com sucesso");
  };

  return (
    <div className="space-y-4 rounded-2xl border border-border bg-card p-6">
      <div className="flex items-center gap-2">
        <KeyRound className="h-5 w-5 text-brand"/>
        <h2 className="font-display text-lg font-bold">Alterar senha</h2>
      </div>
      <p className="text-sm text-muted-foreground">Defina uma nova senha de acesso. Use ao menos 8 caracteres.</p>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label>Nova senha</Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"/>
            <Input type="password" value={pw} onChange={(e) => setPw(e.target.value)} className="pl-9" autoComplete="new-password"/>
          </div>
        </div>
        <div>
          <Label>Confirmar senha</Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"/>
            <Input type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} className="pl-9" autoComplete="new-password"/>
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <Button onClick={change} disabled={saving || !pw || !pw2} className="gap-2">
          <Save className="h-4 w-4"/>{saving ? "Salvando..." : "Atualizar senha"}
        </Button>
      </div>
    </div>
  );
}

