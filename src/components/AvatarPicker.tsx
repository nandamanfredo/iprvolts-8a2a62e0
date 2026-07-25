import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Camera, Loader2, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

/**
 * Uploads avatars into the private `avatars` bucket under `{userId}/...`.
 * Stores the storage object path in profiles.avatar_url and resolves a signed
 * URL on demand for display.
 */
export function AvatarPicker({
  userId,
  fullName,
  avatarPath,
  canEdit,
  onChanged,
  size = 96,
}: {
  userId: string;
  fullName: string | null;
  avatarPath: string | null;
  canEdit: boolean;
  onChanged?: (newPath: string | null) => void;
  size?: number;
}) {
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let alive = true;
    if (!avatarPath) { setSignedUrl(null); return; }
    // If it is already a full URL, use as-is (legacy compatibility).
    if (/^https?:\/\//i.test(avatarPath)) { setSignedUrl(avatarPath); return; }
    supabase.storage.from("avatars").createSignedUrl(avatarPath, 3600).then(({ data }) => {
      if (alive) setSignedUrl(data?.signedUrl ?? null);
    });
    return () => { alive = false; };
  }, [avatarPath]);

  const initial = (fullName || "?").charAt(0).toUpperCase();

  const handlePick = () => inputRef.current?.click();

  const handleFile = async (file: File) => {
    if (!file.type.startsWith("image/")) return toast.error("Selecione uma imagem");
    if (file.size > 5 * 1024 * 1024) return toast.error("Máximo 5MB");
    setUploading(true);
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `${userId}/avatar-${Date.now()}.${ext}`;
      const up = await supabase.storage.from("avatars").upload(path, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type,
      });
      if (up.error) throw up.error;
      // Best-effort remove previous file
      if (avatarPath && !/^https?:\/\//i.test(avatarPath)) {
        await supabase.storage.from("avatars").remove([avatarPath]).catch(() => {});
      }
      const { error: pErr } = await supabase.from("profiles").update({ avatar_url: path }).eq("id", userId);
      if (pErr) throw pErr;
      toast.success("Foto atualizada");
      onChanged?.(path);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = async () => {
    if (!avatarPath) return;
    setUploading(true);
    try {
      if (!/^https?:\/\//i.test(avatarPath)) {
        await supabase.storage.from("avatars").remove([avatarPath]).catch(() => {});
      }
      const { error } = await supabase.from("profiles").update({ avatar_url: null }).eq("id", userId);
      if (error) throw error;
      toast.success("Foto removida");
      onChanged?.(null);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex items-center gap-4">
      <div
        className="relative flex items-center justify-center overflow-hidden rounded-full font-display font-bold text-brand-foreground"
        style={{ width: size, height: size, background: "var(--gradient-brand)", fontSize: size * 0.4 }}
      >
        {signedUrl ? (
          <img src={signedUrl} alt={fullName ?? "avatar"} className="h-full w-full object-cover" />
        ) : (
          <span>{initial}</span>
        )}
        {uploading && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/40">
            <Loader2 className="h-5 w-5 animate-spin text-white" />
          </div>
        )}
      </div>
      {canEdit && (
        <div className="flex flex-col gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ""; }}
          />
          <Button size="sm" variant="outline" onClick={handlePick} disabled={uploading} className="gap-2">
            <Camera className="h-4 w-4" />
            {avatarPath ? "Trocar foto" : "Enviar foto"}
          </Button>
          {avatarPath && (
            <Button size="sm" variant="ghost" onClick={handleRemove} disabled={uploading} className="gap-2 text-destructive">
              <Trash2 className="h-4 w-4" /> Remover
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
