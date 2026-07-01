// Validação e formatação de telefone/WhatsApp BR
const VALID_DDDS = new Set([
  11,12,13,14,15,16,17,18,19,
  21,22,24,27,28,
  31,32,33,34,35,37,38,
  41,42,43,44,45,46,47,48,49,
  51,53,54,55,
  61,62,63,64,65,66,67,68,69,
  71,73,74,75,77,79,
  81,82,83,84,85,86,87,88,89,
  91,92,93,94,95,96,97,98,99,
]);

export function onlyDigits(s: string) {
  return (s || "").replace(/\D/g, "");
}

/** Normaliza para 11 dígitos DDD+9+número. Retorna null se inválido. */
export function normalizeBrPhone(raw: string): string | null {
  let d = onlyDigits(raw);
  if (d.startsWith("55") && d.length > 11) d = d.slice(2);
  if (d.length < 10 || d.length > 11) return null;
  const ddd = Number(d.slice(0, 2));
  if (!VALID_DDDS.has(ddd)) return null;
  const rest = d.slice(2);
  // Celular precisa de 9 dígitos começando com 9
  if (rest.length === 9 && rest[0] !== "9") return null;
  // Fixo (8 dígitos) — aceito, mas WhatsApp normalmente é celular
  return d;
}

export function formatBrPhone(raw: string): string {
  const d = onlyDigits(raw);
  if (d.length === 11) return `(${d.slice(0,2)}) ${d.slice(2,7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0,2)}) ${d.slice(2,6)}-${d.slice(6)}`;
  return raw;
}

/** Formato E.164 sem "+" para wa.me */
export function toWaNumber(raw: string): string | null {
  const n = normalizeBrPhone(raw);
  if (!n) return null;
  return n.startsWith("55") ? n : `55${n}`;
}
