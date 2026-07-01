ALTER TABLE public.ministries ADD COLUMN IF NOT EXISTS message_template TEXT;

UPDATE public.ministries
SET message_template = 'Olá, {nome}! 🙏

Você foi escalado(a) para servir na 14ª IPR:
📅 *{evento}*
🕐 {data}
⛪ Ministério: {ministerio}{cargo_linha}
{local_linha}
Por favor, chegue com um pouco de antecedência para organização. Confirme sua presença no app. Deus abençoe! ✨'
WHERE message_template IS NULL;