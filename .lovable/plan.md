# Plano de entrega em 3 blocos

Para não estourar créditos e você conseguir revisar cada parte, vou entregar em 3 blocos. **Após aprovar este plano, começo pelo Bloco 1** e paro para você testar antes de seguir.

---

## Bloco 1 — Escalas (Dashboard + Organização + Confirmados)

**O que muda:**
- **Dashboard do voluntário:** hoje só mostra dados fake ("22 Jun…"). Vou trocar por uma consulta real das próximas escalas do usuário.
- **Dashboard do líder:** trocar os cartões fake ("28 voluntários", lista de junho) por contagens reais e próximas escalas do ministério.
- **Página de Escalas:**
  - Duas abas: **Futuras** e **Realizadas** (corte pela data do evento vs. hoje).
  - Lista compacta: cada escala aparece só como uma linha (data + título + status de confirmações, tipo `8/12`). Clique expande os detalhes (ministério, cargos, escalados, botões).
  - Dentro dos detalhes: mostrar **quem já confirmou presença** (nome + ✓/pendente/recusou), visível para todos os membros da equipe daquele ministério (não só líder).

**Arquivos:**
- `src/routes/dashboard.escalas.tsx` (refactor da lista + abas + acordeão)
- `src/components/dashboard/VolunteerDashboard.tsx` (próximas escalas reais)
- `src/components/dashboard/LeaderDashboard.tsx` (stats + próximas escalas reais)
- Nova policy SELECT em `schedule_assignments` permitindo membros do mesmo ministério verem as confirmações uns dos outros.

---

## Bloco 2 — Editar/Excluir cadastros

**O que muda:**
- **Escalas:** botão editar (data/título/local/observações) + excluir (com confirmação).
- **Voluntários:** editar dados de cadastro (nome, telefone, WhatsApp, cargo, ministério) e desativar/excluir.
- **Ministérios e Cargos:** garantir que os botões editar/excluir funcionam em todos os lugares (você mencionou que "só no cadastro" funciona).

**Arquivos:**
- `src/routes/dashboard.escalas.tsx`
- `src/routes/dashboard.voluntarios.tsx`
- `src/routes/dashboard.ministerios.tsx`
- Policies UPDATE/DELETE para admin e líder do ministério onde ainda faltarem.

---

## Bloco 3 — Confirmação por link WhatsApp + Chat compartilhado

### 3a. Link público de confirmação (sem login)
- Nova coluna `confirm_token uuid` em `schedule_assignments` (gerada automaticamente na criação).
- Nova rota pública `/api/public/confirmar/$token` que:
  - `GET`: mostra página simples ("Olá Fulano, você foi escalado para o Culto de Domingo dia X. Confirmar? [Sim] [Não posso]")
  - `POST`: atualiza `status` da assignment via `supabaseAdmin` (bypass RLS, só lê pelo token).
- Mensagem do WhatsApp (`buildWaMessage` em `dashboard.escalas.tsx`) passa a incluir: `Confirme aqui: https://iprvolts.lovable.app/confirmar/TOKEN`.
- Sem autenticação necessária — o token é o segredo.

### 3b. Chat compartilhado
- Hoje `messages` é 1-para-1 (`sender_id` + `recipient_id`).
- Adicionar:
  - Coluna `channel_type` (`general` | `ministry`) e `ministry_id` (nullable) em `messages`.
  - Policies: qualquer autenticado lê/escreve no canal `general`; membros do ministério leem/escrevem no canal daquele ministério.
- UI em `src/routes/dashboard.mensagens.tsx`:
  - Sidebar com **Geral** + lista de **Ministérios que participo**.
  - Área de mensagens estilo chat com Realtime (INSERT em `messages` já habilitado? verifico e adiciono publicação se faltar).

### 3c. Esqueci minha senha
- Botão "Esqueci minha senha" em `src/routes/auth.tsx` → `supabase.auth.resetPasswordForEmail(email, { redirectTo: origin + '/reset-password' })`.
- Nova rota pública `src/routes/reset-password.tsx` com formulário para nova senha.

---

## Ordem de execução
1. Apenas confirme este plano → executo **Bloco 1** (~1 resposta grande, com migration).
2. Você testa. Se ok, executo **Bloco 2**.
3. Você testa. Se ok, executo **Bloco 3** (migration + rota pública + chat + reset).

Posso começar pelo Bloco 1?
