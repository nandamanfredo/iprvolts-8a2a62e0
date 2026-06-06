export function Logo({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const s = size === "sm" ? "h-8 w-8 text-[11px]" : size === "lg" ? "h-12 w-12 text-base" : "h-10 w-10 text-sm";
  return (
    <div className={`relative flex ${s} items-center justify-center rounded-xl font-display font-bold text-brand-foreground shadow-soft`}
      style={{ background: "var(--gradient-brand)" }}>
      14
      <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-primary ring-2 ring-background" />
    </div>
  );
}
