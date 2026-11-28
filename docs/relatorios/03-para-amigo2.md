# Relatório para o Amigo 2 — O que falta no backend para integrar com o front

**De:** Amigo 1 (Henrique) — Front/Nginx  
**Para:** Amigo 2 — Backend/Auth  
**Data:** 2026-11-28  
**Repos:** `emporio-chaves` (front) e `emporio-back` (back)

## 1. Estado atual (o que já está pronto)

### Front (`emporio-chaves`, branch `implement/nginx`)
- `apiUrl` relativo `/api` (funciona atrás do Nginx sem CORS).
- Interceptor (`authInterceptor`) já:
  - adiciona `Authorization: Bearer <token>` em todas as requisições (exceto `/login`);
  - em 401: faz logout e redireciona para `/login`;
  - em 403: redireciona para `/error/403`.
- Guards: `AuthGuard` (bloqueia não autenticado) e `RoleGuard` (bloqueia por `data.roles`, ex.: `['DONO']`).
- Controle visual do menu por perfil (`DONO` vs `FUNCIONARIO`).
- `LoginService`: `getToken()`, `estaLogado()` (decodifica o JWT e verifica `exp`), `usuarioLogado()` (lê `perfil`).

### Nginx
- Proxy `/api/` → `http://127.0.0.1:8080` com **strip de `/api/`** (estado atual do back, sem context-path).
- Quando o Amigo 2 ativar `context-path=/api`, o Henrique troca para `proxy_pass http://127.0.0.1:8080;` (sem barra) e remove o `pathRewrite` do `proxy.conf.json`.

## 2. O que falta no backend (responsabilidade do Amigo 2)

### 2.1 Autenticação JWT
- [ ] Emitir token no `POST /login` (ou `/api/login` após context-path).
- [ ] Resposta do login deve incluir o campo `token` (string JWT):
  ```json
  { "id": 1, "login": "admin", "nome": "Administrador", "perfil": "DONO", "token": "<jwt>" }
  ```
  (O front já mapeia esse campo em `loginResponseModel.token`.)
- [ ] O JWT deve carregar a role (`perfil`: `DONO`/`FUNCIONARIO`) e `exp` (expiração). O front decodifica `exp` para saber se a sessão expirou.
- [ ] Endpoint de login deve retornar **401** com corpo `{ "mensagem": "..." }` em credenciais inválidas (o front mostra `err?.error?.mensagem`).
- [ ] Validar o token (assinatura + expiração) em rotas protegidas → 401 se ausente/inválido/expirado.
- [ ] Retornar **403** quando o usuário autenticado não tem a role exigida.

### 2.2 Context path `/api`
- [ ] Ativar `server.servlet.context-path=/api` (descomentar em `application.yml`).
- [ ] Atualizar paths dos testes de integração para `/api/...`.
- [ ] Avisar o Henrique para ajustar o proxy (remover strip) e o `proxy.conf.json`.

### 2.3 Segurança / CORS / Swagger / rate limit (conforme Memoria.md)
- [ ] `SecurityConfig` com filtro JWT.
- [ ] CORS: permitir a origem do front (em produção, o IP público / domínio). Com `apiUrl` relativo atrás do Nginx, em produção não há CORS de fato, mas em dev (`ng serve`) o proxy evita CORS. Ainda assim, configurar `APP_CORS_ALLOWED_ORIGINS`.
- [ ] Ajustar Swagger para o prefixo `/api`.
- [ ] Rate limit no login (`APP_LOGIN_RATE_LIMIT_*` já previsto no `.env`).
- [ ] `@PreAuthorize`/roles nas rotas (DONO vs FUNCIONARIO).

### 2.4 Credenciais de teste (entrega)
- [ ] Pré-criar ≥2 usuários no banco: 1 `DONO` e 1 `FUNCIONARIO`, com senhas conhecidas, para o professor testar.
- [ ] Anotar login/senha/perfil para entregar (não versionar segredos).

## 3. Contrato de API esperado pelo front

| Método | Rota (após context-path) | Request | Response (200) |
|---|---|---|---|
| POST | `/api/login` | `{ "login": "...", "senha": "..." }` | `{ "id", "nome", "login", "perfil", "token" }` |
| GET | `/api/categorias` | header `Authorization: Bearer <token>` | lista de categorias |
| (demais CRUDs) | `/api/...` | header `Authorization: Bearer <token>` | conforme DTOs existentes |

Códigos esperados:
- 200 OK (autenticado e autorizado)
- 401 (sem token / token inválido ou expirado / credenciais inválidas)
- 403 (autenticado mas sem permissão para a role)

## 4. Como testar a integração

1. Subir o back na 8080 (sem context-path inicialmente) e o front via `ng serve` (proxy `/api` → 8080).
2. `POST /api/login` com credenciais válidas → deve retornar `token`.
3. Usar o token em `Authorization: Bearer <token>` em `/api/categorias` → 200.
4. Sem token → 401; token inválido → 401; usuário FUNCIONARIO em rota DONO → 403.
5. Após ativar context-path, trocar proxy para preservar `/api` e repetir.

## 5. O que NÃO mexer (escopo do Amigo 1)
- Nginx, Angular, guards, interceptor, rotas, deploy — responsabilidade do Henrique.
- Se algo no back bloquear o front, registrar como pendência aqui em vez de adaptar às cegas.

## 6. Dúvidas em aberto
- O back atual (`feature/deploy-ec2`) não tem JWT nem context-path. Confirmar com o Amigo 2 em qual branch/commit ele vai entregar a auth, para o Henrique alinhar o proxy.
- Formato exato do erro de login: o front espera `err.error.mensagem`. Se for outro campo (`message`, `error`), avisar para ajustar.
- As rotas que exigem `DONO` vs `FUNCIONARIO`: o Henrique marcou apenas `usuario/admin*` como DONO. Confirmar se outras telas (ex.: categorias, itens) também devem ser restritas.
